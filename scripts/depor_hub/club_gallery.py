"""Propuesta de galería del estadio desde Wikimedia Commons (ADR 0039).

Solo escribe `data/manual/club_gallery.proposed.yml`: nunca toca `club.yml`, los
JSON publicados ni la app. La curación (recorte, categoría, pies de foto y
comprobación visual de personas identificables) es siempre manual.
"""

from __future__ import annotations

import re
import unicodedata
from pathlib import Path
from typing import Any

import yaml

from .enrich.commons import CommonsClient, CommonsImage
from .enrich.http import PoliteClient

FREE_LICENSE = re.compile(r"^(CC0|CC BY|Public domain)", re.IGNORECASE)
MIN_WIDTH = 1200
MIN_HEIGHT = 700

DEFAULT_QUERIES: tuple[str, ...] = (
    "Estadio de Riazor",
    "Riazor A Coruña",
    "Abanca-Riazor",
)


def _slug(value: str) -> str:
    text = re.sub(r"^File:", "", value.strip(), flags=re.IGNORECASE)
    text = re.sub(r"\.[A-Za-z0-9]+$", "", text)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-z0-9]+", "-", text.casefold()).strip("-")
    return text or "foto"


def free_license(image: CommonsImage) -> bool:
    return bool(image.license and FREE_LICENSE.match(image.license.strip()))


def usable(image: CommonsImage) -> bool:
    """Descarta fotos pequeñas, sin URL o sin licencia libre verificable."""
    if not image.url.startswith("https://"):
        return False
    if (image.width or 0) < MIN_WIDTH or (image.height or 0) < MIN_HEIGHT:
        return False
    return free_license(image)


def _credit(image: CommonsImage) -> str:
    author = (image.author or "").strip()
    license_name = (image.license or "").strip()
    if author:
        return f"Foto de {author} / Wikimedia Commons ({license_name})"
    return f"Wikimedia Commons ({license_name})"


def candidate(image: CommonsImage, used_ids: set[str]) -> dict[str, Any]:
    slug = _slug(image.file)
    candidate_id = slug
    suffix = 2
    while candidate_id in used_ids:
        candidate_id = f"{slug}-{suffix}"
        suffix += 1
    used_ids.add(candidate_id)
    return {
        "id": candidate_id,
        "url": image.url.split("?")[0],
        "kind": "photo",
        "width": image.width,
        "height": image.height,
        "license": image.license,
        "license_url": image.license_url,
        "author": image.author,
        "credit": _credit(image),
        "source_url": image.description_url,
        "origin": "commons",
        "verified_at": None,
        "status": "pending_verification",
        "caption": None,
        "category": "other",
        "featured": False,
    }


def existing_gallery_ids(club_path: Path) -> tuple[set[str], set[str]]:
    """Devuelve los ids y las URLs ya curados en `stadium.gallery`."""
    if not club_path.is_file():
        return set(), set()
    raw = yaml.safe_load(club_path.read_text(encoding="utf-8")) or {}
    stadium = raw.get("stadium") if isinstance(raw, dict) else None
    gallery = stadium.get("gallery") if isinstance(stadium, dict) else None
    if not isinstance(gallery, list):
        return set(), set()
    ids = {str(item.get("id")) for item in gallery if isinstance(item, dict) and item.get("id")}
    urls = {
        str(item.get("url")).split("?")[0]
        for item in gallery
        if isinstance(item, dict) and item.get("url")
    }
    return ids, urls


def build_proposal(
    client: CommonsClient,
    *,
    club_path: Path,
    queries: tuple[str, ...] = DEFAULT_QUERIES,
    limit: int = 20,
) -> dict[str, Any]:
    used_ids, used_urls = existing_gallery_ids(club_path)
    items: list[dict[str, Any]] = []
    seen_urls: set[str] = set()
    for query in queries:
        for image in client.search(query, limit=limit):
            url = image.url.split("?")[0]
            if url in used_urls or url in seen_urls:
                continue
            if not usable(image):
                continue
            seen_urls.add(url)
            items.append(candidate(image, used_ids))
    return {
        "stadium": {
            "gallery": items,
        }
    }


def write_proposal(path: Path, proposal: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "# Propuesta generada por `python -m depor_hub.cli club gallery --propose`.\n"
        "# Revisar cada foto y copiar a mano a data/manual/club.yml. Nunca se publica sola.\n"
        "# Antes de aplicar: mirar la imagen, descartar personas identificables, poner\n"
        "# `caption`, `category` y `verified_at`, y pasar `status` a `verified`.\n"
    )
    body = yaml.safe_dump(proposal, allow_unicode=True, sort_keys=False)
    path.write_text(header + body, encoding="utf-8")


def run(
    http: PoliteClient,
    *,
    club_path: Path,
    proposal_path: Path,
    queries: tuple[str, ...] = DEFAULT_QUERIES,
    limit: int = 20,
) -> dict[str, Any]:
    client = CommonsClient(http)
    proposal = build_proposal(client, club_path=club_path, queries=queries, limit=limit)
    write_proposal(proposal_path, proposal)
    return {
        "proposal": str(proposal_path),
        "candidates": len(proposal["stadium"]["gallery"]),
    }


__all__ = [
    "DEFAULT_QUERIES",
    "build_proposal",
    "existing_gallery_ids",
    "free_license",
    "run",
    "usable",
    "write_proposal",
]
