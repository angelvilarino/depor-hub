from __future__ import annotations

import json

import pytest

from depor_hub import cli
from depor_hub import models as m
from depor_hub import rivals as r
from depor_hub import source_models as s
from depor_hub import transform as t
from depor_hub.enrich.http import SourceError

NOW = "2026-10-25T22:00:00Z"

TEAM_A = {"id": 1, "name": "Deportivo", "shortName": "Depor", "tla": "DEP", "crestUrl": None}
TEAM_B = {"id": 2, "name": "Rival", "shortName": "Rival", "tla": "RIV", "crestUrl": None}


def team_ref(team: dict) -> m.TeamRef:
    return m.TeamRef(**team)


def standing(position, team, points, gd=0, gf=0, played=10):
    return m.StandingRow(
        position=position,
        team=team_ref(team),
        played=played,
        won=2,
        draw=5,
        lost=3,
        points=points,
        goals_for=gf,
        goals_against=gf - gd,
        goal_difference=gd,
        form=None,
    )


def raw_match(id_, matchday, home, away, home_goals, away_goals, status="FINISHED"):
    return s.FDMatch.model_validate(
        {
            "id": id_,
            "utcDate": f"2026-08-{matchday + 10:02d}T19:00:00Z",
            "status": status,
            "matchday": matchday,
            "homeTeam": home,
            "awayTeam": away,
            "score": {
                "winner": None,
                "fullTime": {"home": home_goals, "away": away_goals},
                "halfTime": {},
            },
        }
    )


def test_parse_head_to_head_reads_totals_and_last_five():
    html = """
    <div id='valorpj'>80</div><div id='valorpg'>38</div><div id='valorpp'>28</div>
    <div id='valorpe'>14</div><div id='valorgf'>133</div><div id='valorgc'>105</div>
    <tr class="local" data-codi1="13" data-codi2="27">
      <td>16/12/2021</td><td>Copa del Rey</td><td>Ronda 2</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>1</div><div class='resultat-gols'>2</div></td>
      <td></td><td>Osasuna</td>
    </tr>
    <tr data-codi1="27" data-codi2="13">
      <td>13/04/2019</td><td>Segunda División</td><td>Jornada 34</td>
      <td>Osasuna</td><td></td>
      <td><div class='resultat-gols '>2</div><div class='resultat-gols'>1</div></td>
      <td></td><td>Deportivo de La Coruña</td>
    </tr>
    """
    parsed = r.parse_head_to_head(html, "https://example.test/vs")
    assert (parsed.played, parsed.won, parsed.drawn, parsed.lost) == (80, 38, 14, 28)
    assert (parsed.goals_for, parsed.goals_against) == (133, 105)
    assert [meeting.depor_result for meeting in parsed.meetings] == ["L", "L"]
    assert parsed.meetings[0].date == "2021-12-16"
    assert parsed.meetings[0].round_ == "Ronda 2"


def test_parse_head_to_head_aggregates_all_rows_by_decade_and_extremes():
    """Las filas completas de vs.php permiten década, primer cruce y extremos."""
    html = """
    <div id='valorpj'>6</div><div id='valorpg'>3</div><div id='valorpp'>2</div>
    <div id='valorpe'>1</div><div id='valorgf'>10</div><div id='valorgc'>7</div>
    <tr data-codi1="13" data-codi2="99">
      <td>01/05/2021</td><td>Primera División</td><td>Jornada 34</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>3</div><div class='resultat-gols'>0</div></td>
      <td></td><td>Rival</td>
    </tr>
    <tr data-codi1="99" data-codi2="13">
      <td>01/05/2019</td><td>Primera División</td><td>Jornada 34</td>
      <td>Rival</td><td></td>
      <td><div class='resultat-gols '>2</div><div class='resultat-gols'>1</div></td>
      <td></td><td>Deportivo de La Coruña</td>
    </tr>
    <tr data-codi1="13" data-codi2="99">
      <td>01/05/2015</td><td>Segunda División</td><td>Jornada 34</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>1</div><div class='resultat-gols'>1</div></td>
      <td></td><td>Rival</td>
    </tr>
    <tr data-codi1="99" data-codi2="13">
      <td>01/05/2005</td><td>Primera División</td><td>Jornada 34</td>
      <td>Rival</td><td></td>
      <td><div class='resultat-gols '>4</div><div class='resultat-gols'>0</div></td>
      <td></td><td>Deportivo de La Coruña</td>
    </tr>
    <tr data-codi1="13" data-codi2="99">
      <td>01/05/1999</td><td>Primera División</td><td>Jornada 34</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>2</div><div class='resultat-gols'>0</div></td>
      <td></td><td>Rival</td>
    </tr>
    <tr data-codi1="13" data-codi2="99">
      <td>01/05/1995</td><td>Copa del Rey</td><td>Final</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>3</div><div class='resultat-gols'>0</div></td>
      <td></td><td>Rival</td>
    </tr>
    """
    parsed = r.parse_head_to_head(html, "https://example.test/vs", limit=2)
    assert len(parsed.meetings) == 2
    assert [(d.decade, d.played, d.won, d.drawn, d.lost, d.goals_for, d.goals_against) for d in parsed.by_decade] == [
        (1990, 2, 2, 0, 0, 5, 0),
        (2000, 1, 0, 0, 1, 0, 4),
        (2010, 2, 0, 1, 1, 2, 3),
        (2020, 1, 1, 0, 0, 3, 0),
    ]
    assert parsed.first_meeting is not None
    assert parsed.first_meeting.date == "1995-05-01"
    assert parsed.biggest_win is not None
    assert parsed.biggest_win.date == "2021-05-01"  # empate a 3-0: la más reciente
    assert parsed.biggest_defeat is not None
    assert parsed.biggest_defeat.date == "2005-05-01"
    assert parsed.meetings[0].depor_goals == 3
    assert parsed.meetings[0].rival_goals == 0


