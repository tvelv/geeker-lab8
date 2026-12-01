from html.parser import HTMLParser
from pathlib import Path
import json
import re
from subprocess import run
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
run(["node", "scripts/build_home_css.mjs", "--check"], cwd=ROOT, check=True)

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.catalog_cards = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8-sig"))
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == "article" and "game-card" in (data.get("class") or "").split() and data.get("id"):
            self.catalog_cards.add(data["id"])
        if data.get("id"):
            self.ids.add(data["id"])
        for name in ("href", "src", "poster"):
            if data.get(name):
                self.links.append(data[name])

pages = {p: Page(p) for p in ROOT.glob("*.html")}
errors = []
checked = 0
for source, page in pages.items():
    for ref in page.links:
        u = urlsplit(ref)
        if u.scheme or u.netloc:
            continue
        if u.path.startswith("/"):
            errors.append(f"{source.name}: {ref} bypasses the project path")
            continue
        path = (source.parent / unquote(u.path)).resolve() if u.path else source
        checked += 1
        if not path.is_relative_to(ROOT) or not path.is_file():
            errors.append(f"{source.name}: missing file {ref}")
        elif path in pages and u.fragment and unquote(u.fragment) not in pages[path].ids:
            errors.append(f"{source.name}: missing anchor {ref}")
if errors:
    raise SystemExit("\n".join(errors))
print(f"OK: {len(pages)} HTML pages and {checked} local links or asset references")

catalog_file = ROOT / "assets/data/data.json"
games = json.loads(catalog_file.read_text(encoding="utf-8"))["games"]
catalog_ids = {anchor.removeprefix("catalog-") for anchor in pages[ROOT / "catalog.html"].catalog_cards}
game_ids = set()

for game in games:
    game_id = game["id"]
    if game_id in game_ids or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", game_id):
        raise SystemExit(f"Invalid or duplicate game id: {game_id}")
    game_ids.add(game_id)
    if game["genre"] not in {"strategy", "party", "cooperative"}:
        raise SystemExit(f"Unknown game genre: {game_id}")
    if not (1 <= game["playersMin"] <= game["playersMax"] <= 12 and
            1 <= game["ageMin"] <= 120 and
            10 <= game["minutesMin"] <= game["minutesMax"] <= 300):
        raise SystemExit(f"Invalid game ranges: {game_id}")
    if not (ROOT / game["cover"]).resolve().is_relative_to(ROOT / "assets") or not (ROOT / game["cover"]).is_file():
        raise SystemExit(f"Missing or invalid cover: {game_id}")

if not game_ids or game_ids != catalog_ids:
    raise SystemExit("Catalogue article IDs and the game data must match")
print(f"OK: {len(game_ids)} catalogue games linked to data.json")
