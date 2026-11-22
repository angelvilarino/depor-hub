from pathlib import Path

import pytest
import yaml

from depor_hub.enrich.club_official import (
    BoardCard,
    SponsorCard,
    build_proposal,
    clean_outbound_url,
    load_overrides,
    parse_board,
    parse_since,
    parse_sponsors,
    run,
    write_proposal,
)
from depor_hub.enrich.http import SourceError

NOW = "2026-11-22T10:00:00Z"


def _sponsor_section(group: str, cards: list[tuple[str, str, str, str]]) -> str:
    body = "".join(
        '<div class="group flex max-w-fit flex-1 flex-col items-center gap-[1.2rem]">'
        '<div class="w-[25rem] lg:w-[30rem] h-[15rem] lg:h-[18rem] border-b">'
        f'<a href="{url}" target="_blank" rel="noopener noreferrer">'
        '<picture class="size-full">'
        f'<img alt="{alt}" class="object-contain size-full" '
        f'src="{logo}?w=800&amp;auto=format"/></picture></a></div>'
        f'<span class="text-center lg:opacity-0">{name}</span></div>'
        for name, url, logo, alt in cards
    )
    return (
        '<section class="w-full">'
        '<h2 class="p-[1.6rem] font-semibold uppercase lg:p-[2rem]">'
        f"{group}</h2>"
        '<div class="flex flex-col items-center lg:flex-row">'
        f"{body}</div></section>"
    )


def _board_block(
    name: str, role: str, photo: str, birth: str, bio: str
) -> str:
    return (
        '<div class="relative hidden h-[60rem] justify-between lg:flex '
        'lg:flex-row lg:items-start lg:gap-[2rem] lg:p-[2rem]">'
        '<div class="sticky top-[calc(var(--header-layout-height)+2rem)] '
        'flex w-[40rem] flex-row gap-[6.4rem]">'
        f'<h4 class="font-semibold uppercase">{name}</h4>'
        f'<h4 class="font-semibold uppercase">{role}</h4></div>'
        '<picture class="h-full">'
        f'<img alt="{name}.jpg" class="size-full object-cover h-full" '
        f'src="{photo}?w=400&amp;auto=format"/></picture>'
        f'<p class="button w-[31rem]">{birth}{bio}</p></div>'
    )


def _sponsor(
    name: str,
    group: str,
    *,
    url: str | None = "https://example.org/marca",
    logo: str = "https://cdn.example/logo-100x40.png",
) -> SponsorCard:
    return SponsorCard(
        name=name,
        group=group,
        url=url,
        logo_url=logo,
        logo_width=100,
        logo_height=40,
    )


def _board(
    name: str,
    role: str,
    *,
    since: str | None = None,
    bio: str | None = "Biografía profesional.",
) -> BoardCard:
    return BoardCard(
        name=name,
        role=role,
        photo_url="https://cdn.example/foto-401x600.jpg",
        photo_width=401,
        photo_height=600,
        bio=bio,
        since=since,
    )


def test_parse_sponsors_reads_groups_logos_and_cleans_tracking():
    document = (
        _sponsor_section(
            "Principal",
            [
                (
                    "ABANCA",
                    "https://www.abanca.com/es/",
                    "https://cdn.example/abanca-159x27.svg",
                    "Sponsors.svg",
                ),
                (
                    "Nike",
                    "https://www.nike.com/es/",
                    "https://cdn.example/nike-1024x581.svg",
                    "nike.svg",
                ),
            ],
        )
        + _sponsor_section(
            "Premium",
            [
                (
                    "Bualá",
                    "https://buala.es/",
                    "https://cdn.example/buala-736x343.png",
                    "buala.png",
                )
            ],
        )
        + _sponsor_section(
            "Official",
            [
                (
                    "Total Renting",
                    "https://totalrenting.es/?utm_source=adwords&amp;gclid=abc&amp;keep=1",
                    "https://cdn.example/renting-527x128.png",
                    "renting.png",
                )
            ],
        )
        # Una sección con enlace e imagen, pero sin la tarjeta del patrocinador.
        + '<section class="w-full"><h2>Noticias</h2>'
        '<a href="https://example.org/news"><picture>'
        '<img src="https://cdn.example/news.jpg"/></picture></a></section>'
    )

    cards = parse_sponsors(document)

    assert [card.name for card in cards] == [
        "ABANCA",
        "Nike",
        "Bualá",
        "Total Renting",
    ]
    assert [card.group for card in cards] == [
        "principal",
        "principal",
        "premium",
        "official",
    ]
    assert cards[0].logo_url == "https://cdn.example/abanca-159x27.svg"
    assert (cards[0].logo_width, cards[0].logo_height) == (159, 27)
    assert cards[3].url == "https://totalrenting.es/?keep=1"


