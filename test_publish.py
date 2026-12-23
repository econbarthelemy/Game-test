import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"


def local_references(path):
    text = path.read_text()
    for ref in re.findall(r'(?:src|href)="([^"]+)"', text):
        if not ref.startswith(("http:", "https:", "#", "data:")):
            yield ref


def main():
    assert (DOCS / "app.js").read_bytes() == (DOCS / "v62/app.js").read_bytes()
    assert (DOCS / "style.css").read_bytes() == (DOCS / "v62/style.css").read_bytes()
    assert 'const VERSION = "v62";' in (DOCS / "app.js").read_text()
    assert json.loads((DOCS / "version.json").read_text()) == {"v": "v62"}
    assert json.loads((DOCS / "v62/version.json").read_text()) == {"v": "v62"}

    pages = [DOCS / "index.html", *sorted(DOCS.glob("v*/index.html")),
             *sorted(DOCS.glob("v*/debug.html"))]
    for page in pages:
        for ref in local_references(page):
            target = (page.parent / ref.split("?")[0]).resolve()
            assert target.exists(), f"{page.relative_to(ROOT)}: ressource absente {ref}"

    manifests = [DOCS / "manifest.webmanifest", *sorted(DOCS.glob("v*/manifest.webmanifest"))]
    for manifest in manifests:
        data = json.loads(manifest.read_text())
        for icon in data["icons"]:
            target = (manifest.parent / icon["src"]).resolve()
            assert target.exists(), f"{manifest.relative_to(ROOT)}: icône absente {icon['src']}"

    workers = [DOCS / "sw.js", *sorted(DOCS.glob("v*/sw.js"))]
    for worker in workers:
        text = worker.read_text()
        for ref in re.findall(r'"(\./[^"]+|\.\./[^"]+)"', text):
            target = (worker.parent / ref.split("?")[0]).resolve()
            assert target.exists(), f"{worker.relative_to(ROOT)}: ressource absente {ref}"

    for page in (DOCS / "index.html", DOCS / "v62/index.html", DOCS / "v61/index.html"):
        text = page.read_text()
        assert "localStorage.clear" not in text
        assert "sessionStorage.clear" not in text

    print(f"OK: publication — {len(pages)} pages, {len(manifests)} manifestes, {len(workers)} service workers")


if __name__ == "__main__":
    main()
