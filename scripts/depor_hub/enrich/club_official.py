"""Web oficial del club: patrocinadores y consejo de administración.

La página de patrocinadores publica 19 marcas agrupadas en «Principal»,
«Premium» y «Official», cada una con su logotipo y su enlace de salida. La
página del consejo publica seis fichas con nombre, cargo, foto y biografía
profesional.

Reglas:

- Solo se leen datos publicados por el club. Nunca se inventan cargos, fechas,
  responsabilidades ni categorías.
- El lugar y el año de nacimiento que aparecen al inicio de algunas biografías
  no se publican: se recortan antes de proponer el texto.
- La salida es una propuesta en `data/manual/club_official.proposed.yml`.
  Nunca se aplica sola a `club.yml` ni a `club.json`.
- Los logotipos y las fotos se enlazan en caliente al CDN del club, con crédito
  y sin licencia de reutilización (ADR 0038).
"""

from __future__ import annotations

import html as html_lib
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import yaml

from .htmlutil import normalize_space, strip_tags
from .http import PoliteClient, SourceError

SPONSORS_URL = "https://www.rcdeportivo.es/es/sponsors"
BOARD_URL = "https://www.rcdeportivo.es/es/consejo-de-administracion"

LOGO_CREDIT = "Logotipo oficial publicado por el RC Deportivo de La Coruña."
PHOTO_CREDIT = "© RC Deportivo de La Coruña"
EDITORIAL_LICENSE = "Uso editorial del club (sin licencia de reutilización)"

# Parámetros de campaña que no aportan nada al enlace editorial. Se eliminan
# del destino del patrocinador, no del logotipo.
_TRACKING_KEYS = frozenset(
    {
        "gclid",
        "gbraid",
        "wbraid",
        "fbclid",
        "msclkid",
        "mc_cid",
        "mc_eid",
        "_ga",
        "_gl",
        "igshid",
        "mt",
        "ref",
        "ref_",
    }
)
_TRACKING_PREFIXES = ("utm_", "hsa_", "gad_")

_MONTHS = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "setiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}

_SPONSOR_SECTION = re.compile(
    r'<section[^>]*class="[^"]*\bw-full\b[^"]*"[^>]*>\s*'
    r"<h2[^>]*>([^<]+)</h2>(.*?)</section>",
    re.S,
)
_SPONSOR_CARD = re.compile(
    r'<a href="([^"]+)"[^>]*>\s*<picture[^>]*>.*?'
    r'<img[^>]*\bsrc="([^"]+)"[^>]*>.*?</a></div>'
    r"<span[^>]*>([^<]+)</span>",
    re.S,
)

_BOARD_BLOCK = re.compile(
    r'<div[^>]*class="[^"]*\brelative\b[^"]*\bhidden\b[^"]*\bh-\[60rem\][^"]*"',
    re.S,
)
_NAME_ROLE = re.compile(
    r'<div[^>]*class="[^"]*\bsticky\b[^"]*"[^>]*>\s*'
    r"<h4[^>]*>([^<]+)</h4>\s*<h4[^>]*>([^<]+)</h4>",
    re.S,
)
_IMG = re.compile(r'<img[^>]*\bsrc="([^"]+)"', re.S)
_PARA = re.compile(r"<p[^>]*>(.*?)</p>", re.S)
_DIMENSIONS = re.compile(r"-(\d{2,5})x(\d{2,5})(?=[./?]|$)")

# «MADRID, 1959», «SAN PEDRO DE NÓS, A CORUÑA, 1955»… van pegados al inicio de
# la biografía. Se recortan antes de publicar el texto profesional.
_BIRTH_PREFIX = re.compile(
    r"^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ0-9\s(),.\-]{0,80},\s*"
    r"(?:1[89]\d{2}|20\d{2})\s*(?=[A-ZÁÉÍÓÚÑÜ])"
)

_SINCE_FULL = re.compile(
    r"desde el (\d{1,2}) de ([a-záéíóúñ]+) de (\d{4})", re.I
)
_SINCE_MONTH = re.compile(r"desde ([a-záéíóúñ]+) de (\d{4})", re.I)
_SINCE_YEAR = re.compile(r"desde (?:el )?(\d{4})", re.I)
_ROLE_IN_SENTENCE = re.compile(
    r"\b(?:presidente|vicepresident[ae]|consejer[oa])\b", re.I
)

