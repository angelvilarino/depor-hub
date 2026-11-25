from __future__ import annotations

from pathlib import Path

import yaml

from depor_hub.club_gallery import build_proposal, existing_gallery_ids, write_proposal


def _page(title: str, *, url: str, width: int, height: int, license: str) -> dict:
    return {
        "title": title,
        "imageinfo": [
            {
                "thumburl": url,
                "thumbwidth": width,
                "thumbheight": height,
                "descriptionurl": f"https://commons.wikimedia.org/wiki/{title.replace(' ', '_')}",
                "extmetadata": {
                    "LicenseShortName": {"value": license},
                    "LicenseUrl": {"value": "https://creativecommons.org/licenses/by-sa/4.0"},
                    "Artist": {"value": "<a href='/wiki/User:Foto'>Ana Foto</a>"},
                    "Credit": {"value": "Own work"},
                },
            }
        ],
    }


class FakeHttp:
    def __init__(self, pages: list[dict]) -> None:
        self.pages = pages
        self.calls: list[str] = []

    def get_json(self, url: str) -> dict:
        self.calls.append(url)
        return {"query": {"pages": self.pages}}


def _club(tmp_path: Path, gallery: list[dict]) -> Path:
    path = tmp_path / "club.yml"
    path.write_text(
        yaml.safe_dump({"stadium": {"gallery": gallery}}), encoding="utf-8"
    )
    return path


def test_proposal_keeps_only_free_large_new_images(tmp_path: Path) -> None:
    used = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Usada.jpg/1280px-Usada.jpg"
    pages = [
        _page(
            "File:Riazor libre.jpg",
            url="https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Riazor.jpg/1280px-Riazor.jpg",
            width=1280,
            height=960,
            license="CC BY-SA 4.0",
        ),
        _page(
            "File:Riazor cerrada.jpg",
            url="https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Cerrada.jpg/1280px-Cerrada.jpg",
            width=1280,
            height=960,
            license="All rights reserved",
        ),
        _page(
            "File:Riazor pequena.jpg",
            url="https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Pequena.jpg/800px-Pequena.jpg",
            width=800,
            height=600,
            license="CC0",
        ),
        _page(
            "File:Usada.jpg",
            url=used,
            width=1280,
            height=960,
            license="CC BY 2.0",
        ),
    ]
    from depor_hub.enrich.commons import CommonsClient

    proposal = build_proposal(
        CommonsClient(FakeHttp(pages)),
        club_path=_club(tmp_path, [{"id": "usada", "url": used}]),
        queries=("Riazor",),
    )

    gallery = proposal["stadium"]["gallery"]
    assert [item["id"] for item in gallery] == ["riazor-libre"]
    item = gallery[0]
    assert item["origin"] == "commons"
    assert item["status"] == "pending_verification"
    assert item["license"] == "CC BY-SA 4.0"
    assert item["credit"] == "Foto de Ana Foto / Wikimedia Commons (CC BY-SA 4.0)"


def test_write_proposal_is_review_only(tmp_path: Path) -> None:
    target = tmp_path / "club_gallery.proposed.yml"
    write_proposal(target, {"stadium": {"gallery": []}})
    text = target.read_text(encoding="utf-8")
    assert "Nunca se publica sola" in text
    assert yaml.safe_load(text) == {"stadium": {"gallery": []}}


def test_existing_gallery_ids_tolerates_missing_file(tmp_path: Path) -> None:
    assert existing_gallery_ids(tmp_path / "no-existe.yml") == (set(), set())
