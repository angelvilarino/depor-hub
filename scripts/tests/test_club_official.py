import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from depor_hub import models as m

ROOT = Path(__file__).resolve().parents[2]
PUBLIC_CLUB = ROOT / "data" / "public" / "v1" / "club.json"


def _media(**overrides) -> m.MediaRef:
    data = {
        "url": "https://example.org/media.jpg",
        "kind": "photo",
        "origin": "club_official",
        "credit": "Crédito de ejemplo",
    }
    data.update(overrides)
    return m.MediaRef(**data)


def test_board_member_defaults_keep_legacy_payload_valid():
    member = m.BoardMember(name="Consejero de ejemplo")

    assert member.role is None
    assert member.photo is None
    assert member.responsibilities == []
    assert member.since is None
    assert member.bio is None
    assert member.note is None
    assert member.source_url is None
    assert member.verified_at is None
    assert member.status == "pending_verification"


def test_board_photo_requires_club_media_and_fills_credit_and_license():
    member = m.BoardMember(
        name="Consejera de ejemplo",
        photo=_media(
            url="https://example.org/foto.jpg", kind="photo", credit=None
        ),
    )

    assert member.photo is not None
    assert member.photo.credit == "© RC Deportivo de La Coruña"
    assert (
        member.photo.license
        == "Uso editorial del club (sin licencia de reutilización)"
    )

    with pytest.raises(ValidationError, match="photo.origin"):
        m.BoardMember(
            name="Consejero",
            photo=_media(origin="press"),
        )
    with pytest.raises(ValidationError, match="photo.url"):
        m.BoardMember(
            name="Consejero",
            photo=_media(url="http://example.org/foto.jpg"),
        )
    assert (
        m.BoardMember(
            name="Consejero",
            photo=_media(credit="  "),
        ).photo.credit
        == "© RC Deportivo de La Coruña"
    )


def test_sponsor_logo_requires_club_media_and_credit():
    sponsor = m.Sponsor(
        name="Patrocinador de ejemplo",
        logo=_media(
            url="https://example.org/logo.svg",
            kind="logo",
            credit="Logotipo oficial publicado por el RC Deportivo",
        ),
    )
    assert sponsor.logo is not None
    assert sponsor.logo.kind == "logo"

    with pytest.raises(ValidationError, match="logo.origin"):
        m.Sponsor(
            name="Patrocinador",
            logo=_media(url="https://example.org/logo.svg", kind="logo", origin="other"),
        )
    with pytest.raises(ValidationError, match="logo.url"):
        m.Sponsor(
            name="Patrocinador",
            logo=_media(url="http://example.org/logo.svg", kind="logo"),
        )
    with pytest.raises(ValidationError, match="logo.credit"):
        m.Sponsor(
            name="Patrocinador",
            logo=_media(
                url="https://example.org/logo.svg", kind="logo", credit=""
            ),
        )


def test_verified_member_and_sponsor_need_a_verified_date():
    with pytest.raises(ValidationError, match="verified_at"):
        m.BoardMember(name="Consejero", status="verified")
    with pytest.raises(ValidationError, match="verified_at"):
        m.Sponsor(name="Patrocinador", status="verified")

    assert (
        m.BoardMember(
            name="Consejero", status="verified", verified_at="2026-11-21"
        ).status
        == "verified"
    )
    assert (
        m.Sponsor(
            name="Patrocinador", status="verified", verified_at="2026-11-21"
        ).status
        == "verified"
    )


def test_board_since_accepts_partial_dates_and_rejects_unknown_shapes():
    assert m.BoardMember(name="X", since="2024").since == "2024"
    assert m.BoardMember(name="X", since="2024-10").since == "2024-10"
    assert m.BoardMember(name="X", since="2024-10-11").since == "2024-10-11"

    with pytest.raises(ValidationError, match="fecha parcial"):
        m.BoardMember(name="X", since="octubre de 2024")


def test_old_club_json_still_validates_with_new_optional_fields():
    # Simula el club.json anterior a H1: la junta solo tenía name/role y los
    # patrocinadores no tenían logo. Los campos nuevos deben tener defaults.
    payload = json.loads(PUBLIC_CLUB.read_text(encoding="utf-8"))
    payload["board"].pop("presidentProfile", None)
    for member in payload["board"]["members"]:
        for key in (
            "photo",
            "responsibilities",
            "since",
            "bio",
            "note",
            "sourceUrl",
            "verifiedAt",
            "status",
        ):
            member.pop(key, None)
    for detail in payload["sponsors"]["details"]:
        detail.pop("logo", None)

    club = m.Club.model_validate(payload)

    assert club.board is not None
    assert club.board.president_profile is None
    assert all(member.photo is None for member in club.board.members)
    assert all(member.status == "pending_verification" for member in club.board.members)
    assert club.sponsors is not None
    assert all(detail.logo is None for detail in club.sponsors.details)