def test_parse_head_to_head_without_all_rows_does_not_publish_aggregates():
    """Si el HTML no contiene todas las filas, no se inventa el agregado."""
    html = """
    <div id='valorpj'>80</div><div id='valorpg'>38</div><div id='valorpp'>28</div>
    <div id='valorpe'>14</div><div id='valorgf'>133</div><div id='valorgc'>105</div>
    <tr data-codi1="13" data-codi2="99">
      <td>01/05/2021</td><td>Primera División</td><td>Jornada 34</td>
      <td>Deportivo de La Coruña</td><td></td>
      <td><div class='resultat-gols '>3</div><div class='resultat-gols'>0</div></td>
      <td></td><td>Rival</td>
    </tr>
    """
    parsed = r.parse_head_to_head(html, "https://example.test/vs")
    assert parsed.by_decade == []
    assert parsed.first_meeting is None
    assert parsed.biggest_win is None
    assert parsed.biggest_defeat is None


def test_parse_head_to_head_without_totals_raises():
    with pytest.raises(SourceError):
        r.parse_head_to_head("<html></html>", "https://example.test/vs")


def test_parse_head_to_head_with_totals_but_no_meetings_raises():
    """PIPE-07: si el balance dice que hubo partidos, faltan filas es un fallo."""
    html = """
    <div id='valorpj'>80</div><div id='valorpg'>38</div><div id='valorpp'>28</div>
    <div id='valorpe'>14</div><div id='valorgf'>133</div><div id='valorgc'>105</div>
    """
    with pytest.raises(SourceError):
        r.parse_head_to_head(html, "https://example.test/vs")


def test_build_season_evolution_and_summary():
    raw = s.FDMatches.model_validate(
        {
            "matches": [
                raw_match(1, 1, TEAM_A, TEAM_B, 2, 0),
                raw_match(2, 2, TEAM_B, TEAM_A, 1, 1),
            ]
        }
    )
    fixtures = m.Fixtures(
        updated_at=NOW,
        season="2026-27",
        matches=[
            m.Match(
                id=1,
                utc_date="2026-08-11T19:00:00Z",
                status="FINISHED",
                matchday=1,
                stage="REGULAR_SEASON",
                home=team_ref(TEAM_A),
                away=team_ref(TEAM_B),
                score=m.Score(home=2, away=0),
                depor_is_home=True,
                venue=None,
                referee=None,
            ),
            m.Match(
                id=3,
                utc_date="2026-09-01T19:00:00Z",
                status="TIMED",
                matchday=3,
                stage="REGULAR_SEASON",
                home=team_ref(TEAM_A),
                away=team_ref(TEAM_B),
                score=m.Score(),
                depor_is_home=True,
                venue=None,
                referee=None,
            ),
        ],
    )
    standings = m.Standings(
        updated_at=NOW,
        season="2026-27",
        matchday=2,
        table=[
            standing(1, TEAM_B, 12, gd=4, gf=15),
            standing(2, TEAM_A, 11, gd=0, gf=13),
            standing(3, {**TEAM_B, "id": 3, "name": "Tercero"}, 11, gd=-2, gf=8),
        ],
    )
    season = t.build_season(raw, fixtures, standings, 1, "2026-27", NOW)
    assert season.summary.position == 2
    assert [p.matchday for p in season.position_evolution] == [1, 2]
    assert season.form[0].result == "W"
    assert season.summary.points == 11
    assert not hasattr(season, "what_is_at_stake")


