import json
from datetime import date
from pathlib import Path

import httpx
import pytest

from depor_hub import models as m
from depor_hub import source_models as s
from depor_hub import transform as t
from depor_hub.cli import _validate_ingest_integrity
from depor_hub.client import Client, FootballDataError
from depor_hub.publish import write_if_changed

EXAMPLES = Path(__file__).resolve().parents[2] / "packages" / "schemas" / "examples"
NOW = "2026-10-20T10:00:00Z"


def team(id_, name, tla=None):
    return {"id": id_, "name": name, "shortName": name, "tla": tla}


def raw_match(id_, utc, home, away, status="SCHEDULED", ft=(None, None)):
    return {
        "id": id_, "utcDate": utc, "status": status, "matchday": 1,
        "homeTeam": home, "awayTeam": away,
        "score": {"winner": None, "fullTime": {"home": ft[0], "away": ft[1]}, "halfTime": {}},
    }


def test_season_label():
    assert t.season_label(date(2026, 8, 1)) == "2026-27"
    assert t.season_label(date(1999, 8, 1)) == "1999-00"


def test_find_team_by_name_with_accents_and_tla():
    teams = [
        s.FDTeam.model_validate(team(1, "Deportivo Alavés", "ALA")),
        s.FDTeam.model_validate(team(2, "RC Deportivo de La Coruña")),
    ]
    assert t.find_team(teams).id == 2
    assert t.find_team(teams, 1).id == 1
    with pytest.raises(LookupError):
        t.find_team(teams[:1])


def test_fixtures_filter_sort_and_home_flag():
    a, b, c = team(1, "A"), team(2, "B"), team(3, "C")
    raw = s.FDMatches.model_validate({"matches": [
        raw_match(2, "2026-09-01T18:00:00Z", b, a),
        raw_match(1, "2026-08-16T18:00:00Z", a, b, "FINISHED", (2, 0)),
        raw_match(3, "2026-08-20T18:00:00Z", b, c),
    ]})
    out = t.build_fixtures(raw, 1, "2026-27", NOW)
    assert [x.id for x in out.matches] == [1, 2]
    assert out.matches[0].depor_is_home and not out.matches[1].depor_is_home
    assert out.matches[0].score.home == 2
    assert out.matches[1].score.home is None


def test_fixtures_crest_venue_and_referee():
    a = {**team(1, "A"), "crest": "https://c.example/a.svg"}
    b = team(2, "B")
    away = raw_match(1, "2026-08-16T18:00:00Z", b, a)  # el equipo 1 juega fuera
    away["referees"] = [{"id": 9, "name": "Árbitro Uno", "type": "ASSISTANT_REFEREE_N1"},
                        {"id": 8, "name": "Árbitro Dos", "type": "REFEREE"}]
    own_venue = raw_match(2, "2026-08-23T18:00:00Z", a, b)
    own_venue["venue"] = "Estadio Propio"
    nothing = raw_match(3, "2026-08-30T18:00:00Z", b, a)
    raw = s.FDMatches.model_validate({"matches": [away, own_venue, nothing]})

    out = t.build_fixtures(raw, 1, "2026-27", NOW, {2: "Campo de B", 3: "No se usa"})
    x1, x2, x3 = out.matches
    assert x1.venue == "Campo de B"  # sede del local
    assert x1.referee == "Árbitro Dos"  # prioriza tipo REFEREE
    assert x1.away.crest_url == "https://c.example/a.svg" and x1.home.crest_url is None
    assert x2.venue == "Estadio Propio"  # la del partido manda
    assert x2.referee is None  # sin dato: null, no se inventa
    assert x3.venue == "Campo de B"
    assert t.dump(out)["matches"][0]["away"]["crestUrl"] == "https://c.example/a.svg"


def test_hash_ignores_timestamps_but_not_content():
    base = {"a.json": {"updatedAt": "x", "v": 1}, "meta.json": {"dataHash": "h", "updatedAt": "x"}}
    other = {"a.json": {"updatedAt": "y", "v": 1}, "meta.json": {"dataHash": "z", "updatedAt": "y"}}
    changed = {"a.json": {"updatedAt": "x", "v": 2}, "meta.json": {"dataHash": "h", "updatedAt": "x"}}
    assert t.content_hash(base) == t.content_hash(other)
    assert t.content_hash(base) != t.content_hash(changed)


