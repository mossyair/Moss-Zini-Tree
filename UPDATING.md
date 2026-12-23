# Adding research to the site

The easiest way is to give Claude the new record (a scan, a link or a transcription) and ask for it to be added. You can also edit the files by hand. Either way, run `python3 tools/check.py` before pushing.

## The privacy rule

Ancestors who have died, or who were born more than 100 years ago, can have full details. If neither date is known, add a `deceasedNote` explaining why, for example "Mother of Clara Sher (born 1889)".

Living relatives are added with `"living": true` and only their name, sex, family, parents, partners and related people. The check refuses a living entry with dates, facts, notes, a story or other names. Never add addresses, contact details, or private letters and photographs of living people.

## Add a record (source)

Add an entry to `site/data/sources.json`. The key is a short id of letters and digits.

```json
"brandstone": {
  "title": "Max Spiro’s gravestone",
  "kind": "Gravestone",
  "when": "1930",
  "evidence": "image",
  "images": ["brandstone-1"],
  "credit": "Brandfort Jewish Cemetery, UCT 8114. Photograph by ...",
  "desc": "What the record says, in a sentence or two, with key words quoted.",
  "label": "Transcription and translation",
  "reading": "The Hebrew text, a translation, and why it fits or conflicts.",
  "url": "https://..."
}
```

- `evidence` is one of `image` (you looked at the original), `index`, `tree` (a contributed online tree), `memoir`, `publication` or `catalogue`.
- For images, put the JPEG in `site/media/` (for example `brandstone-1.jpg`, under 2000 px on the long side) and list its name without `.jpg`. Several images become pages.

## Add or update a person

Edit `site/data/people.json`:

```json
"newid": {
  "name": "Full name", "sex": "F", "family": "spiro",
  "aka": ["Other spellings", "Hebrew name"], "dates": "1880–1950",
  "parents": ["fatherId", "motherId"], "partners": ["spouseId"], "related": [],
  "story": "A short paragraph.", "notes": "Evidence, conflicts and ratings.",
  "facts": [["Birth", "1880 · Town"], ["Death", "1950 · Town"]],
  "sources": ["sourceId"], "tentative": true
}
```

- `family` is one of the keys in `site/data/site.json`.
- Use `""` for an unknown parent.
- If you add a partner, add the link on both people.
- Set `"tentative": true` when a name or link still needs checking. The site then shows a dashed box and a question mark.
- In the notes, rate each conclusion **supported**, **probable**, **possible** or **rejected**. Keep competing dates visible. Don't count copies of the same online tree as independent evidence.

## Events, places, stories, research

- `events.json`: `{year, date, places, people, sources, title, body}`. Keep the file sorted by year. Every event needs a source.
- `places.json`: `"key": ["Town", "Country", latitude, longitude]`.
- `stories.json`: narrative chapters with paragraphs, an image or table rows, people and sources.
- `leads.json`: open questions with a status, a summary, the next step, references and a link.
- `updates.json`: add a dated entry at the top whenever you publish new findings. It appears on the home page.

All text is plain text. No HTML.

## Publish

```bash
python3 tools/check.py
```

```bash
git add site && git commit -m "Add Max Spiro's gravestone"
```

```bash
git push
```

Cloudflare rebuilds and the change is live in about a minute.
