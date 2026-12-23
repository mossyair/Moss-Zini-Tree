#!/usr/bin/env python3
"""Validate the public archive before it is published.

Cloudflare Pages runs this as the build command. If it exits with an error, the
deploy stops and the live site stays as it was.

Checks:
  * every data file parses and every reference (parents, partners, sources,
    places, images, stories) points at something that exists
  * partners are reciprocal and there are no ancestry loops
  * every person is deceased, or was born more than 100 years ago, or has a
    `deceasedNote` explaining why they are treated as deceased, or is marked
    `"living": true` and then carries no dates, facts, notes, story or aliases
  * no name from the private blocklist appears anywhere in the published files
    (blocklist = the PRIVACY_BLOCKLIST environment variable, comma separated,
    plus the optional untracked file private/blocklist.txt, one name per line)
  * external links are https, and media files stay under Cloudflare's 25 MiB limit
Standard library only.
"""
import datetime, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
DATA = SITE / 'data'
errors, warnings = [], []
err = errors.append
warn = warnings.append


def load(name):
    def unique(pairs):
        out = {}
        for k, v in pairs:
            if k in out:
                err(f'{name}.json: duplicate key {k}')
            out[k] = v
        return out
    try:
        return json.loads((DATA / f'{name}.json').read_text(encoding='utf-8'), object_pairs_hook=unique)
    except Exception as e:  # noqa: BLE001
        err(f'{name}.json does not parse: {e}')
        return {}


P, S, L, E, ST, R, U, SITE_CFG = (load(n) for n in ['people', 'sources', 'places', 'events', 'stories', 'leads', 'updates', 'site'])
media = {p.stem for p in (SITE / 'media').glob('*.jpg')}
families = set(SITE_CFG.get('families', {}))
this_year = datetime.date.today().year


def https(url, where):
    if url and not re.fullmatch(r'https://[^\s"\'<>]+', url):
        err(f'{where}: link must start with https:// ({url})')


# ---- people ----
for k, p in P.items():
    w = f'person {k} ({p.get("name", "?")})'
    if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_-]*', k):
        err(f'{w}: id must be letters, digits, - or _')
    if not p.get('name', '').strip():
        err(f'{w}: missing name')
    if p.get('family') not in families:
        err(f'{w}: family must be one of {sorted(families)}')
    for field in ('parents', 'partners', 'related'):
        for j in p.get(field, []):
            if j and j not in P:
                err(f'{w}: {field} refers to unknown person {j}')
    for j in p.get('partners', []):
        if j in P and k not in P[j].get('partners', []):
            err(f'{w}: partner {j} does not list {k} back')
    for s in p.get('sources', []):
        if s not in S:
            err(f'{w}: unknown source {s}')
    if not p.get('sources'):
        warn(f'{w}: no sources')
    if p.get('living'):
        # living relatives: name and family links only
        for f in ('dates', 'facts', 'notes', 'story', 'aka', 'deceasedNote'):
            if p.get(f):
                err(f'{w}: marked living, so {f} must stay empty (names and family links only)')
        continue
    # privacy rule: deceased, or born 100+ years ago, or an explicit note
    text = ' '.join([p.get('dates', '')] + [f'{a} {b}' for a, b in p.get('facts', [])])
    died = re.search(r'–\s*(c\.\s*)?\d{4}|\bd\. ', p.get('dates', '')) or any(a in ('Death', 'Burial') for a, _ in p.get('facts', []))
    years = [int(y) for y in re.findall(r'\b(1[5-9]\d\d|20\d\d)\b', text)]
    old = years and min(years) <= this_year - 100
    if not (died or old or p.get('deceasedNote', '').strip()):
        err(f'{w}: not shown as deceased. Add a death date, a birth year over 100 years ago, or a deceasedNote. Never publish living people.')

# ancestry loops
state = {}
def visit(k, path):
    if state.get(k) == 2 or not k or k not in P:
        return
    if state.get(k) == 1:
        err('ancestry loop: ' + ' → '.join(path + [k]))
        return
    state[k] = 1
    for j in P[k].get('parents', []):
        visit(j, path + [k])
    state[k] = 2
for k in P:
    visit(k, [])