def test_hash_ignores_volatile_timestamps_at_any_depth():
    """D1-02: capturedAt/generatedAt anidados no son contenido."""
    base = {
        "season.json": {
            "updatedAt": "2026-11-01T10:00:00Z",
            "provenance": {"capturedAt": "2026-11-01T10:00:00Z", "source": "a"},
            "matches": [{"generatedAt": "2026-11-01T10:00:00Z", "value": 1}],
        }
    }
    other = {
        "season.json": {
            "updatedAt": "2026-11-02T10:00:00Z",
            "provenance": {"capturedAt": "2026-11-02T10:00:00Z", "source": "a"},
            "matches": [{"generatedAt": "2026-11-02T10:00:00Z", "value": 1}],
        }
    }
    changed = {
        "season.json": {
            "updatedAt": "2026-11-01T10:00:00Z",
            "provenance": {"capturedAt": "2026-11-01T10:00:00Z", "source": "b"},
            "matches": [{"generatedAt": "2026-11-01T10:00:00Z", "value": 1}],
        }
    }
    assert t.content_hash(base) == t.content_hash(other)
    assert t.content_hash(base) != t.content_hash(changed)


def test_two_passes_with_new_timestamps_do_not_write_again(tmp_path):
    """D1-02: la segunda ingesta idéntica no debe generar commit."""
    meta = json.loads((EXAMPLES / "meta.json").read_text(encoding="utf-8"))
    first = {
        "a.json": {
            "updatedAt": "2026-11-01T10:00:00Z",
            "nested": {"capturedAt": "2026-11-01T10:00:00Z", "value": 1},
        },
        "meta.json": {**meta, "updatedAt": "2026-11-01T10:00:00Z"},
    }
    second = {
        "a.json": {
            "updatedAt": "2026-11-02T10:00:00Z",
            "nested": {"capturedAt": "2026-11-02T10:00:00Z", "value": 1},
        },
        "meta.json": {**meta, "updatedAt": "2026-11-02T10:00:00Z"},
    }
    first_hash = t.content_hash(first)
    second_hash = t.content_hash(second)

    assert first_hash == second_hash
    first["meta.json"]["dataHash"] = first_hash
    second["meta.json"]["dataHash"] = second_hash
    assert write_if_changed(tmp_path, first, first_hash) is True
    assert write_if_changed(tmp_path, second, second_hash) is False


@pytest.mark.parametrize(
    "name",
    [
        *m.FILES,
        *m.NEWS_FILES,
        *m.EXTRA_FILES,
        *m.SNAPSHOT_FILES,
        *m.MATCH_DETAIL_FILES,
        *m.TITLE_DETAIL_FILES,
        *m.PLAYER_FILES,
    ],
)
def test_examples_validate(name):
    model = {
        **m.FILES,
        **m.NEWS_FILES,
        **m.EXTRA_FILES,
        **m.SNAPSHOT_FILES,
        **m.MATCH_DETAIL_FILES,
        **m.TITLE_DETAIL_FILES,
        **m.PLAYER_FILES,
    }[name]
    model.model_validate_json((EXAMPLES / name).read_text(encoding="utf-8"))


def test_old_squad_json_without_crest_fields_validates_as_null():
    """Compatibilidad ADR 0012: un JSON anterior no trae crestUrl ni opponentCrestUrl."""
    old = {
        "updatedAt": NOW,
        "coach": None,
        "players": [
            {
                "id": 1,
                "name": "Jugador Antiguo",
                "position": "Midfield",
                "dateOfBirth": "2000-01-31",
                "nationality": "Spain",
                "shirtNumber": None,
                "contractUntil": None,
                "heightCm": None,
                "career": [
                    {
                        "club": "Club Antiguo",
                        "from": "2014",
                        "to": "2017",
                        "appearances": 10,
                        "goals": 1,
                        "assists": None,
                        "minutes": 900,
                        "yellowCards": 1,
                        "redCards": 0,
                        "seasons": [],
                    }
                ],
                "deporMatches": [
                    {
                        "date": "2026-05-24",
                        "opponent": "Valladolid",
                        "competition": "LaLiga",
                        "home": True,
                        "teamGoals": 2,
                        "opponentGoals": 0,
                        "result": "W",
                        "started": True,
                        "minutes": 90,
                        "goals": 0,
                        "assists": None,
                        "yellowCards": 0,
                        "redCards": 0,
                    }
                ],
            }
        ],
    }
    squad = m.Squad.model_validate(old)
    assert squad.players[0].career[0].crest_url is None
    assert squad.players[0].depor_matches[0].opponent_crest_url is None


def test_write_if_changed(tmp_path):
    files = {n: json.loads((EXAMPLES / n).read_text(encoding="utf-8")) for n in m.FILES}
    assert write_if_changed(tmp_path, files, "0000000000000000") is True
    assert write_if_changed(tmp_path, files, "0000000000000000") is False
    assert write_if_changed(tmp_path, files, "0000000000000000", force=True) is True


