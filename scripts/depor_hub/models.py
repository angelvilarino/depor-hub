"""Contratos PÚBLICOS (v1): lo que consume la app. Origen de verdad del esquema (ADR 0003).

Reglas: JSON en camelCase, todas las claves siempre presentes, desconocido = null,
`extra="forbid"` para que cualquier campo nuevo sea una decisión consciente.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Annotated, Any, Literal, Optional

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator, model_validator
from pydantic.alias_generators import to_camel

SCHEMA_VERSION = 1

Confidence = Literal["verified", "cross_checked", "single_source", "estimated"]
PreferredFoot = Literal["left", "right", "both"]

_PARTIAL_DATE = re.compile(r"^\d{4}(-\d{2}(-\d{2}([T ].*)?)?)?$")


def _check_iso(value: str) -> str:
    datetime.fromisoformat(value.replace("Z", "+00:00"))
    return value


IsoDateTime = Annotated[str, AfterValidator(_check_iso)]


class Public(BaseModel):
    model_config = ConfigDict(extra="forbid", alias_generator=to_camel, populate_by_name=True)


class TeamRef(Public):
    id: int
    name: str
    short_name: Optional[str] = None
    tla: Optional[str] = None
    crest_url: Optional[str] = None  # URL externa (ADR 0006): no se almacena ni se redistribuye


class Source(Public):
    name: str
    url: Optional[str] = None
    note: Optional[str] = None


class TeamInfo(TeamRef):
    venue: Optional[str] = None


class Meta(Public):
    schema_version: int
    season: str
    competition_code: str
    competition_name: str
    team: TeamInfo
    updated_at: IsoDateTime
    data_hash: str
    source: Source


class StandingRow(Public):
    position: int
    team: TeamRef
    played: int
    won: int
    draw: int
    lost: int
    points: int
    goals_for: int
    goals_against: int
    goal_difference: int
    form: Optional[str] = None


class Standings(Public):
    updated_at: IsoDateTime
    season: str
    matchday: Optional[int] = None
    table: list[StandingRow]


# --- H5.2: contexto de temporada y rivales (ADR 0017) -------------------------


class SeasonSummary(Public):
    position: int = Field(ge=1)
    points: int = Field(ge=0)
    played: int = Field(ge=0)
    won: int = Field(ge=0)
    drawn: int = Field(ge=0)
    lost: int = Field(ge=0)
    goals_for: int = Field(ge=0)
    goals_against: int = Field(ge=0)
    goal_difference: int


class SeasonFormMatch(Public):
    """Partido terminado con el detalle mínimo para explicar la racha."""

    match_id: int
    matchday: Optional[int] = None
    date: str  # AAAA-MM-DD
    opponent: TeamRef
    home: bool
    score_for: int = Field(ge=0)
    score_against: int = Field(ge=0)
    result: Literal["W", "D", "L"]

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: str) -> str:
        datetime.strptime(v, "%Y-%m-%d")
        return v


class PositionPoint(Public):
    matchday: int = Field(ge=0)
    position: int = Field(ge=1)
    points: int = Field(ge=0)


class Season(Public):
    # Strip the retired H5.2 key on input while keeping every other v1 key strict.
    @model_validator(mode="before")
    @classmethod
    def _drop_retired_stake_scenarios(cls, value: Any) -> Any:
        if isinstance(value, dict) and ("whatIsAtStake" in value or "what_is_at_stake" in value):
            value = dict(value)
            value.pop("whatIsAtStake", None)
            value.pop("what_is_at_stake", None)
        return value

    updated_at: IsoDateTime
    season: str
    matchday: Optional[int] = None
    team: TeamRef
    summary: SeasonSummary
    form: list[SeasonFormMatch] = Field(default_factory=list)
    position_evolution: list[PositionPoint] = Field(default_factory=list)
    provenance: dict[str, Provenance] = Field(default_factory=dict)


class HeadToHeadMeeting(Public):
    date: str
    competition: str
    round_: Optional[str] = Field(default=None, alias="round")
    home: str
    away: str
    home_goals: int = Field(ge=0)
    away_goals: int = Field(ge=0)
    depor_result: Literal["W", "D", "L"]
    # Calculados desde el mismo HTML de vs.php; null en JSON anteriores.
    venue: Optional[str] = None
    depor_goals: Optional[int] = Field(default=None, ge=0)
    rival_goals: Optional[int] = Field(default=None, ge=0)

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: str) -> str:
        datetime.strptime(v, "%Y-%m-%d")
        return v


class DecadeRecord(Public):
    """Agregado G/E/P y goles de una década completa (BDFutbol vs.php)."""

    decade: int = Field(ge=1800, le=2100)
    played: int = Field(ge=0)
    won: int = Field(ge=0)
    drawn: int = Field(ge=0)
    lost: int = Field(ge=0)
    goals_for: int = Field(ge=0)
    goals_against: int = Field(ge=0)

    @field_validator("decade")
    @classmethod
    def _decade_start(cls, v: int) -> int:
        if v % 10 != 0:
            raise ValueError("decade debe ser el primer año de la década")
        return v

    @model_validator(mode="after")
    def _results_add_up(self) -> DecadeRecord:
        if self.won + self.drawn + self.lost != self.played:
            raise ValueError("won + drawn + lost debe ser igual a played")
        return self


class HeadToHead(Public):
    """Balance histórico completo y los últimos cinco cruces (BDFutbol).

    `byDecade`, `firstMeeting`, `biggestWin` y `biggestDefeat` se calculan con
    todas las filas de `vs.php`; si el HTML no trae todas las filas, quedan
    vacíos/null y no se publica un agregado incompleto.
    """

    scope: Literal["all_official_matches"] = "all_official_matches"
    source: str = "BDFutbol"
    confidence: Confidence = "single_source"
    source_url: str
    played: int = Field(ge=0)
    won: int = Field(ge=0)
    drawn: int = Field(ge=0)
    lost: int = Field(ge=0)
    goals_for: int = Field(ge=0)
    goals_against: int = Field(ge=0)
    meetings: list[HeadToHeadMeeting] = Field(default_factory=list)
    by_decade: list[DecadeRecord] = Field(default_factory=list)
    first_meeting: Optional[HeadToHeadMeeting] = None
    biggest_win: Optional[HeadToHeadMeeting] = None
    biggest_defeat: Optional[HeadToHeadMeeting] = None

    @model_validator(mode="after")
    def _aggregates_match_totals(self) -> HeadToHead:
        if not self.by_decade:
            return self
        if sum(item.played for item in self.by_decade) != self.played:
            raise ValueError("byDecade.played no suma el total histórico")
        if sum(item.won for item in self.by_decade) != self.won:
            raise ValueError("byDecade.won no suma el total histórico")
        if sum(item.drawn for item in self.by_decade) != self.drawn:
            raise ValueError("byDecade.drawn no suma el total histórico")
        if sum(item.lost for item in self.by_decade) != self.lost:
            raise ValueError("byDecade.lost no suma el total histórico")
        if sum(item.goals_for for item in self.by_decade) != self.goals_for:
            raise ValueError("byDecade.goalsFor no suma el total histórico")
        if sum(item.goals_against for item in self.by_decade) != self.goals_against:
            raise ValueError("byDecade.goalsAgainst no suma el total histórico")
        return self


class Rival(Public):
    team: TeamRef
    bdfutbol_id: Optional[str] = None
    coach: Optional[str] = None
    head_to_head: Optional[HeadToHead] = None


class Rivals(Public):
    updated_at: IsoDateTime
    season: str
    rivals: list[Rival] = Field(default_factory=list)


class Score(Public):
    home: Optional[int] = None
    away: Optional[int] = None
    half_time_home: Optional[int] = None
    half_time_away: Optional[int] = None
    winner: Optional[str] = None


class Match(Public):
    id: int
    utc_date: IsoDateTime
    status: str
    matchday: Optional[int] = None
    stage: Optional[str] = None
    home: TeamRef
    away: TeamRef
    score: Score
    depor_is_home: bool
    venue: Optional[str] = None  # sede del partido (la del local si la API no la da)
    referee: Optional[str] = None  # solo si la API lo informa


class Fixtures(Public):
    updated_at: IsoDateTime
    season: str
    matches: list[Match]


class MatchSnapshot(Public):
    """Foto congelada de un partido terminado (ADR 0028).

    Se escribe una sola vez, cuando el partido ya tiene marcador final. Sirve para
    que una ficha antigua siga disponible aunque el partido desaparezca de la API.
    No contiene eventos, alineaciones ni estadísticas: esos datos no se inventan.
    """

    match_id: int
    season: str
    captured_at: IsoDateTime
    source: str = "football-data.org"
    status: Literal["FINISHED", "AWARDED"]
    utc_date: IsoDateTime
    matchday: Optional[int] = None
    stage: Optional[str] = None
    home: TeamRef
    away: TeamRef
    score: Score
    depor_is_home: bool
    venue: Optional[str] = None
    referee: Optional[str] = None

    @model_validator(mode="after")
    def _has_final_score(self) -> MatchSnapshot:
        if self.score.home is None or self.score.away is None:
            raise ValueError("un snapshot solo se crea con marcador final")
        return self


# --- Detalle de partido (ADR 0031) -------------------------------------------
# Documento por partido terminado con alineaciones y eventos publicados por BDFutbol.
# No se publican fotos, escudos ni textos de la fuente; los datos desconocidos son null.


MatchSide = Literal["home", "away"]
MatchCardKind = Literal["yellow", "red", "second_yellow"]


class MatchDetailTeam(Public):
    name: str
    bdfutbol_id: Optional[int] = Field(default=None, ge=1)


class MatchDetailPlayer(Public):
    name: str
    shirt_number: Optional[int] = Field(default=None, ge=0)
    bdfutbol_id: Optional[int] = Field(default=None, ge=1)


class MatchDetailLineup(Public):
    coach: Optional[str] = None
    starters: list[MatchDetailPlayer] = Field(default_factory=list)
    substitutes: list[MatchDetailPlayer] = Field(default_factory=list)


class MatchDetailLineups(Public):
    home: MatchDetailLineup = Field(default_factory=MatchDetailLineup)
    away: MatchDetailLineup = Field(default_factory=MatchDetailLineup)


class MatchDetailScoreAfter(Public):
    home: int = Field(ge=0)
    away: int = Field(ge=0)


class MatchDetailGoal(Public):
    minute: int = Field(ge=0)
    minute_label: str
    team: MatchSide
    player: str
    own_goal: bool = False
    penalty: bool = False
    score_after: Optional[MatchDetailScoreAfter] = None


class MatchDetailCard(Public):
    minute: int = Field(ge=0)
    minute_label: str
    team: MatchSide
    player: str
    kind: MatchCardKind


class MatchDetailSubstitution(Public):
    minute: int = Field(ge=0)
    minute_label: str
    team: MatchSide
    player_out: Optional[str] = None
    player_in: Optional[str] = None

    @model_validator(mode="after")
    def _has_player(self) -> MatchDetailSubstitution:
        if not self.player_out and not self.player_in:
            raise ValueError("una sustitución debe indicar al menos un jugador")
        return self


class MatchDetail(Public):
    """Alineaciones y eventos de un partido terminado (ADR 0031).

    `matchId` es el identificador de football-data.org que usa la app; el resto
    procede de BDFutbol. No hay estadísticas, fotos ni datos deducidos: si la
    fuente no publica un evento, no aparece.
    """

    match_id: int
    season: str
    source: str = "BDFutbol"
    source_url: str
    bdfutbol_id: int = Field(ge=1)
    captured_at: IsoDateTime
    competition: Optional[str] = None
    matchday: Optional[int] = Field(default=None, ge=0)
    date: str  # AAAA-MM-DD
    venue: Optional[str] = None
    referee: Optional[str] = None
    home: MatchDetailTeam
    away: MatchDetailTeam
    depor_is_home: bool
    score: Score
    lineups: MatchDetailLineups = Field(default_factory=MatchDetailLineups)
    goals: list[MatchDetailGoal] = Field(default_factory=list)
    cards: list[MatchDetailCard] = Field(default_factory=list)
    substitutions: list[MatchDetailSubstitution] = Field(default_factory=list)

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: str) -> str:
        datetime.strptime(v, "%Y-%m-%d")
        return v


NewsKind = Literal["article", "video"]
NewsGroup = Literal["club", "galicia", "nacional"]


class NewsSource(Public):
    """Medio curado que puede aparecer como representante o en `alsoIn` (ADR 0018)."""

    id: str
    name: str
    group: NewsGroup
    kind: NewsKind = "article"
    homepage: str
    icon_url: Optional[str] = None


class NewsAlsoIn(Public):
    """Otra versión de la misma historia publicada por un medio distinto."""

    source_id: str
    title: str
    url: str
    published_at: IsoDateTime


class NewsStory(Public):
    """Una historia, no un artículo suelto: representante + versiones en otros medios.

    Solo se publica lo que entrega el feed: título, enlace, fecha, miniatura y extracto
    corto. No se descarga ni se scrapea el cuerpo del artículo.
    """

    id: str
    title: str
    url: str
    source_id: str
    published_at: IsoDateTime
    kind: NewsKind = "article"
    summary: Optional[str] = None
    thumbnail_url: Optional[str] = None
    tags: list[str] = Field(default_factory=list)
    also_in: list[NewsAlsoIn] = Field(default_factory=list)


class News(Public):
    """Contrato de noticias v1 reescrito en ADR 0018 (ruptura consciente)."""

    updated_at: IsoDateTime
    sources: list[NewsSource]
    stories: list[NewsStory]


class NewsHome(Public):
    """Vista de portada: las 5–6 historias que pinta Inicio (D1-05).

    `thumbnailUrl` puede ser una ruta relativa a una miniatura propia; la app la
    resuelve contra la base de datos. El resto de URLs siguen siendo absolutas.
    """

    updated_at: IsoDateTime
    sources: list[NewsSource]
    stories: list[NewsStory]


class Provenance(Public):
    """De dónde sale un dato y con qué confianza (ADR 0008)."""

    source: str
    confidence: Confidence = "single_source"
    captured_at: Optional[str] = None
    # Enlace comprobable a la fuente. Null si la fuente no tiene URL pública.
    url: Optional[str] = None


class Social(Public):
    """Handles, no URLs. La app construye los enlaces oficiales."""

    x: Optional[str] = None
    instagram: Optional[str] = None
    tiktok: Optional[str] = None


class PlayerPhoto(Public):
    """Foto externa con su licencia y atribución (ADR 0009).

    `url` apunta siempre a la fuente original: el repositorio no redistribuye binarios.
    Si no hay licencia de reutilización, `license` lo dice explícitamente.
    """

    url: str
    role: Literal["portrait", "action", "other"] = "portrait"
    width: Optional[int] = Field(default=None, ge=1)
    height: Optional[int] = Field(default=None, ge=1)
    license: Optional[str] = None
    license_url: Optional[str] = None
    author: Optional[str] = None
    credit: Optional[str] = None
    source_url: Optional[str] = None


class CareerSeason(Public):
    season: str  # "2009-10"
    appearances: Optional[int] = Field(default=None, ge=0)
    goals: Optional[int] = Field(default=None, ge=0)
    assists: Optional[int] = Field(default=None, ge=0)
    minutes: Optional[int] = Field(default=None, ge=0)
    yellow_cards: Optional[int] = Field(default=None, ge=0)
    red_cards: Optional[int] = Field(default=None, ge=0)

    @field_validator("season")
    @classmethod
    def _season_format(cls, v: str) -> str:
        if not re.fullmatch(r"\d{4}-\d{2}", v):
            raise ValueError("season debe ser AAAA-AA (p. ej. 2009-10)")
        return v


class CareerEntry(Public):
    club: str
    crest_url: Optional[str] = None  # URL externa del escudo (ADR 0012); null si no se resuelve
    # ADR 0014: distingue la trayectoria como jugador de la de entrenador. Default "player"
    # para que el JSON y las cachés anteriores sigan siendo válidos.
    role: Literal["player", "coach"] = "player"
    from_: Optional[str] = Field(default=None, alias="from")  # AAAA, AAAA-MM o AAAA-MM-DD
    to: Optional[str] = None
    appearances: Optional[int] = Field(default=None, ge=0)
    goals: Optional[int] = Field(default=None, ge=0)
    assists: Optional[int] = Field(default=None, ge=0)
    minutes: Optional[int] = Field(default=None, ge=0)
    yellow_cards: Optional[int] = Field(default=None, ge=0)
    red_cards: Optional[int] = Field(default=None, ge=0)
    seasons: list[CareerSeason] = Field(default_factory=list)

    @field_validator("from_", "to")
    @classmethod
    def _partial_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not _PARTIAL_DATE.fullmatch(v):
            raise ValueError("fecha parcial debe ser AAAA, AAAA-MM o AAAA-MM-DD")
        return v


class CareerTotals(Public):
    appearances: Optional[int] = Field(default=None, ge=0)
    goals: Optional[int] = Field(default=None, ge=0)
    assists: Optional[int] = Field(default=None, ge=0)
    minutes: Optional[int] = Field(default=None, ge=0)
    yellow_cards: Optional[int] = Field(default=None, ge=0)
    red_cards: Optional[int] = Field(default=None, ge=0)


class PlayerMatch(Public):
    """Partido disputado con el Depor. Las asistencias no se inventan: null si la fuente no las da."""

    date: str  # AAAA-MM-DD
    opponent: str
    opponent_crest_url: Optional[str] = None  # URL externa del rival (ADR 0012)
    competition: Optional[str] = None
    home: bool
    team_goals: Optional[int] = None
    opponent_goals: Optional[int] = None
    result: Optional[Literal["W", "D", "L"]] = None
    started: Optional[bool] = None
    minutes: Optional[int] = Field(default=None, ge=0)
    goals: Optional[int] = Field(default=None, ge=0)
    assists: Optional[int] = Field(default=None, ge=0)
    yellow_cards: Optional[int] = Field(default=None, ge=0)
    red_cards: Optional[int] = Field(default=None, ge=0)

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: str) -> str:
        datetime.strptime(v, "%Y-%m-%d")
        return v


class StaffMember(Public):
    """Miembro del cuerpo técnico publicado por la web oficial (ADR 0014).

    `role` es una clave estable (``head_coach``, ``assistant_coach``...); la app la
    traduce y, si no la conoce, muestra el texto original sin inventar nada.
    """

    name: str
    role: str
    photo_url: Optional[str] = None


class Coach(Public):
    name: Optional[str] = None
    nationality: Optional[str] = None
    birth_date: Optional[str] = None
    birth_place: Optional[str] = None
    photo_url: Optional[str] = None  # foto oficial del club; URL externa
    since: Optional[str] = None
    contract_until: Optional[str] = None
    # ADR 0014: trayectoria como jugador y como entrenador, y cuerpo técnico oficial.
    career: list[CareerEntry] = Field(default_factory=list)
    staff: list[StaffMember] = Field(default_factory=list)
    provenance: dict[str, Provenance] = Field(default_factory=dict)

    @field_validator("birth_date", "since", "contract_until")
    @classmethod
    def _partial_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not _PARTIAL_DATE.fullmatch(v):
            raise ValueError("fecha parcial debe ser AAAA, AAAA-MM o AAAA-MM-DD")
        return v


class Player(Public):
    id: int
    name: str
    position: Optional[str] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    shirt_number: Optional[int] = None
    contract_until: Optional[str] = None
    height_cm: Optional[int] = None  # ADR 0007: solo de data/manual/squad_extras.yml (con fuente)
    # ADR 0008: ampliación aditiva. Siempre presentes en el JSON; null/[] si no hay dato.
    birth_place: Optional[str] = None
    preferred_foot: Optional[PreferredFoot] = None
    loan_from: Optional[str] = None
    loan_to: Optional[str] = None  # ADR 0010: cedido por el Depor a otro club
    weight_kg: Optional[int] = Field(default=None, ge=0)
    social: Social = Field(default_factory=Social)
    photos: list[PlayerPhoto] = Field(default_factory=list)
    career: list[CareerEntry] = Field(default_factory=list)
    career_totals: CareerTotals = Field(default_factory=CareerTotals)
    depor_matches: list[PlayerMatch] = Field(default_factory=list)
    provenance: dict[str, Provenance] = Field(default_factory=dict)


class PlayerSummary(Public):
    """Fila de plantilla: lo que pinta la lista sin descargar el historial (D1-03).

    El detalle completo vive en ``players/{id}.json``. Si un campo no se muestra
    en la lista, no se publica aquí.
    """

    id: int
    name: str
    position: Optional[str] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    shirt_number: Optional[int] = None
    loan_to: Optional[str] = None  # ADR 0010: cedido por el Depor a otro club
    photos: list[PlayerPhoto] = Field(default_factory=list)


class Squad(Public):
    """Contrato interno completo; se publica como ``SquadSummary`` + un detalle."""

    updated_at: IsoDateTime
    coach: Optional[Coach] = None
    players: list[Player]


class SquadSummary(Public):
    """``squad.json``: resumen de la plantilla y ficha del entrenador."""

    updated_at: IsoDateTime
    coach: Optional[Coach] = None
    players: list[PlayerSummary]


# --- H7: club (ADR 0025) -----------------------------------------------------
# Los campos de procedencia se publican solo donde la app los muestra, como el aforo.


class ClubContact(Public):
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class ClubIdentity(Public):
    official_name: str
    short_name: Optional[str] = None
    founded_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    city: Optional[str] = None
    country: Optional[str] = None
    colors: list[str] = Field(default_factory=list)
    nicknames: list[str] = Field(default_factory=list)
    motto: Optional[str] = None
    president: Optional[str] = None
    entity: Optional[str] = None
    headquarters: Optional[str] = None
    website: Optional[str] = None
    contact: ClubContact = Field(default_factory=ClubContact)


MediaKind = Literal["photo", "logo", "video", "audio", "document", "newspaper"]
MediaOrigin = Literal["commons", "club_official", "press", "other"]
# H2: un dato manual sin contraste suficiente se publica, pero marcado. La UI
# futura puede ocultarlo o enseñarlo como «pendiente de verificar».
DataStatus = Literal["verified", "pending_verification"]


class MediaRef(Public):
    """Referencia a un medio externo con su licencia y atribución.

    Regla del proyecto: las imágenes nuevas no se copian al repositorio. Se
    publica la URL original, el crédito y la licencia; si no hay licencia de
    reutilización, se dice explícitamente. `verifiedAt` es la fecha en la que se
    comprobó que la URL seguía viva, no la fecha del dato deportivo.
    """

    url: str
    kind: MediaKind = "photo"
    width: Optional[int] = Field(default=None, ge=0)
    height: Optional[int] = Field(default=None, ge=0)
    # Pie de foto editorial. Se usa como etiqueta accesible junto al crédito;
    # no se inventa: si no está documentado, queda null.
    caption: Optional[str] = None
    license: Optional[str] = None
    license_url: Optional[str] = None
    author: Optional[str] = None
    credit: Optional[str] = None
    source_url: Optional[str] = None
    origin: MediaOrigin = "other"
    verified_at: Optional[str] = None
    status: DataStatus = "pending_verification"
    # Metadatos de YouTube (ADR 0044). `url` sigue siendo el enlace público.
    youtube_id: Optional[str] = Field(default=None, pattern=r"^[A-Za-z0-9_-]{11}$")
    channel: Optional[str] = None
    title: Optional[str] = None
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    thumbnail_url: Optional[str] = None


def _validate_club_media(value: Optional[MediaRef], field: str) -> Optional[MediaRef]:
    """Un logo o una foto de junta solo vale si el club la publica y se atribuye."""
    if value is None:
        return None
    if value.origin != "club_official":
        raise ValueError(f"{field}.origin debe ser club_official")
    if not value.url.startswith("https://"):
        raise ValueError(f"{field}.url debe ser https")
    if not (value.credit or "").strip():
        raise ValueError(f"{field}.credit no puede estar vacío")
    return value


LyricsRightsStatus = Literal[
    "licensed", "public_domain", "permission_granted", "unknown"
]


class AnthemLyricsRights(Public):
    """Situación legal de una letra publicada.

    `unknown` es un estado honesto, no una licencia. Mientras no haya permiso
    expreso, la app puede mostrar la letra con uso editorial y atribución, pero
    el proyecto no afirma que sea reutilizable.
    """

    status: LyricsRightsStatus = "unknown"
    holder: Optional[str] = None
    license: Optional[str] = None
    license_url: Optional[str] = None
    source_url: Optional[str] = None
    note: Optional[str] = None
    verified_at: Optional[str] = None


AnthemKind = Literal["oficial", "no_oficial", "popular"]


class AnthemCredit(Public):
    """Bloque de créditos de un himno (músicos, producción, grabación...).

    `role` es una clave estable; la app la traduce y, si no la conoce, muestra el
    texto original. `names` conserva una línea por persona o colaboración.
    """

    role: str
    names: list[str] = Field(default_factory=list)
    text: Optional[str] = None


class TimedLyric(Public):
    """Línea de letra con su marca de tiempo en milisegundos.

    Solo se publica cuando existe un `.lrc` validado. El texto plano sigue
    viviendo en `Anthem.lyrics` para el modo sin sincronizar y para compartir.
    """

    time_ms: int = Field(ge=0)
    text: str = Field(min_length=1)


class Anthem(Public):
    id: str
    title: str
    kind: Optional[AnthemKind] = None
    authors: list[str] = Field(default_factory=list)
    year: Optional[int] = Field(default=None, ge=1800, le=2100)
    description: Optional[str] = None
    lyrics: Optional[str] = None
    lyrics_timed: Optional[list[TimedLyric]] = None
    audio_url: Optional[str] = None
    credits: list[AnthemCredit] = Field(default_factory=list)
    media: Optional[MediaRef] = None
    lyrics_rights: Optional[AnthemLyricsRights] = None


class CrestVersion(Public):
    id: str
    year_from: int = Field(ge=1800, le=2100)
    year_to: Optional[int] = Field(default=None, ge=1800, le=2100)
    description: Optional[str] = None
    image: Optional[str] = None  # ruta relativa a data/public/v1, no URL externa
    thumbnail: Optional[str] = None  # WebP ligero para la línea de tiempo (D1-04)
    media: Optional[MediaRef] = None

    @model_validator(mode="after")
    def _years(self) -> CrestVersion:
        if self.year_to is not None and self.year_to < self.year_from:
            raise ValueError("yearTo no puede ser anterior a yearFrom")
        return self


KitType = Literal["home", "away", "third", "gk_home", "gk_away", "gk_third", "special"]


class Kit(Public):
    type: KitType
    manufacturer: Optional[str] = None
    chest_sponsor: Optional[str] = None
    sleeve_sponsor: Optional[str] = None
    back_sponsor: Optional[str] = None
    colors: list[str] = Field(default_factory=list)
    description: Optional[str] = None
    image: Optional[str] = None  # ruta relativa a data/public/v1
    media: Optional[MediaRef] = None


class SeasonKits(Public):
    season: str  # AAAA-AA
    kits: list[Kit] = Field(default_factory=list)

    @field_validator("season")
    @classmethod
    def _season_format(cls, v: str) -> str:
        if not re.fullmatch(r"\d{4}-\d{2}", v):
            raise ValueError("season debe ser AAAA-AA (p. ej. 1999-00)")
        return v


class StadiumCoordinates(Public):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


StadiumStand = Literal["tribuna", "marathon", "pabellon", "preferencia"]
StadiumTier = Literal["upper", "lower"]
StadiumServiceIcon = Literal[
    "locker_room",
    "sauna",
    "medical",
    "recovery",
    "anti_doping",
    "office",
    "scoreboard",
    "restroom",
    "media",
    "press_room",
    "honor_box",
    "vip_box",
    "hospitality",
    "store",
    "accessibility",
    "audio_description",
    "other",
]
StadiumGalleryCategory = Literal[
    "exterior", "interior", "pitch", "stands", "facilities", "history", "other"
]


class StadiumZone(Public):
    """Grada publicada por el club, sin aforo propio (no se inventan asientos).

    `stand` y `tier` permiten colocar la zona en el plano SVG; `name` conserva la
    denominación oficial tal cual la publica el club.
    """

    id: str
    name: str
    stand: StadiumStand
    tier: StadiumTier


class StadiumService(Public):
    """Servicio o instalación del estadio, tal como lo enumera el club.

    `icon` es un vocabulario cerrado para que la app decida el pictograma sin
    interpretar texto libre. `detail` conserva la cifra oficial cuando existe.
    """

    id: str
    name: str
    icon: StadiumServiceIcon = "other"
    detail: Optional[str] = None
    note: Optional[str] = None
    source_url: Optional[str] = None
    verified_at: Optional[str] = None
    status: DataStatus = "pending_verification"


class StadiumGalleryItem(MediaRef):
    """Foto de la galería del estadio: solo medios verificados y atribuidos."""

    id: str
    caption: Optional[str] = None
    category: StadiumGalleryCategory = "other"
    featured: bool = False


class CapacityZone(Public):
    zone: str
    seats: int = Field(ge=0)


class CapacityAlternative(Public):
    """Aforo alternativo publicado por otra fuente (conciertos, configuración UEFA...)."""

    label: str
    total: int = Field(ge=0)
    note: Optional[str] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class VenueSchedule(Public):
    days: Optional[str] = None
    hours: Optional[str] = None
    note: Optional[str] = None
    source_url: Optional[str] = None
    verified_at: Optional[str] = None
    status: DataStatus = "pending_verification"


class VenueAccess(Public):
    public_transport: Optional[str] = None
    parking: Optional[str] = None
    accessibility: Optional[str] = None
    note: Optional[str] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class Tenure(Public):
    """Club o entidad que usa el estadio, con su periodo documentado."""

    club: str
    from_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    to_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    note: Optional[str] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class Capacity(Public):
    total: int = Field(ge=0)
    breakdown: list[CapacityZone] = Field(default_factory=list)
    source_url: Optional[str] = None
    confidence: Confidence = "single_source"
    status: DataStatus = "pending_verification"

    @model_validator(mode="after")
    def _total_is_sum(self) -> Capacity:
        if self.total != sum(zone.seats for zone in self.breakdown):
            raise ValueError("capacity.total debe ser la suma del desglose")
        return self


class Stadium(Public):
    name: str
    address: Optional[str] = None
    coordinates: Optional[StadiumCoordinates] = None
    opened_on: Optional[str] = None  # AAAA-MM-DD
    renovations: list[str] = Field(default_factory=list)
    pitch: Optional[str] = None
    dimensions: Optional[str] = None
    access: Optional[str] = None
    transport: Optional[str] = None
    parking: Optional[str] = None
    capacity: Optional[Capacity] = None
    description: Optional[str] = None
    schedule: Optional[VenueSchedule] = None
    access_details: Optional[VenueAccess] = None
    capacity_alternatives: list[CapacityAlternative] = Field(default_factory=list)
    tenants: list[Tenure] = Field(default_factory=list)
    media: list[MediaRef] = Field(default_factory=list)
    zones: list[StadiumZone] = Field(default_factory=list)
    services: list[StadiumService] = Field(default_factory=list)
    gallery: list[StadiumGalleryItem] = Field(default_factory=list)
    # ADR 0052: plano oficial de sectores con su procedencia. `plan_url` se
    # mantiene como alias heredado y solo se usa si `plan` no está publicado.
    plan: Optional[MediaRef] = None
    plan_url: Optional[str] = None

    @field_validator("opened_on")
    @classmethod
    def _full_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            datetime.strptime(v, "%Y-%m-%d")
        return v

    @model_validator(mode="after")
    def _unique_zones_and_services(self) -> Stadium:
        for label, items in (("zones", self.zones), ("services", self.services)):
            ids = [item.id for item in items]
            if len(ids) != len(set(ids)):
                raise ValueError(f"stadium.{label} no puede repetir id")
        gallery_ids = [item.id for item in self.gallery]
        if len(gallery_ids) != len(set(gallery_ids)):
            raise ValueError("stadium.gallery no puede repetir id")
        for item in self.gallery:
            if item.status != "verified":
                raise ValueError("stadium.gallery solo admite medios verificados")
            if item.origin not in ("commons", "club_official"):
                raise ValueError("stadium.gallery solo admite Commons o el club")
            if not item.url.startswith("https://"):
                raise ValueError("stadium.gallery exige URL https")
            if not (item.license or "").strip():
                raise ValueError("stadium.gallery exige licencia explícita")
            if not (item.credit or "").strip():
                raise ValueError("stadium.gallery exige crédito")
        return self


class Price(Public):
    label: str
    price_eur: Optional[float] = Field(default=None, ge=0)
    note: Optional[str] = None


class Tickets(Public):
    season: Optional[str] = None
    zones: list[Price] = Field(default_factory=list)
    purchase_url: Optional[str] = None
    note: Optional[str] = None


class ClubLink(Public):
    id: str
    label: str
    url: str


RoomAccent = Literal["white", "gold", "blue"]
PieceCategory = Literal["jersey", "ball", "trophy", "document", "boot", "photo", "other"]
FacilityCategory = Literal[
    "pitch", "gym", "medical", "residence", "office", "sustainability", "other"
]
TrainingGalleryCategory = Literal["pitches", "buildings", "aerial", "facilities", "other"]


class MuseumRoom(Public):
    """Sala temática del museo con acento visual propio y fotos opcionales."""

    id: str
    name: str
    accent: RoomAccent
    description: Optional[str] = None
    media: list[MediaRef] = Field(default_factory=list)
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class MuseumPractical(Public):
    """Información práctica estructurada del museo (horarios y acceso)."""

    schedule: Optional[VenueSchedule] = None
    access: Optional[VenueAccess] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class MuseumPiece(Public):
    """Pieza destacada del museo con procedencia y foto verificada opcional."""

    id: str
    title: str
    category: PieceCategory = "other"
    year: Optional[int] = Field(default=None, ge=1800, le=2100)
    description: Optional[str] = None
    media: Optional[MediaRef] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class MuseumTrophyRef(Public):
    """Filtro opcional hacia ediciones de `titles.json` expuestas en el museo."""

    competition: str
    year: int = Field(ge=1800, le=2100)


class Museum(Public):
    name: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    schedule: Optional[str] = None
    media: list[MediaRef] = Field(default_factory=list)
    prices: list[Price] = Field(default_factory=list)
    links: list[ClubLink] = Field(default_factory=list)
    collection_count: Optional[int] = Field(default=None, ge=0)
    rooms: list[MuseumRoom] = Field(default_factory=list)
    services: list[str] = Field(default_factory=list)
    practical: Optional[MuseumPractical] = None
    pieces: list[MuseumPiece] = Field(default_factory=list)
    trophy_editions: list[MuseumTrophyRef] = Field(default_factory=list)


class VenueStat(Public):
    """Cifra destacada de una instalación con unidad y procedencia."""

    key: str
    value: float
    unit: Optional[str] = None
    label: Optional[str] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class Facility(Public):
    """Instalación documentada de la ciudad deportiva."""

    id: str
    name: str
    category: FacilityCategory = "other"
    description: Optional[str] = None
    media: Optional[MediaRef] = None
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"


class TrainingGalleryItem(MediaRef):
    """Foto de la galería de la ciudad deportiva con categoría opcional."""

    id: Optional[str] = None
    caption: Optional[str] = None
    category: TrainingGalleryCategory = "other"


class TrainingCenter(Public):
    name: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    facilities: list[str] = Field(default_factory=list)
    coordinates: Optional[StadiumCoordinates] = None
    gallery: list[TrainingGalleryItem] = Field(default_factory=list)
    plan: Optional[MediaRef] = None
    stats: list[VenueStat] = Field(default_factory=list)
    facility_details: list[Facility] = Field(default_factory=list)
    highlights: list[str] = Field(default_factory=list)
    source_url: Optional[str] = None


class BoardMember(Public):
    name: str
    role: Optional[str] = None
    photo: Optional[MediaRef] = None
    responsibilities: list[str] = Field(default_factory=list)
    since: Optional[str] = None
    bio: Optional[str] = None
    note: Optional[str] = None
    source_url: Optional[str] = None
    verified_at: Optional[str] = None
    status: DataStatus = "pending_verification"

    @field_validator("since")
    @classmethod
    def _partial_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not _PARTIAL_DATE.fullmatch(v):
            raise ValueError("fecha parcial debe ser AAAA, AAAA-MM o AAAA-MM-DD")
        return v

    @field_validator("photo")
    @classmethod
    def _photo(cls, v: Optional[MediaRef]) -> Optional[MediaRef]:
        if v is None:
            return None
        updates: dict[str, str] = {}
        if not (v.credit or "").strip():
            updates["credit"] = "© RC Deportivo de La Coruña"
        if not (v.license or "").strip():
            updates["license"] = "Uso editorial del club (sin licencia de reutilización)"
        if updates:
            v = v.model_copy(update=updates)
        return _validate_club_media(v, "photo")

    @model_validator(mode="after")
    def _verified_needs_date(self) -> "BoardMember":
        if self.status == "verified" and not self.verified_at:
            raise ValueError("status verified requiere verified_at")
        return self


class Board(Public):
    president: Optional[str] = None
    president_profile: Optional[BoardMember] = None
    members: list[BoardMember] = Field(default_factory=list)
    sporting_director: Optional[str] = None
    note: Optional[str] = None


SponsorRole = Literal["principal", "technical", "official", "collaborator", "other"]


class Sponsor(Public):
    """Patrocinio con su papel, vigencia y fuente. No sustituye a `Sponsors.official`."""

    name: str
    role: SponsorRole = "official"
    category: Optional[str] = None
    since_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    until_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    url: Optional[str] = None
    note: Optional[str] = None
    logo: Optional[MediaRef] = None
    source_url: Optional[str] = None
    verified_at: Optional[str] = None
    status: DataStatus = "pending_verification"

    @field_validator("logo")
    @classmethod
    def _logo(cls, v: Optional[MediaRef]) -> Optional[MediaRef]:
        return _validate_club_media(v, "logo")

    @model_validator(mode="after")
    def _verified_needs_date(self) -> "Sponsor":
        if self.status == "verified" and not self.verified_at:
            raise ValueError("status verified requiere verified_at")
        return self


class Sponsors(Public):
    principal: Optional[str] = None
    technical: Optional[str] = None
    official: list[str] = Field(default_factory=list)
    collaborators: list[str] = Field(default_factory=list)
    since_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    details: list[Sponsor] = Field(default_factory=list)


class Title(Public):
    competition: str
    years: list[int] = Field(default_factory=list)


TitleScope = Literal["national", "regional", "international", "other"]


class GoalScorer(Public):
    player: str
    goals: int = Field(ge=0)
    minute: Optional[int] = Field(default=None, ge=0, le=130)
    team: Optional[str] = None
    note: Optional[str] = None


class FinalMatch(Public):
    date: Optional[str] = None  # AAAA-MM-DD
    competition: Optional[str] = None
    round_: Optional[str] = Field(default=None, alias="round")
    home: Optional[str] = None
    away: Optional[str] = None
    home_goals: Optional[int] = Field(default=None, ge=0)
    away_goals: Optional[int] = Field(default=None, ge=0)
    # Marcador global de una eliminatoria a doble partido (por ejemplo, «5–1»).
    # Para una final única queda null.
    aggregate: Optional[str] = None
    venue: Optional[str] = None
    referee: Optional[str] = None
    goal_scorers: list[GoalScorer] = Field(default_factory=list)
    note: Optional[str] = None
    source_url: Optional[str] = None

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            datetime.strptime(v, "%Y-%m-%d")
        return v


class TitleSquadMember(Public):
    name: str
    role: Optional[str] = None
    appearances: Optional[int] = Field(default=None, ge=0)
    goals: Optional[int] = Field(default=None, ge=0)
    shirt_number: Optional[int] = Field(default=None, ge=0)
    # Foto del jugador: URL externa (Wikimedia Commons o medio) o `photo` con
    # licencia y atribución. Si no hay ninguna verificada, la app pinta iniciales.
    photo_url: Optional[str] = None
    photo: Optional[MediaRef] = None


class TitleEdition(Public):
    """Una edición concreta de un título, con detalle opcional y procedencia.

    La app puede seguir usando `Club.titles` (agrupado por competición). Este
    contrato añade la edición individual sin romper el bloque legado.
    """

    # Identificador estable para enlazar desde otras pantallas (por ejemplo,
    # `titulos/copa-del-rey-1995`). No depende de la ficha rica.
    slug: Optional[str] = Field(default=None, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    competition: str
    year: int = Field(ge=1800, le=2100)
    season: Optional[str] = None
    scope: Optional[TitleScope] = None
    status: DataStatus = "pending_verification"
    # Solo los títulos reconocidos oficialmente por la RFEF; el resto se agrupa
    # bajo «Otros títulos» en la app.
    official: bool = False
    headline: Optional[str] = None
    # Enlace explícito a `title-details/<slug>.json` cuando la edición tiene
    # ficha rica publicada. Null = la lista muestra la tarjeta compacta.
    detail_slug: Optional[str] = Field(
        default=None, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
    )
    # Identificador de YouTube del resumen oficial. Null = el bloque se oculta.
    highlights_video_id: Optional[str] = Field(
        default=None, pattern=r"^[A-Za-z0-9_-]{11}$"
    )
    coach: Optional[str] = None
    coach_provenance: Optional[Provenance] = None
    final_match: Optional[FinalMatch] = None
    top_scorers: list[GoalScorer] = Field(default_factory=list)
    squad: list[TitleSquadMember] = Field(default_factory=list)
    # Once inicial documentado de la final o del partido decisivo. Cada jugador
    # puede llevar dorsal y foto; sin foto se muestran sus iniciales.
    lineup: list[TitleSquadMember] = Field(default_factory=list)
    squad_provenance: Optional[Provenance] = None
    media: list[MediaRef] = Field(default_factory=list)
    note: Optional[str] = None
    provenance: Provenance


class Titles(Public):
    updated_at: IsoDateTime
    editions: list[TitleEdition] = Field(default_factory=list)


# --- Ficha rica de un título (H8) ---------------------------------------------
# Documento por edición en `data/public/v1/title-details/<slug>.json`. Es
# aditivo: `titles.json` sigue siendo la lista canónica y la app puede vivir sin
# estas fichas. Todo lo que no esté documentado se queda en null o en lista vacía.


class TitleLineup(Public):
    team: str
    coach: Optional[str] = None
    starters: list[MatchDetailPlayer] = Field(default_factory=list)
    substitutes: list[MatchDetailPlayer] = Field(default_factory=list)
    source_url: Optional[str] = None


class TitleMatch(FinalMatch):
    """Partido de la ficha: marcador y goleadores de `FinalMatch` + alineaciones."""

    lineups: list[TitleLineup] = Field(default_factory=list)


class TitleSeasonSummary(Public):
    season: Optional[str] = None
    competition: Optional[str] = None
    position: Optional[int] = Field(default=None, ge=1)
    points: Optional[int] = Field(default=None, ge=0)
    played: Optional[int] = Field(default=None, ge=0)
    won: Optional[int] = Field(default=None, ge=0)
    drawn: Optional[int] = Field(default=None, ge=0)
    lost: Optional[int] = Field(default=None, ge=0)
    goals_for: Optional[int] = Field(default=None, ge=0)
    goals_against: Optional[int] = Field(default=None, ge=0)
    top_scorer: Optional[str] = None
    top_scorer_goals: Optional[int] = Field(default=None, ge=0)
    coach: Optional[str] = None
    squad: list[TitleSquadMember] = Field(default_factory=list)
    source_url: Optional[str] = None
    provenance: Optional[Provenance] = None


class TitleVideo(Public):
    """Vídeo de YouTube con metadatos mínimos; nunca se descarga el binario."""

    provider: Literal["youtube"] = "youtube"
    video_id: str
    title: str
    channel: Optional[str] = None
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    thumbnail_url: Optional[str] = None
    published_at: Optional[str] = None
    official: bool = False
    source_url: Optional[str] = None
    status: DataStatus = "pending_verification"
    captured_at: Optional[str] = None

    @field_validator("video_id")
    @classmethod
    def _video_id(cls, v: str) -> str:
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", v):
            raise ValueError("videoId de YouTube inválido")
        return v


class TitlePressItem(Public):
    """Recorte de hemeroteca: enlace y cita breve, nunca la página completa."""

    outlet: str
    headline: str
    date: Optional[str] = None
    url: str
    page: Optional[str] = None
    excerpt: Optional[str] = None
    credit: Optional[str] = None
    license: Optional[str] = None
    license_url: Optional[str] = None
    status: DataStatus = "pending_verification"

    @field_validator("date")
    @classmethod
    def _date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not _PARTIAL_DATE.match(v):
            raise ValueError("fecha de hemeroteca inválida")
        return v


class TitleCuriosity(Public):
    title: str
    body: str
    source_url: Optional[str] = None


class TitleQuote(Public):
    text: str
    author: Optional[str] = None
    role: Optional[str] = None
    date: Optional[str] = None
    source_url: Optional[str] = None

    @field_validator("date")
    @classmethod
    def _date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not _PARTIAL_DATE.match(v):
            raise ValueError("fecha de la cita inválida")
        return v


class TitleRecord(Public):
    label: str
    value: str
    detail: Optional[str] = None
    source_url: Optional[str] = None


class TitleDetail(Public):
    """Ficha rica de una edición concreta.

    `matches` admite uno o dos partidos (ida y vuelta). `updatedAt` lo rellena el
    publicador solo cuando cambia el contenido; el YAML puede omitirlo.
    """

    slug: str
    competition: str
    year: int = Field(ge=1800, le=2100)
    season: Optional[str] = None
    status: DataStatus = "pending_verification"
    headline: Optional[str] = None
    summary: Optional[str] = None
    hero: Optional[MediaRef] = None
    records: list[TitleRecord] = Field(default_factory=list)
    matches: list[TitleMatch] = Field(default_factory=list)
    season_summary: Optional[TitleSeasonSummary] = None
    videos: list[TitleVideo] = Field(default_factory=list)
    photos: list[MediaRef] = Field(default_factory=list)
    press: list[TitlePressItem] = Field(default_factory=list)
    curiosities: list[TitleCuriosity] = Field(default_factory=list)
    quotes: list[TitleQuote] = Field(default_factory=list)
    provenance: Provenance
    updated_at: Optional[IsoDateTime] = None

    @field_validator("slug")
    @classmethod
    def _slug(cls, v: str) -> str:
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", v):
            raise ValueError("slug inválido: usa minúsculas, números y guiones")
        return v

    @model_validator(mode="after")
    def _at_most_two_matches(self) -> TitleDetail:
        if len(self.matches) > 2:
            raise ValueError("una ficha admite como máximo ida y vuelta")
        return self



class Rivalry(Public):
    rival: str
    description: Optional[str] = None
    since_year: Optional[int] = Field(default=None, ge=1800, le=2100)


class RivalryColor(Public):
    """Color de identidad del rival con su fuente; nunca se deduce del escudo."""

    hex: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    provenance: Provenance


class RivalryStadium(Public):
    name: str
    city: Optional[str] = None
    source_url: Optional[str] = None


class RivalryTeam(Public):
    """Identidad visual del rival para la cabecera y el carrusel de escudos."""

    name: Optional[str] = None
    short_name: Optional[str] = None
    crest_url: Optional[str] = None
    colors: list[RivalryColor] = Field(default_factory=list)
    stadium: Optional[RivalryStadium] = None


class TopScorer(Public):
    player: str
    goals: int = Field(ge=0)
    note: Optional[str] = None
    status: DataStatus = "pending_verification"
    provenance: Provenance


class ClubSpell(Public):
    from_: Optional[int] = Field(default=None, alias="from", ge=1800, le=2100)
    to: Optional[int] = Field(default=None, ge=1800, le=2100)
    note: Optional[str] = None

    @model_validator(mode="after")
    def _years_in_order(self) -> ClubSpell:
        if self.from_ is not None and self.to is not None and self.from_ > self.to:
            raise ValueError("from no puede ser posterior a to")
        return self


class SharedPerson(Public):
    name: str
    role: Literal["player", "coach", "player_coach"]
    depor: ClubSpell = Field(default_factory=ClubSpell)
    rival: ClubSpell = Field(default_factory=ClubSpell)
    status: DataStatus = "pending_verification"
    provenance: Provenance


class RivalryMeeting(Public):
    date: str  # AAAA-MM-DD
    competition: Optional[str] = None
    round_: Optional[str] = Field(default=None, alias="round")
    home: str
    away: str
    home_goals: int = Field(ge=0)
    away_goals: int = Field(ge=0)
    note: Optional[str] = None
    source_url: Optional[str] = None
    venue: Optional[str] = None
    depor_goals: Optional[int] = Field(default=None, ge=0)
    rival_goals: Optional[int] = Field(default=None, ge=0)
    status: DataStatus = "pending_verification"
    provenance: Optional[Provenance] = None
    video: Optional[MediaRef] = None

    @field_validator("date")
    @classmethod
    def _full_date(cls, v: str) -> str:
        datetime.strptime(v, "%Y-%m-%d")
        return v


class RivalryFact(Public):
    text: str
    status: DataStatus = "pending_verification"
    provenance: Provenance


class RivalryPlayer(Public):
    """Protagonista del derbi: retrato real enlazado, nunca inventado.

    `photo_url` es el enlace directo que pinta la tarjeta; `photo` conserva la
    ficha completa (autor, licencia y origen) para «Fuentes y créditos». La app
    cae a las iniciales si la imagen no existe o falla.
    """

    name: str
    photo_url: Optional[str] = None
    photo: Optional[MediaRef] = None
    club: Optional[str] = None
    era: Optional[str] = None
    note: Optional[str] = None
    status: DataStatus = "pending_verification"
    provenance: Optional[Provenance] = None


class RivalryMoment(Public):
    """Una imagen, portada o vídeo de la galería «Momentos de derbi»."""

    media: MediaRef
    caption: Optional[str] = None
    status: DataStatus = "pending_verification"
    provenance: Optional[Provenance] = None


class RivalryDetail(Public):
    """Rivalidad con narrativa, cruces icónicos y balance histórico opcional.

    No sustituye a `Club.rivalries`; lo amplía en un fichero opcional. El balance
    lo rellena el pipeline desde BDFutbol y conserva su propia fuente.
    """

    rival: str
    rival_bdfutbol_id: Optional[str] = None
    description: Optional[str] = None
    since_year: Optional[int] = Field(default=None, ge=1800, le=2100)
    tier: Optional[Literal["derbi", "historico"]] = None
    status: DataStatus = "pending_verification"
    team: Optional[RivalryTeam] = None
    head_to_head: Optional[HeadToHead] = None
    iconic_matches: list[RivalryMeeting] = Field(default_factory=list)
    top_scorers: list[TopScorer] = Field(default_factory=list)
    shared_people: list[SharedPerson] = Field(default_factory=list)
    facts: list[RivalryFact] = Field(default_factory=list)
    media: list[MediaRef] = Field(default_factory=list)
    hero_image: Optional[MediaRef] = None
    players: list[RivalryPlayer] = Field(default_factory=list)
    moments: list[RivalryMoment] = Field(default_factory=list)
    provenance: Provenance


class Rivalries(Public):
    updated_at: IsoDateTime
    rivalries: list[RivalryDetail] = Field(default_factory=list)


class ClubLinks(Public):
    website: Optional[str] = None
    app: Optional[str] = None
    x: Optional[str] = None
    instagram: Optional[str] = None
    tiktok: Optional[str] = None
    youtube: Optional[str] = None
    facebook: Optional[str] = None
    twitch: Optional[str] = None
    whatsapp: Optional[str] = None
    store: Optional[str] = None
    tickets: Optional[str] = None
    museum: Optional[str] = None
    others: list[ClubLink] = Field(default_factory=list)


class Club(Public):
    updated_at: IsoDateTime
    identity: ClubIdentity
    anthems: list[Anthem] = Field(default_factory=list)
    crests: list[CrestVersion] = Field(default_factory=list)
    kits: list[SeasonKits] = Field(default_factory=list)
    stadium: Optional[Stadium] = None
    tickets: Optional[Tickets] = None
    museum: Optional[Museum] = None
    training_center: Optional[TrainingCenter] = None
    board: Optional[Board] = None
    sponsors: Optional[Sponsors] = None
    titles: list[Title] = Field(default_factory=list)
    rivalries: list[Rivalry] = Field(default_factory=list)
    facts: list[str] = Field(default_factory=list)
    links: ClubLinks = Field(default_factory=ClubLinks)
    media: list[MediaRef] = Field(default_factory=list)


class StatusFile(Public):
    """Estado de un JSON publicado, sin inferir salud por su antigüedad."""

    name: str
    present: bool
    updated_at: Optional[IsoDateTime] = None
    age_minutes: Optional[int] = Field(default=None, ge=0)
    detail: Optional[str] = None


class StatusWorkflow(Public):
    """Última ejecución completada de un workflow de datos.

    Cada workflow tiene su propia ventana: Rivals es semanal y no puede quedar
    en rojo solo porque no aparece entre los 50 runs globales (PIPE-05). La
    antigüedad se mide desde el último éxito, no desde el último intento.
    """

    name: str
    file: str
    conclusion: Optional[str] = None
    updated_at: Optional[IsoDateTime] = None
    last_success_at: Optional[IsoDateTime] = None
    expected_within_hours: Optional[int] = Field(default=None, ge=1)
    stale: Optional[bool] = None
    url: Optional[str] = None


class Status(Public):
    """Diagnóstico operativo publicado en la rama `status` (ADR 0027).

    No sustituye a `meta.json` ni a `news.json`: solo dice qué se publicó, cuándo
    y cómo terminó la última pasada de cada workflow. La app no depende de él.
    """

    updated_at: IsoDateTime
    commit: Optional[str] = None
    ok: bool
    files: list[StatusFile] = Field(default_factory=list)
    workflows: list[StatusWorkflow] = Field(default_factory=list)


# nombre de fichero -> modelo
FILES: dict[str, type[Public]] = {
    "meta.json": Meta,
    "standings.json": Standings,
    "fixtures.json": Fixtures,
    "squad.json": SquadSummary,
    "season.json": Season,
    "club.json": Club,
}

# Detalle por jugador: `players/{id}.json`. No entra en FILES porque su nombre
# depende del id; se valida y publica aparte (D1-03).
PLAYER_FILES: dict[str, type[Public]] = {
    "player.json": Player,
}

# Ficheros que alimentan meta.dataHash (solo datos deportivos). club.json tiene
# su propia escritura idempotente y no debe cambiar el hash de la ingesta.
SPORTS_FILES = ("meta.json", "standings.json", "fixtures.json", "squad.json", "season.json")

# Contratos que aún no publica la ingesta (news.json llega en H6) pero que la app
# ya puede leer de forma opcional. Se exportan igual para mantener Pydantic como origen.
NEWS_FILES: dict[str, type[Public]] = {
    "news.json": News,
    "news-home.json": NewsHome,
}

# Contexto que se publica en su propio comando (rivals.json): la app lo trata como
# opcional, igual que news.json, y funciona con 404 o con una caché anterior.
# `titles.json` y `rivalries.json` son ampliaciones editoriales opcionales: si no
# existen, la app sigue leyendo `club.json`.
EXTRA_FILES: dict[str, type[Public]] = {
    "rivals.json": Rivals,
    "titles.json": Titles,
    "rivalries.json": Rivalries,
}

# Ficheros de EXTRA_FILES que no son obligatorios en `validate`: 404 = sin datos.
OPTIONAL_FILES: frozenset[str] = frozenset({"titles.json", "rivalries.json", "news-home.json"})

# Diagnóstico operativo (ADR 0027): se publica en la rama `status`, no en Pages.
# Se genera su esquema con el resto, pero `validate` no lo exige en data/public/v1.
STATUS_FILES: dict[str, type[Public]] = {
    "status.json": Status,
}

# Snapshot congelado de un partido terminado (ADR 0028). El fichero real vive en
# data/public/v1/snapshots/<season>/<matchId>.json; este nombre solo genera el esquema.
SNAPSHOT_FILES: dict[str, type[Public]] = {
    "snapshot.json": MatchSnapshot,
}

# Detalle de un partido terminado (ADR 0031). El fichero real vive en
# data/public/v1/match-details/<season>/<matchId>.json.
MATCH_DETAIL_FILES: dict[str, type[Public]] = {
    "match-detail.json": MatchDetail,
}

# Ficha rica de un título (H8). El fichero real vive en
# data/public/v1/title-details/<slug>.json.
TITLE_DETAIL_FILES: dict[str, type[Public]] = {
    "title-detail.json": TitleDetail,
}