def test_parse_sponsors_ignores_duplicates():
    document = _sponsor_section(
        "Official",
        [
            ("Coren", "https://coren.es/", "https://cdn.example/coren-1.png", "a"),
            ("Coren", "https://coren.es/", "https://cdn.example/coren-2.png", "b"),
        ],
    )

    assert len(parse_sponsors(document)) == 1


def test_clean_outbound_url_removes_only_tracking_parameters():
    assert (
        clean_outbound_url(
            "https://example.org/path?utm_source=x&gclid=y&page=2#frag"
        )
        == "https://example.org/path?page=2#frag"
    )
    assert clean_outbound_url("javascript:alert(1)") is None
    assert clean_outbound_url("") is None


def test_parse_board_strips_birth_data_and_reads_published_since():
    document = (
        _board_block(
            "JUAN CARLOS ESCOTET RODRÍGUEZ",
            "PRESIDENTE",
            "https://cdn.example/escotet-401x600.jpg",
            "MADRID, 1959",
            "Juan Carlos Escotet Rodríguez es presidente del RC Deportivo "
            "desde 2024.",
        )
        + _board_block(
            "CARLOS ALBERTO BALLESTA EDREIRA",
            "CONSEJO DE ADMINISTRACIÓN",
            "https://cdn.example/ballesta-401x600.jpg",
            "SAN PEDRO DE NÓS, A CORUÑA, 1955",
            "Vinculado al Deportivo durante casi 40 años. Desde 1995 hasta 1999 "
            "fue técnico del Fabril. Es consejero del RC Deportivo desde el "
            "17 de julio de 2023.",
        )
        + _board_block(
            "MICHELLE CLEMENTE ESCOTET",
            "VICEPRESIDENTA",
            "https://cdn.example/michelle-401x600.jpg",
            "CARACAS (VENEZUELA), 1994",
            "B.A. en Business Management. Ha sido jugadora del Dépor ABANCA.",
        )
    )

    cards = parse_board(document)

    assert [card.name for card in cards] == [
        "Juan Carlos Escotet Rodríguez",
        "Carlos Alberto Ballesta Edreira",
        "Michelle Clemente Escotet",
    ]
    assert [card.role for card in cards] == [
        "Presidente",
        "Consejo de administración",
        "Vicepresidenta",
    ]
    assert cards[0].since == "2024"
    assert cards[1].since == "2023-07-17"
    assert cards[2].since is None
    assert cards[0].photo_url == "https://cdn.example/escotet-401x600.jpg"
    assert (cards[0].photo_width, cards[0].photo_height) == (401, 600)
    assert cards[0].bio is not None
    assert "MADRID" not in cards[0].bio
    assert "1959" not in cards[0].bio
    assert "SAN PEDRO DE NÓS" not in (cards[1].bio or "")
    assert "1955" not in (cards[1].bio or "")
    assert (cards[1].bio or "").startswith("Vinculado al Deportivo")


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Es consejero del RC Deportivo desde el 11 de octubre de 2024.", "2024-10-11"),
        ("Es consejera del RC Deportivo desde octubre de 2024.", "2024-10"),
        ("Es presidente del RC Deportivo desde 2024.", "2024"),
        ("Se incorporó al club el 21 de junio de 2022.", None),
        ("Desde 1995 hasta 1999 fue técnico del Fabril.", None),
        (None, None),
    ],
)
def test_parse_since_only_uses_the_board_sentence(text, expected):
    assert parse_since(text) == expected


def test_parse_empty_documents_return_empty_lists():
    assert parse_sponsors("") == []
    assert parse_board("") == []


