"""Rivales del Depor: histórico completo en BDFutbol y entrenador publicado.

- BDFutbol (`/es/p/vs.php?e1=13&e2=<id>`) da el balance histórico y los últimos cruces.
- football-data.org da el entrenador del equipo en su plantilla publicada.
- No se solicitan estadísticas individuales de rivales: no hay una fuente gratuita
  elegida para publicarlas de forma fiable esta temporada.
- Si una fuente falla, el bloque queda en `null`/`[]`: nunca se rellena a mano.
"""

from __future__ import annotations

import re
from typing import Iterable

from . import models as m
from . import source_models as s
from .enrich.bdfutbol import BASE as BDFUTBOL_BASE
from .enrich.htmlutil import normalize_space, strip_tags
from .enrich.http import PoliteClient, SourceError

DEPOR_BDF_ID = "13"
DONE_STATUSES = {"FINISHED", "AWARDED"}

_TOTALS = {
    "played": re.compile(r"id='valorpj'>\s*(\d+)"),
    "won": re.compile(r"id='valorpg'>\s*(\d+)"),
    "lost": re.compile(r"id='valorpp'>\s*(\d+)"),
    "drawn": re.compile(r"id='valorpe'>\s*(\d+)"),
    "goals_for": re.compile(r"id='valorgf'>\s*(\d+)"),
    "goals_against": re.compile(r"id='valorgc'>\s*(\d+)"),
}
_ROW = re.compile(
    r"<tr[^>]*data-codi1=\"(\d+)\" data-codi2=\"(\d+)\"[^>]*>(.*?)</tr>", re.S
)
_TD = re.compile(r"<td[^>]*>(.*?)</td>", re.S)
_GOALS = re.compile(r"resultat-gols[^>]*>\s*(\d+)")
_DATE = re.compile(r"(\d{2})/(\d{2})/(\d{4})")


def head_to_head_url(rival_bdf_id: str | int, depor_bdf_id: str = DEPOR_BDF_ID) -> str:
    return f"{BDFUTBOL_BASE}/es/p/vs.php?e1={depor_bdf_id}&e2={rival_bdf_id}"