_PARTICLES = {
    "de",
    "del",
    "la",
    "las",
    "los",
    "y",
    "e",
    "da",
    "do",
    "dos",
    "das",
    "van",
    "von",
}


@dataclass(frozen=True)
class SponsorCard:
    name: str
    group: str
    url: str | None
    logo_url: str
    logo_width: int | None
    logo_height: int | None


@dataclass(frozen=True)
class BoardCard:
    name: str
    role: str
    photo_url: str | None
    photo_width: int | None
    photo_height: int | None
    bio: str | None
    since: str | None


def _norm(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value.lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def _group(value: str) -> str:
    key = _norm(value)
    if key == "principal":
        return "principal"
    if key == "premium":
        return "premium"
    if key in {"official", "oficial"}:
        return "official"
    return "other"


def _canonical_media_url(value: str) -> str:
    """Quita el recorte y el formato del CDN; conserva el fichero original."""
    parts = urlsplit(html_lib.unescape(value).strip())
    return urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))


def clean_outbound_url(value: str) -> str | None:
    """Normaliza el enlace del patrocinador y elimina parámetros de campaña."""
    value = html_lib.unescape(value).strip()
    if not value:
        return None
    parts = urlsplit(value)
    if parts.scheme not in {"http", "https"} or not parts.netloc:
        return None
    query = [
        (key, item)
        for key, item in parse_qsl(parts.query, keep_blank_values=True)
        if key.lower() not in _TRACKING_KEYS
        and not key.lower().startswith(_TRACKING_PREFIXES)
    ]
    return urlunsplit(
        (parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment)
    )


def _dimensions(url: str) -> tuple[int | None, int | None]:
    match = _DIMENSIONS.search(urlsplit(url).path)
    if not match:
        return None, None
    return int(match.group(1)), int(match.group(2))


def _title_name(value: str) -> str:
    words = normalize_space(value).split(" ")
    result: list[str] = []
    for index, word in enumerate(words):
        lower = word.lower()
        if index > 0 and lower in _PARTICLES:
            result.append(lower)
        else:
            result.append(word[:1].upper() + word[1:].lower())
    return " ".join(result)


def _title_role(value: str) -> str:
    return normalize_space(value).capitalize()


def _strip_birth_prefix(text: str) -> str:
    cleaned = _BIRTH_PREFIX.sub("", text, count=1).strip()
    return cleaned or text


def parse_since(text: str | None) -> str | None:
    """Fecha de nombramiento publicada en la biografía, si existe.

    Solo se mira la frase que habla del cargo en el club. Así no se confunde
    con etapas anteriores («desde 1995 fue técnico del Fabril»).
    """
    if not text:
        return None
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        if not _ROLE_IN_SENTENCE.search(sentence):
            continue
        if "desde" not in sentence.lower():
            continue
        match = _SINCE_FULL.search(sentence)
        if match:
            month = _MONTHS.get(_norm(match.group(2)))
            if month:
                return f"{int(match.group(3)):04d}-{month:02d}-{int(match.group(1)):02d}"
        match = _SINCE_MONTH.search(sentence)
        if match:
            month = _MONTHS.get(_norm(match.group(1)))
            if month:
                return f"{int(match.group(2)):04d}-{month:02d}"
        match = _SINCE_YEAR.search(sentence)
        if match:
            return match.group(1)
    return None


def parse_sponsors(document: str) -> list[SponsorCard]:
    cards: list[SponsorCard] = []
    seen: set[str] = set()
    for section in _SPONSOR_SECTION.finditer(document):
        group = _group(section.group(1))
        for match in _SPONSOR_CARD.finditer(section.group(2)):
            name = normalize_space(match.group(3))
            key = _norm(name)
            if not name or key in seen:
                continue
            seen.add(key)
            logo = _canonical_media_url(match.group(2))
            width, height = _dimensions(logo)
            cards.append(
                SponsorCard(
                    name=name,
                    group=group,
                    url=clean_outbound_url(match.group(1)),
                    logo_url=logo,
                    logo_width=width,
                    logo_height=height,
                )
            )
    return cards


