# The Moss–Zini Family

A public family-history website for the Moss, Spiro, Gilinsky, Barron, Kuper and Argamani families. It has a family tree, people directory, document viewer, stories, timeline, migration map and research notes.

It shows **only people who have died, or who were born more than 100 years ago**, and historical records about them. Living relatives, children and recent private material are kept out of this repository, because the repository is public and git history is permanent.

## How it works

```
site/              the website (this folder is what Cloudflare serves)
  index.html       page shell
  assets/          app.js, style.css, fonts (SIL Open Font License)
  data/            people.json, sources.json, events.json, places.json,
                   stories.json, leads.json, updates.json, site.json, world.json
  media/           scans and photographs (JPEG)
  _headers         security headers for Cloudflare Pages
tools/check.py     validation and privacy check, runs on every deploy
private/           NOT in git: blocklist, private archive, research reports
```

There is no framework and nothing to install. All content is in the JSON files, and `app.js` renders it.

## Publish on Cloudflare Pages (one-time setup)

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git**, and choose `mossyair/Moss-Zini-Tree`.
2. Build settings:
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:** `python3 tools/check.py`
   - **Build output directory:** `site`
3. Under **Environment variables**, add `PRIVACY_BLOCKLIST` with a comma-separated list of living relatives' names. The check fails the deploy if any of these names appears on the site. The list stays in Cloudflare, not in the repository.
4. Save and deploy. Every later push to `main` goes live automatically. Pushes to other branches get their own preview link.

If the check fails, Cloudflare stops the deploy and the live site stays as it was. The build log lists each problem.

## Preview locally

```bash
python3 tools/check.py
```

```bash
cd site && python3 -m http.server 8000
```

Then open http://localhost:8000.

See [UPDATING.md](UPDATING.md) to add people, records and images.