def _aggregates(
    matches: list[m.HeadToHeadMeeting],
    totals: dict[str, int],
) -> tuple[list[m.DecadeRecord], m.HeadToHeadMeeting | None, m.HeadToHeadMeeting | None, m.HeadToHeadMeeting | None]:
    """Agrega por década y elige mayor victoria/derrota de las filas de vs.php.

    Solo se calcula cuando el HTML trae exactamente las filas que declara el
    balance. Si falta una fila, no se publica un agregado incompleto. En caso de
    empate a margen se conserva el partido más reciente, porque las filas de
    BDFutbol vienen de más reciente a más antigua.
    """
    if not matches or len(matches) != totals["played"]:
        return [], None, None, None

    buckets: dict[int, dict[str, int]] = {}
    for meeting in matches:
        decade = (int(meeting.date[:4]) // 10) * 10
        bucket = buckets.setdefault(
            decade,
            {"played": 0, "won": 0, "drawn": 0, "lost": 0, "goals_for": 0, "goals_against": 0},
        )
        bucket["played"] += 1
        bucket[{"W": "won", "D": "drawn", "L": "lost"}[meeting.depor_result]] += 1
        bucket["goals_for"] += meeting.depor_goals or 0
        bucket["goals_against"] += meeting.rival_goals or 0

    by_decade = [
        m.DecadeRecord(decade=decade, **values)
        for decade, values in sorted(buckets.items())
    ]

    first_meeting = min(matches, key=lambda meeting: meeting.date)
    biggest_win: m.HeadToHeadMeeting | None = None
    biggest_defeat: m.HeadToHeadMeeting | None = None
    best_win_margin = 0
    worst_defeat_margin = 0
    for meeting in matches:
        margin = (meeting.depor_goals or 0) - (meeting.rival_goals or 0)
        if margin > best_win_margin:
            best_win_margin, biggest_win = margin, meeting
        if margin < worst_defeat_margin:
            worst_defeat_margin, biggest_defeat = margin, meeting
    return by_decade, first_meeting, biggest_win, biggest_defeat


def parse_head_to_head(
    html: str,
    source_url: str,
    depor_bdf_id: str = DEPOR_BDF_ID,
    limit: int = 5,
) -> m.HeadToHead:
    totals: dict[str, int] = {}
    for name, pattern in _TOTALS.items():
        found = pattern.search(html)
        if not found:
            raise SourceError("BDFutbol no publicó el balance histórico")
        totals[name] = int(found.group(1))

    all_meetings: list[m.HeadToHeadMeeting] = []
    for home_id, _away_id, body in _ROW.findall(html):
        cells = _TD.findall(body)
        if len(cells) < 8:
            continue
        date_match = _DATE.search(normalize_space(strip_tags(cells[0])))
        goals = _GOALS.findall(cells[5])
        if not date_match or len(goals) != 2:
            continue
        day, month, year = date_match.groups()
        home_goals, away_goals = int(goals[0]), int(goals[1])
        depor_home = home_id == depor_bdf_id
        mine = home_goals if depor_home else away_goals
        theirs = away_goals if depor_home else home_goals
        all_meetings.append(
            m.HeadToHeadMeeting(
                date=f"{year}-{month}-{day}",
                competition=normalize_space(strip_tags(cells[1])),
                round_=normalize_space(strip_tags(cells[2])) or None,
                home=normalize_space(strip_tags(cells[3])),
                away=normalize_space(strip_tags(cells[7])),
                home_goals=home_goals,
                away_goals=away_goals,
                depor_result="W" if mine > theirs else "L" if mine < theirs else "D",
                depor_goals=mine,
                rival_goals=theirs,
            )
        )

    if totals["played"] > 0 and not all_meetings:
        # PIPE-07: el balance dice que hubo partidos pero no se parseó ninguno.
        # Es un cambio de HTML, no un rival sin cruces.
        raise SourceError(
            "BDFutbol publicó un balance sin filas de partidos; HTML no reconocido"
        )

    by_decade, first_meeting, biggest_win, biggest_defeat = _aggregates(
        all_meetings, totals
    )
    return m.HeadToHead(
        source_url=source_url,
        played=totals["played"],
        won=totals["won"],
        drawn=totals["drawn"],
        lost=totals["lost"],
        goals_for=totals["goals_for"],
        goals_against=totals["goals_against"],
        meetings=all_meetings[:limit],
        by_decade=by_decade,
        first_meeting=first_meeting,
        biggest_win=biggest_win,
        biggest_defeat=biggest_defeat,
    )


def fetch_head_to_head(
    http: PoliteClient, rival_bdf_id: str | int, depor_bdf_id: str = DEPOR_BDF_ID
) -> m.HeadToHead:
    url = head_to_head_url(rival_bdf_id, depor_bdf_id)
    return parse_head_to_head(http.get(url).text, url, depor_bdf_id)


def opponents(fixtures: m.Fixtures, team_id: int) -> list[m.TeamRef]:
    seen: dict[int, m.TeamRef] = {}
    for match in fixtures.matches:
        other = match.away if match.depor_is_home else match.home
        if other.id != team_id:
            seen.setdefault(other.id, other)
    return list(seen.values())


def build_rivals(
    season: str,
    team_id: int,
    fixtures: m.Fixtures,
    standings: m.Standings | None,
    teams: Iterable[s.FDTeam],
    bdf_ids: dict[int, str],
    heads: dict[int, m.HeadToHead | None],
    updated_at: str,
) -> m.Rivals:
    by_id = {team.id: team for team in teams}
    position = {
        row.team.id: row.position for row in standings.table
    } if standings else {}
    rivals: list[m.Rival] = []
    for team_ref in opponents(fixtures, team_id):
        team = by_id.get(team_ref.id)
        rivals.append(
            m.Rival(
                team=team_ref,
                bdfutbol_id=bdf_ids.get(team_ref.id),
                coach=team.coach.name if team and team.coach else None,
                head_to_head=heads.get(team_ref.id),
            )
        )
    rivals.sort(key=lambda r: (position.get(r.team.id, 99), r.team.name))
    return m.Rivals(updated_at=updated_at, season=season, rivals=rivals)