def _first_paragraph(block: str) -> str | None:
    for match in _PARA.finditer(block):
        text = strip_tags(match.group(1))
        if text:
            return _strip_birth_prefix(text)
    return None


def parse_board(document: str) -> list[BoardCard]:
    blocks = list(_BOARD_BLOCK.finditer(document))
    cards: list[BoardCard] = []
    for index, block in enumerate(blocks):
        end = blocks[index + 1].start() if index + 1 < len(blocks) else len(document)
        fragment = document[block.start() : end]
        name_role = _NAME_ROLE.search(fragment)
        if not name_role:
            continue
        name = _title_name(name_role.group(1))
        role = _title_role(name_role.group(2))
        if not name or not role:
            continue
        image = _IMG.search(fragment)
        photo = _canonical_media_url(image.group(1)) if image else None
        width, height = _dimensions(photo) if photo else (None, None)
        bio = _first_paragraph(fragment)
        cards.append(
            BoardCard(
                name=name,
                role=role,
                photo_url=photo,
                photo_width=width,
                photo_height=height,
                bio=bio,
                since=parse_since(bio),
            )
        )
    return cards


def _load_yaml(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    return raw if isinstance(raw, dict) else {}


def load_overrides(path: Path) -> dict[str, list[dict[str, Any]]]:
    """Datos aportados a mano que la web no publica (por ejemplo, un año)."""
    raw = _load_yaml(path)
    result: dict[str, list[dict[str, Any]]] = {"sponsors": [], "board": []}
    for key in result:
        items = raw.get(key) or []
        if not isinstance(items, list):
            raise ValueError(f"{path}: {key} debe ser una lista")
        for item in items:
            if not isinstance(item, dict) or not item.get("name"):
                raise ValueError(f"{path}: cada entrada de {key} necesita name")
            result[key].append(item)
    return result


def _sponsor_role(card: SponsorCard) -> str:
    if card.group == "principal":
        return "technical" if _norm(card.name) == "nike" else "principal"
    if card.group in {"premium", "official"}:
        return "official"
    return "other"


def _logo_media(card: SponsorCard, *, source_url: str, verified_at: str) -> dict[str, Any]:
    return {
        "url": card.logo_url,
        "kind": "logo",
        "width": card.logo_width,
        "height": card.logo_height,
        "license": EDITORIAL_LICENSE,
        "credit": LOGO_CREDIT,
        "source_url": source_url,
        "origin": "club_official",
        "verified_at": verified_at,
        "status": "verified",
    }


def _photo_media(
    card: BoardCard, *, source_url: str, verified_at: str
) -> dict[str, Any] | None:
    if not card.photo_url:
        return None
    return {
        "url": card.photo_url,
        "kind": "photo",
        "width": card.photo_width,
        "height": card.photo_height,
        "license": EDITORIAL_LICENSE,
        "credit": PHOTO_CREDIT,
        "source_url": source_url,
        "origin": "club_official",
        "verified_at": verified_at,
        "status": "verified",
    }


def _existing_by_name(items: Any) -> dict[str, dict[str, Any]]:
    if not isinstance(items, list):
        return {}
    return {
        _norm(str(item["name"])): item
        for item in items
        if isinstance(item, dict) and item.get("name")
    }


def _overrides_by_name(items: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {_norm(str(item["name"])): item for item in items}


def _board_role(card: BoardCard, previous: dict[str, Any]) -> str:
    # La web agrupa a tres consejeros bajo «Consejo de administración». Si el
    # YAML ya tiene un cargo más preciso («Consejero»/«Consejera»), se conserva.
    if card.role.lower() == "consejo de administración":
        previous_role = str(previous.get("role") or "").strip()
        if previous_role:
            return previous_role
    return card.role


def _board_member(
    card: BoardCard,
    *,
    previous: dict[str, Any],
    override: dict[str, Any],
    source_url: str,
    verified_at: str,
) -> dict[str, Any]:
    return {
        "name": card.name,
        "role": override.get("role") or _board_role(card, previous),
        "photo": _photo_media(card, source_url=source_url, verified_at=verified_at)
        or previous.get("photo"),
        "responsibilities": override.get("responsibilities")
        if override.get("responsibilities") is not None
        else previous.get("responsibilities") or [],
        "since": override.get("since", card.since or previous.get("since")),
        "bio": card.bio or previous.get("bio"),
        "note": override.get("note", previous.get("note")),
        "source_url": source_url,
        "verified_at": verified_at,
        "status": "verified",
    }


def build_proposal(
    sponsors: list[SponsorCard],
    board: list[BoardCard],
    *,
    current_club: dict[str, Any],
    overrides: dict[str, list[dict[str, Any]]],
    sponsors_url: str = SPONSORS_URL,
    board_url: str = BOARD_URL,
    now: str,
) -> dict[str, Any]:
    """Construye la propuesta sin tocar el YAML ni el JSON publicados."""
    verified_at = now[:10]
    current_sponsors = current_club.get("sponsors") or {}
    current_board = current_club.get("board") or {}
    existing_sponsors = _existing_by_name(current_sponsors.get("details"))
    existing_members = _existing_by_name(current_board.get("members"))
    existing_president = current_board.get("president_profile") or {}
    sponsor_overrides = _overrides_by_name(overrides.get("sponsors", []))
    board_overrides = _overrides_by_name(overrides.get("board", []))

    details: list[dict[str, Any]] = []
    for card in sponsors:
        key = _norm(card.name)
        previous = existing_sponsors.get(key, {})
        override = sponsor_overrides.get(key, {})
        details.append(
            {
                "name": card.name,
                "role": _sponsor_role(card),
                "category": override.get("category", previous.get("category")),
                "since_year": override.get(
                    "since_year", previous.get("since_year")
                ),
                "until_year": override.get(
                    "until_year", previous.get("until_year")
                ),
                "url": card.url or previous.get("url"),
                "note": override.get("note", previous.get("note")),
                "logo": _logo_media(
                    card, source_url=sponsors_url, verified_at=verified_at
                ),
                "source_url": sponsors_url,
                "verified_at": verified_at,
                "status": "verified",
            }
        )

    president = next(
        (card for card in board if card.role.lower() == "presidente"), None
    )
    president_profile: dict[str, Any] | None = None
    if president is not None:
        president_profile = _board_member(
            president,
            previous=existing_president,
            override=board_overrides.get(_norm(president.name), {}),
            source_url=board_url,
            verified_at=verified_at,
        )

    members: list[dict[str, Any]] = []
    for card in board:
        if president is not None and card is president:
            continue
        key = _norm(card.name)
        members.append(
            _board_member(
                card,
                previous=existing_members.get(key, {}),
                override=board_overrides.get(key, {}),
                source_url=board_url,
                verified_at=verified_at,
            )
        )

    proposal: dict[str, Any] = {
        "generated_at": now,
        "sources": {"sponsors": sponsors_url, "board": board_url},
        "sponsors": {"details": details},
        "board": {"members": members},
    }
    if president_profile is not None:
        proposal["board"]["president_profile"] = president_profile
    return proposal


def write_proposal(path: Path, proposal: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "# Propuesta generada por `python -m depor_hub.cli club official`.\n"
        "# Revisar y aplicar a mano en data/manual/club.yml. Nunca se publica sola.\n"
        "# Las claves `generated_at` y `sources` son solo para la revisión.\n"
    )
    body = yaml.safe_dump(proposal, allow_unicode=True, sort_keys=False)
    path.write_text(header + body, encoding="utf-8")


def run(
    http: PoliteClient,
    *,
    club_path: Path,
    overrides_path: Path,
    proposal_path: Path,
    sponsors_url: str = SPONSORS_URL,
    board_url: str = BOARD_URL,
    now: str,
) -> dict[str, Any]:
    sponsors_doc = http.get(sponsors_url).text
    board_doc = http.get(board_url).text
    sponsors = parse_sponsors(sponsors_doc)
    board = parse_board(board_doc)
    if not sponsors:
        raise SourceError(f"sin patrocinadores reconocibles en {sponsors_url}")
    if not board:
        raise SourceError(f"sin consejo reconocible en {board_url}")
    proposal = build_proposal(
        sponsors,
        board,
        current_club=_load_yaml(club_path),
        overrides=load_overrides(overrides_path),
        sponsors_url=sponsors_url,
        board_url=board_url,
        now=now,
    )
    write_proposal(proposal_path, proposal)
    return {
        "sponsors": len(sponsors),
        "board": len(board),
        "proposal": str(proposal_path),
    }