def test_write_if_changed_rejects_invalid_model_without_touching_published_files(tmp_path):
    target = tmp_path / "squad.json"
    target.write_text('{"previous":"kept"}\n', encoding="utf-8")
    meta = tmp_path / "meta.json"
    meta.write_text('{"previous":"hash"}\n', encoding="utf-8")
    before = {path.name: path.read_bytes() for path in (target, meta)}
    with pytest.raises(ValueError):
        write_if_changed(
            tmp_path,
            {"squad.json": {"updatedAt": "bad", "players": [{"unexpected": True}]},
             "meta.json": {"schemaVersion": 1, "updatedAt": NOW, "dataHash": "new"}},
            "new",
            force=True,
        )
    assert {path.name: path.read_bytes() for path in (target, meta)} == before


def make_client(handler, sleeps):
    return Client("tok", "test@example.com", transport=httpx.MockTransport(handler), sleep=sleeps.append)


def test_client_retries_on_429():
    calls = []

    def handler(request):
        calls.append(request)
        if len(calls) == 1:
            return httpx.Response(429, headers={"Retry-After": "1"}, json={"message": "slow"})
        return httpx.Response(200, json={"ok": True})

    sleeps = []
    assert make_client(handler, sleeps).get("/x") == {"ok": True}
    assert 1.0 in sleeps
    assert calls[0].headers["X-Auth-Token"] == "tok"
    assert "contact: test@example.com" in calls[0].headers["User-Agent"]


def test_client_raises_on_403():
    client = make_client(lambda r: httpx.Response(403, json={"message": "plan"}), [])
    with pytest.raises(FootballDataError, match="403"):
        client.get("/competitions/PD")


def test_ingest_integrity_rejects_incomplete_table_and_empty_squad():
    standings = m.Standings.model_validate_json((EXAMPLES / "standings.json").read_text())
    squad = m.SquadSummary.model_validate_json((EXAMPLES / "squad.json").read_text())
    with pytest.raises(SystemExit, match="clasificación incompleta"):
        _validate_ingest_integrity(standings.model_copy(update={"table": []}), squad)
    full_table = standings.model_copy(update={"table": [standings.table[0]] * 20})
    with pytest.raises(SystemExit, match="plantilla vacía; se conserva"):
        _validate_ingest_integrity(full_table, squad.model_copy(update={"players": []}))


def _squad_with_two_players():
    return m.Squad(
        updated_at=NOW,
        coach=None,
        players=[m.Player(id=1, name="Uno"), m.Player(id=2, name="Dos")],
    )


def test_squad_payload_publishes_a_summary_and_one_detail_per_player():
    from depor_hub.cli import _squad_payload

    payload = _squad_payload(_squad_with_two_players())

    assert set(payload) == {"squad.json", "players/1.json", "players/2.json"}
    # La lista no lleva historial ni carrera: eso vive en el detalle.
    assert "career" not in payload["squad.json"]["players"][0]
    assert "deporMatches" not in payload["squad.json"]["players"][0]
    assert payload["players/1.json"]["id"] == 1
    assert "career" in payload["players/1.json"]


def test_write_if_changed_creates_nested_player_details(tmp_path):
    squad = _squad_with_two_players()
    files = {
        "squad.json": t.dump(t.build_squad_summary(squad)),
        "players/1.json": t.dump(squad.players[0]),
        "players/2.json": t.dump(squad.players[1]),
        "meta.json": {
            **json.loads((EXAMPLES / "meta.json").read_text(encoding="utf-8")),
            "dataHash": "0000000000000000",
        },
    }

    assert write_if_changed(tmp_path, files, "0000000000000000") is True
    assert (tmp_path / "players" / "1.json").is_file()
    assert (tmp_path / "players" / "2.json").is_file()
    # El hash ya coincide: no se reescribe.
    assert write_if_changed(tmp_path, files, "0000000000000000") is False


def test_remove_stale_players_deletes_details_not_in_the_squad(tmp_path):
    from depor_hub.cli import _remove_stale_players

    directory = tmp_path / "players"
    directory.mkdir()
    for player_id in (1, 2, 3):
        (directory / f"{player_id}.json").write_text("{}", encoding="utf-8")
    (directory / "nota.txt").write_text("no tocar", encoding="utf-8")

    _remove_stale_players(tmp_path, {1, 3})

    assert sorted(path.stem for path in directory.iterdir()) == ["1", "3", "nota"]