def test_season_compatibility_strips_retired_field_but_stays_strict():
    legacy = {
        "updatedAt": NOW,
        "season": "2026-27",
        "team": TEAM_A,
        "summary": {
            "position": 2,
            "points": 11,
            "played": 10,
            "won": 2,
            "drawn": 5,
            "lost": 3,
            "goalsFor": 13,
            "goalsAgainst": 13,
            "goalDifference": 0,
        },
        "whatIsAtStake": {"position": 2, "points": 11, "scenarios": []},
    }
    season = m.Season.model_validate(legacy)
    assert "whatIsAtStake" not in season.model_dump(by_alias=True)
    with pytest.raises(ValueError):
        m.Season.model_validate({**legacy, "unexpected": True})


def test_build_rivals_uses_only_real_data():
    fixtures = m.Fixtures(
        updated_at=NOW,
        season="2026-27",
        matches=[
            m.Match(
                id=1,
                utc_date="2026-08-11T19:00:00Z",
                status="TIMED",
                matchday=1,
                stage="REGULAR_SEASON",
                home=team_ref(TEAM_A),
                away=team_ref(TEAM_B),
                score=m.Score(),
                depor_is_home=True,
                venue=None,
                referee=None,
            )
        ],
    )
    teams = [
        s.FDTeam.model_validate(
            {
                **TEAM_B,
                "coach": {"name": "Entrenador Real", "nationality": "Spain"},
                "squad": [],
            }
        )
    ]
    head = m.HeadToHead(
        source_url="https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=27",
        played=80,
        won=38,
        drawn=14,
        lost=28,
        goals_for=133,
        goals_against=105,
        meetings=[],
    )
    data = r.build_rivals(
        "2026-27",
        1,
        fixtures,
        None,
        teams,
        {2: "27"},
        {2: head},
        NOW,
    )
    assert len(data.rivals) == 1
    rival = data.rivals[0]
    assert rival.coach == "Entrenador Real"
    assert rival.bdfutbol_id == "27"
    assert rival.head_to_head is head


def test_build_rivals_without_sources_keeps_nulls():
    fixtures = m.Fixtures(
        updated_at=NOW,
        season="2026-27",
        matches=[
            m.Match(
                id=1,
                utc_date="2026-08-11T19:00:00Z",
                status="TIMED",
                matchday=1,
                stage="REGULAR_SEASON",
                home=team_ref(TEAM_A),
                away=team_ref(TEAM_B),
                score=m.Score(),
                depor_is_home=True,
                venue=None,
                referee=None,
            )
        ],
    )
    data = r.build_rivals("2026-27", 1, fixtures, None, [], {}, {}, NOW)
    rival = data.rivals[0]
    assert rival.coach is None
    assert rival.head_to_head is None
    assert rival.bdfutbol_id is None


def test_keep_previous_rivals_blocks_publishing_zero_history(tmp_path):
    head = m.HeadToHead(
        source_url="https://example.test/vs",
        played=1,
        won=0,
        drawn=0,
        lost=1,
        goals_for=0,
        goals_against=1,
    )
    previous = m.Rivals(
        updated_at=NOW,
        season="2026-27",
        rivals=[m.Rival(team=team_ref(TEAM_B), head_to_head=head)],
    )
    path = tmp_path / "rivals.json"
    path.write_text(json.dumps(t.dump(previous), ensure_ascii=False), encoding="utf-8")

    assert cli._keep_previous_rivals(tmp_path, 0) is True
    assert cli._keep_previous_rivals(tmp_path, 1) is False

    path.write_text(
        json.dumps(
            t.dump(m.Rivals(updated_at=NOW, season="2026-27", rivals=[m.Rival(team=team_ref(TEAM_B))])),
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    assert cli._keep_previous_rivals(tmp_path, 0) is False

    missing = tmp_path / "sin-datos"
    assert cli._keep_previous_rivals(missing, 0) is False


def test_rivals_guard_distinguishes_a_blocked_source_from_a_degradation():
    # Fuente bloqueada (403/429) en todas las consultas: se conserva sin run rojo.
    assert (
        cli._rivals_guard(with_history=0, previous=True, blocked=19, attempts=19)
        == "keep-blocked"
    )
    # La fuente respondió y aun así no hay cruces: degradación visible (PIPE-07).
    assert (
        cli._rivals_guard(with_history=0, previous=True, blocked=2, attempts=19)
        == "keep-degraded"
    )
    # Sin consultas posibles no se puede culpar al bloqueo.
    assert (
        cli._rivals_guard(with_history=0, previous=True, blocked=0, attempts=0)
        == "keep-degraded"
    )
    # Hay histórico nuevo o no había nada que proteger: se publica.
    assert (
        cli._rivals_guard(with_history=3, previous=True, blocked=0, attempts=19)
        == "publish"
    )
    assert (
        cli._rivals_guard(with_history=0, previous=False, blocked=19, attempts=19)
        == "publish"
    )