def test_build_proposal_preserves_manual_fields_and_applies_overrides():
    current = {
        "sponsors": {
            "details": [
                {
                    "name": "ABANCA",
                    "category": "banca",
                    "note": "Titular del estadio.",
                },
                {
                    "name": "Nike",
                    "category": "equipación",
                    "since_year": 2026,
                    "note": "Proveedor técnico.",
                },
            ]
        },
        "board": {
            "president": "Juan Carlos Escotet Rodríguez",
            "members": [
                {"name": "Michelle Clemente Escotet", "role": "Vicepresidenta"},
                {"name": "Carlos Alberto Ballesta Edreira", "role": "Consejero"},
            ],
        },
    }
    overrides = {
        "sponsors": [],
        "board": [
            {
                "name": "Michelle Clemente Escotet",
                "since": "2023",
                "note": "Año aportado por la dirección del proyecto.",
            }
        ],
    }
    sponsors = [
        _sponsor("ABANCA", "principal"),
        _sponsor("Estrella Galicia", "principal"),
        _sponsor("Nike", "principal"),
    ]
    board = [
        _board("Juan Carlos Escotet Rodríguez", "Presidente", since="2024"),
        _board("Michelle Clemente Escotet", "Vicepresidenta"),
        _board(
            "Carlos Alberto Ballesta Edreira",
            "Consejo de administración",
            since="2023-07-17",
        ),
    ]

    proposal = build_proposal(
        sponsors,
        board,
        current_club=current,
        overrides=overrides,
        now=NOW,
    )

    details = {item["name"]: item for item in proposal["sponsors"]["details"]}
    assert details["ABANCA"]["role"] == "principal"
    assert details["ABANCA"]["category"] == "banca"
    assert details["ABANCA"]["note"] == "Titular del estadio."
    assert details["Estrella Galicia"]["role"] == "principal"
    assert details["Nike"]["role"] == "technical"
    assert details["Nike"]["since_year"] == 2026
    assert details["Nike"]["note"] == "Proveedor técnico."
    for detail in details.values():
        assert detail["status"] == "verified"
        assert detail["verified_at"] == "2026-11-22"
        assert detail["logo"]["kind"] == "logo"
        assert detail["logo"]["origin"] == "club_official"
        assert detail["logo"]["credit"]

    president = proposal["board"]["president_profile"]
    assert president["name"] == "Juan Carlos Escotet Rodríguez"
    assert president["since"] == "2024"
    assert president["photo"]["kind"] == "photo"

    members = {item["name"]: item for item in proposal["board"]["members"]}
    assert members["Michelle Clemente Escotet"]["role"] == "Vicepresidenta"
    assert members["Michelle Clemente Escotet"]["since"] == "2023"
    assert members["Michelle Clemente Escotet"]["note"].startswith("Año aportado")
    assert members["Carlos Alberto Ballesta Edreira"]["role"] == "Consejero"
    assert members["Carlos Alberto Ballesta Edreira"]["since"] == "2023-07-17"


def test_write_proposal_is_proposal_only(tmp_path: Path):
    club = tmp_path / "club.yml"
    original = "board:\n  president: Alguien\nsponsors:\n  principal: ABANCA\n"
    club.write_text(original, encoding="utf-8")
    proposal_path = tmp_path / "club_official.proposed.yml"

    write_proposal(
        proposal_path,
        {
            "generated_at": NOW,
            "sources": {"sponsors": "https://example.org/sponsors"},
            "sponsors": {"details": []},
            "board": {"members": []},
        },
    )

    assert club.read_text(encoding="utf-8") == original
    assert proposal_path.read_text(encoding="utf-8").startswith("# Propuesta")
    assert yaml.safe_load(proposal_path.read_text(encoding="utf-8"))[
        "generated_at"
    ] == NOW


class _EmptyResponse:
    text = ""


class _EmptyHttp:
    def get(self, url: str) -> _EmptyResponse:
        return _EmptyResponse()


def test_run_fails_closed_without_recognisable_pages(tmp_path: Path):
    proposal_path = tmp_path / "propuesta.yml"

    with pytest.raises(SourceError):
        run(
            _EmptyHttp(),
            club_path=tmp_path / "club.yml",
            overrides_path=tmp_path / "overrides.yml",
            proposal_path=proposal_path,
            now=NOW,
        )

    assert not proposal_path.exists()


def test_load_overrides_rejects_entries_without_name(tmp_path: Path):
    path = tmp_path / "overrides.yml"
    path.write_text("board:\n  - since: '2023'\n", encoding="utf-8")

    with pytest.raises(ValueError, match="name"):
        load_overrides(path)


def test_real_overrides_file_keeps_the_two_user_provided_years():
    root = Path(__file__).resolve().parents[2]
    overrides = load_overrides(root / "data" / "manual" / "club_official.overrides.yml")

    by_name = {item["name"]: item for item in overrides["board"]}
    assert by_name["Michelle Clemente Escotet"]["since"] == "2023"
    assert by_name["Massimo Adalberto Benassi"]["since"] == "2022"
    assert "no publica" in by_name["Michelle Clemente Escotet"]["note"]
    assert "No es la fecha" in by_name["Massimo Adalberto Benassi"]["note"]