# ---- sources ----
for k, s in S.items():
    w = f'source {k}'
    for f in ('title', 'kind', 'when', 'credit', 'desc'):
        if not str(s.get(f, '')).strip():
            err(f'{w}: missing {f}')
    for im in s.get('images', []):
        if im not in media:
            err(f'{w}: image site/media/{im}.jpg not found')
    https(s.get('url'), w)

# ---- places, events, stories, leads ----
for k, v in L.items():
    if not (isinstance(v, list) and len(v) == 4 and -90 <= v[2] <= 90 and -180 <= v[3] <= 180):
        err(f'place {k}: expected [name, region, latitude, longitude]')
for e in E:
    w = f'event “{e.get("title")}”'
    if not isinstance(e.get('year'), int):
        err(f'{w}: year must be a number')
    for j in e.get('people', []):
        if j not in P: err(f'{w}: unknown person {j}')
    for j in e.get('places', []):
        if j not in L: err(f'{w}: unknown place {j}')
    if not e.get('sources'):
        err(f'{w}: needs at least one source')
    for j in e.get('sources', []):
        if j not in S: err(f'{w}: unknown source {j}')
if [e.get('year') for e in E] != sorted(e.get('year') for e in E):
    err('events.json must be sorted by year')
for s in ST:
    w = f'story {s.get("id")}'
    for j in s.get('people', []):
        if j not in P: err(f'{w}: unknown person {j}')
    for j in s.get('sources', []):
        if j not in S: err(f'{w}: unknown source {j}')
    for f in ('image', 'image2'):
        if s.get(f) and s[f] not in media: err(f'{w}: image {s[f]} not found')
for r in R:
    https(r.get('url'), f'research note “{r.get("question")}”')
for k, _ in SITE_CFG.get('roots', []):
    if k not in P: err(f'site.json root {k} is not a person')

# ---- no HTML in data ----
for name in ['people', 'sources', 'events', 'stories', 'leads', 'updates']:
    if re.search(r'<\s*[a-zA-Z/!]', (DATA / f'{name}.json').read_text(encoding='utf-8')):
        err(f'{name}.json contains something that looks like HTML. Use plain text.')

# ---- private blocklist ----
terms = [t.strip() for t in os.environ.get('PRIVACY_BLOCKLIST', '').split(',') if t.strip()]
bl = ROOT / 'private' / 'blocklist.txt'
if bl.exists():
    terms += [t.strip() for t in bl.read_text(encoding='utf-8').splitlines() if t.strip() and not t.startswith('#')]
if terms:
    pattern = re.compile(r'(?<!\w)(' + '|'.join(re.escape(t) for t in terms) + r')(?!\w)', re.I)
    for f in SITE.rglob('*'):
        if f.is_file() and f.suffix in ('.json', '.html', '.js', '.css', '.txt', '.md') and f.name != 'world.json':
            for m in pattern.finditer(f.read_text(encoding='utf-8', errors='ignore')):
                err(f'{f.relative_to(ROOT)}: blocked name “{m.group(0)}” appears (privacy blocklist)')
else:
    warn('no privacy blocklist set (PRIVACY_BLOCKLIST or private/blocklist.txt)')

# ---- files ----
for f in SITE.rglob('*'):
    if f.is_file() and f.stat().st_size > 25 * 1024 * 1024:
        err(f'{f.relative_to(ROOT)} is over 25 MiB, too large for Cloudflare Pages')
for pk, v in (SITE_CFG.get('views') or {}).items():
    if pk not in L: err(f'town view {pk}: unknown place')
    if v.get('image') not in media: err(f'town view {pk}: image site/media/{v.get("image")}.jpg not found')
    for f in ('title', 'date', 'credit'):
        if not v.get(f): err(f'town view {pk}: missing {f}')
    https(v.get('url'), f'town view {pk}')
used = {im for s in S.values() for im in s.get('images', [])} | {s.get(x) for s in ST for x in ('image', 'image2')} | {v.get('image') for v in (SITE_CFG.get('views') or {}).values()}
for m in sorted(media - used):
    warn(f'site/media/{m}.jpg is not used by any record or story')

for w in warnings:
    print('warning:', w)
if errors:
    print(f'\n{len(errors)} problem(s) found. Nothing was published.', file=sys.stderr)
    for e in errors:
        print(' -', e, file=sys.stderr)
    sys.exit(1)
print(f'OK: {len(P)} people, {len(S)} sources, {len(E)} events, {len(L)} places, {len(ST)} stories, {len(media)} images.')
