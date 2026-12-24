'use strict';
/* The Moss–Zini Family: public archive. Plain JavaScript, data in /data/*.json. */
const $ = q => document.querySelector(q);
const esc = t => String(t ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’'\-\s]/g, '');
let P, S, L, E, ST, R, U, SITE, world;
const app = $('#app');

async function load() {
  const names = ['people', 'sources', 'places', 'events', 'stories', 'leads', 'updates', 'site'];
  const data = await Promise.all(names.map(n => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw new Error(n); return r.json(); })));
  [P, S, L, E, ST, R, U, SITE] = data;
  $('#privacy').textContent = SITE.privacy;
  route();
}

/* ---------- helpers ---------- */
const ids = () => Object.keys(P);
const byName = (a, b) => P[a].name.localeCompare(P[b].name);
const kids = i => ids().filter(j => P[j].parents.includes(i)).sort((a, b) => yearOf(a) - yearOf(b) || byName(a, b));
const yearOf = i => { const m = /(\d{4})/.exec(P[i].dates || ''); return m ? +m[1] : 9999; };
const famColor = f => (SITE.families[f] || ['', '#888'])[1];
const initials = n => n.split(/\s+/).filter(w => /^[\p{L}]/u.test(w)).map(w => w[0]).join('').slice(0, 2);
const badge = i => `<span class="badge" style="background:${famColor(P[i].family)}33;color:${famColor(P[i].family)}">${esc(initials(P[i].name))}</span>`;
const plink = i => P[i] ? `<a href="#/person/${i}">${esc(P[i].name)}</a>` : '';
const personRow = (i, cap = '') => `<a class="entry" href="#/person/${i}">${badge(i)}<span class="grow"><b>${esc(P[i].name)}${P[i].tentative ? ' ?' : ''}</b><small>${esc([cap || SITE.families[P[i].family]?.[0], P[i].dates].filter(Boolean).join(' · '))}</small></span></a>`;
const srcThumb = k => S[k].images?.length ? `<img src="media/${esc(S[k].images[0])}.jpg" alt="" loading="lazy">` : `<span class="badge" style="background:#e9e6da">§</span>`;
const srcRow = k => S[k] ? `<a class="entry" href="#/record/${k}">${srcThumb(k)}<span class="grow"><b>${esc(S[k].title)}</b><small>${esc(S[k].kind)} · ${esc(S[k].when)}</small></span>${evTag(S[k].evidence)}</a>` : '';
const EVID = { image: ['Image inspected', 'ok'], index: ['Index entry', ''], tree: ['Contributed tree', 'maybe'], memoir: ['Family memoir', ''], publication: ['Publication', ''], catalogue: ['Archive catalogue', ''] };
const evTag = e => EVID[e] ? `<span class="tag ${EVID[e][1]}">${EVID[e][0]}</span>` : '';
const peopleChips = list => '<div class="row">' + list.filter(i => P[i]).map(i => `<a class="chip" href="#/person/${i}">${esc(P[i].name)}</a>`).join('') + '</div>';
const placeName = k => L[k] ? L[k][0] : '';
function setTitle(t) { document.title = (t ? t + ' · ' : '') + 'The Moss–Zini Family'; }

/* ---------- views ---------- */
function home() {
  setTitle('');
  const fams = Object.entries(SITE.families).map(([f, [label, c]]) => {
    const n = ids().filter(i => P[i].family === f).length;
    return `<a class="card" href="#/people?f=${f}"><span class="kicker"><span class="swatch" style="background:${c}"></span>${n} people</span><h3>${esc(label)}</h3></a>`;
  }).join('');
  const pics = Object.keys(S).filter(k => S[k].images?.length).slice(0, 4);
  const latest = U[0];
  return `<div class="hero"><span class="kicker">Family archive</span><h1>${esc(SITE.title)}</h1><p class="lede">${esc(SITE.subtitle)}. ${ids().length} people, ${Object.keys(S).length} sources and ${E.length} dated events, from Vilijampolė in the 1810s to Cape Town, Johannesburg, Manchester and Tel Aviv.</p></div>
  <section class="block"><span class="kicker">Families</span><h2>Start with a branch</h2><div class="grid">${fams}</div></section>
  ${latest ? `<section class="block"><span class="kicker">What’s new · ${esc(latest.date)}</span><h2>${esc(latest.title)}</h2><ul>${latest.items.map(x => '<li>' + esc(x) + '</li>').join('')}</ul><p><a href="#/story/shabsai">Read “Shabsai the Kohen” →</a></p></section>` : ''}
  <section class="block"><span class="kicker">Records</span><h2>Photographs and documents</h2><div class="grid">${pics.map(cardRecord).join('')}</div><p><a href="#/records">All ${Object.keys(S).length} records →</a></p></section>
  <section class="block"><span class="kicker">Stories</span><h2>Read the family history</h2><div class="grid">${ST.slice(0, 4).map(cardStory).join('')}</div></section>`;
}
const cardRecord = k => `<a class="card" href="#/record/${k}"><div class="thumb">${S[k].images?.length ? `<img src="media/${esc(S[k].images[0])}.jpg" alt="${esc(S[k].title)}" loading="lazy">` : '<span class="muted">Text record</span>'}</div><small>${esc(S[k].when)}</small><h3>${esc(S[k].title)}</h3></a>`;
const cardStory = s => `<a class="card" href="#/story/${s.id}">${s.image ? `<div class="thumb"><img src="media/${esc(s.image)}.jpg" alt="" loading="lazy"></div>` : ''}<span class="kicker">${esc(s.tag)}</span><h3>${esc(s.title)}</h3></a>`;

/* ---------- ancestor fan ---------- */
const FAN_COLORS = ['#d9c4a4', '#afcdb2', '#acccdc', '#e4b0a2'];
const polar = (r, a) => { a = a * Math.PI / 180; return [+(r * Math.sin(a)).toFixed(1), +(-r * Math.cos(a)).toFixed(1)]; };
const ring = (r, R, a, b) => `M${polar(r, a)} L${polar(R, a)} A${R} ${R} 0 0 1 ${polar(R, b)} L${polar(r, b)} A${r} ${r} 0 0 0 ${polar(r, a)}Z`;
const tint = (c, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - p) + p * 251).toString(16).padStart(2, '0')).join('');
const parseCentre = c => (c || '').split('+').filter(k => P[k]).slice(0, 4);
const sameParents = r => r.length > 1 && r.every(k => P[k].parents.join() === P[r[0]].parents.join() && P[k].parents.some(Boolean));
const centreKind = r => r.length === 1 ? 'one' : sameParents(r) ? 'siblings' : 'couple';
const joinNames = n => n.length < 3 ? n.join(' & ') : n.slice(0, -1).join(', ') + ' & ' + n.at(-1);
const centreLabel = c => joinNames(parseCentre(c).map(k => P[k].name));
function defaultCentre() {
  if (SITE.centre && parseCentre(SITE.centre).length) return SITE.centre;
  const anc = (i, d = 0) => !i || !P[i] || d > 8 ? 0 : 1 + P[i].parents.reduce((s, j) => s + anc(j, d + 1), 0);
  let best = ids()[0], n = -1;
  for (const i of ids()) for (const j of P[i].partners) if (P[j] && anc(i) + anc(j) > n) { n = anc(i) + anc(j); best = i + '+' + j; }
  return best;
}
/* centre: "id" (ring 1 = parents) or "a+b" (ring 1 = the couple). link: 'tree' re-centres, 'person' opens the profile. */
function fanSVG(centre, depth, link = 'tree', g = depth) {
  let roots = parseCentre(centre); const kind = centreKind(roots); if (kind === 'couple') roots = roots.slice(0, 2); const couple = kind === 'couple';
  const rad = [107, 222, 340, 460, 580, 700, 820, 940], L = -112, Rt = 112, cells = [];
  function cell(i, d, a, b, slot) {
    if (d >= depth) return;
    const br = d === 1 ? slot * 2 : d === 2 ? slot : slot;
    if (!i || !P[i]) { if (d <= 4) cells.push({ d, a, b, br }); return; }
    cells.push({ i, d, a, b, br });
    const m = (a + b) / 2;
    [0, 1].forEach(k => cell(P[i].parents[k] || '', d + 1, k ? m : a, k ? b : m, d === 1 ? slot * 2 + k : slot));
  }
  if (couple) roots.forEach((i, k) => cell(i, 1, k ? 0 : L, k ? Rt : 0, k));
  else [0, 1].forEach(k => cell(P[roots[0]].parents[k] || '', 1, k ? 0 : L, k ? Rt : 0, k));
  const Rmax = rad[Math.max(1, ...cells.map(c => c.d))], maxR = Rmax + 22, ymax = Rmax * .39;
  let out = `<svg class="fan" xmlns="http://www.w3.org/2000/svg" viewBox="${-maxR} ${-maxR} ${maxR * 2} ${maxR + ymax + 15}" role="img" aria-label="Ancestor fan for ${esc(centreLabel(centre))}">`;
  const href = i => link === 'tree' ? `#/tree/${i}?g=${g}` : `#/person/${i}`;
  for (const { i, d, a, b, br } of cells) {
    const r = rad[d - 1], R = rad[d], mid = (a + b) / 2, [x, y] = polar((r + R) / 2, mid);
    const wide = (R + r) * Math.PI * (b - a) / 360;
    let spin = d < 3 ? 0 : mid < 0 ? 90 + mid : mid - 90;
    if (d === 3 && Math.abs(mid) < 40) spin = mid;
    if (!i) { out += `<path class="slot" d="${ring(r + 3, R - 3, a + .35, b - .35)}"/>`; continue; }
    const p = P[i], fill = tint(FAN_COLORS[br % 4], [0, .01, .03, .26, .43, .56, .62, .68][d]);
    const n = p.name.split(' '), lines = n.length > 1 ? [n.slice(0, -1).join(' '), n.at(-1) + (p.tentative ? ' ?' : '')] : [n[0] + (p.tentative ? ' ?' : '')];
    let fs = [0, 30, 26, 23, 21, 19, 17, 13][d];
    const cap = Math.min(d === 3 && Math.abs(mid) < 40 ? wide - 10 : 106, d < 3 ? 120 : 106);
    fs = Math.min(fs, cap / Math.max(...lines.map(t => [...t].reduce((s, ch) => s + ('liIrtj '.includes(ch) ? .31 : 'MW'.includes(ch) ? .95 : .54), 0))));
    const short = wide < 64 || d > 5; if (short) fs = Math.min(fs, wide * .36);
    const detail = short ? '' : (p.dates || '');
    out += `<a href="${href(i)}" class="cell${p.tentative ? ' tentative' : ''}" aria-label="${esc(p.name + ' ' + (p.dates || ''))}"><title>${esc(p.name + (p.dates ? ', ' + p.dates : '') + (p.tentative ? ' (needs checking)' : ''))}</title><path fill="${fill}" d="${ring(r, R, a, b)}"/><g transform="translate(${x},${y}) rotate(${spin.toFixed(1)})">`;
    const y0 = fs * .32 - (lines.length - 1) * fs * .5 - (detail ? 10 : 0);
    lines.forEach((l, j) => out += `<text style="font-size:${fs.toFixed(1)}px" y="${(y0 + fs * j).toFixed(1)}">${esc(l)}</text>`);
    if (detail) out += `<text class="sans" style="font-size:${Math.min(14, 156 / detail.length).toFixed(1)}px" y="${(y0 + fs * (lines.length - 1) + 21).toFixed(1)}">${esc(detail)}</text>`;
    out += '</g></a>';
  }
  let l1, l2, sub;
  if (kind === 'one') { const w = P[roots[0]].name.split(' '); l1 = w.slice(0, -1).join(' ') || w[0]; l2 = w.length > 1 ? w.at(-1) : ''; sub = P[roots[0]].dates || (P[roots[0]].living ? 'Living' : ''); }
  else { const f = roots.map(k => P[k].name.split(' ')[0]); l1 = f.length > 2 ? f.slice(0, -1).join(', ') : f[0] + ' &'; l2 = f.length > 2 ? '& ' + f.at(-1) : f[1]; sub = kind === 'couple' ? 'and their ancestors' : 'and their ancestors'; }
  out += `<a href="#/person/${roots[0]}" class="cell centre" aria-label="Open ${esc(centreLabel(centre))}"><circle r="99"/><text y="${l2 ? -12 : 4}" style="font-size:25px">${esc(l1)}</text>${l2 ? `<text y="18" style="font-size:25px">${esc(l2)}</text>` : ''}<text class="sans" y="${l2 ? 46 : 30}" style="font-size:12px">${esc(sub)}</text></a></svg>`;
  return out;
}
let fz = 1, fdx = 0, fdy = 0;
function treeView(arg, params) {
  setTitle('Family tree');
  if (params.get('view') === 'desc') return descendantsView(arg);
  const centre = parseCentre(arg).length ? parseCentre(arg).join('+') : defaultCentre();
  const g = Math.min(8, Math.max(3, +params.get('g') || 6));
  const roots = parseCentre(centre), one = roots[0], kind = centreKind(roots);
  const partners = roots.length === 1 ? P[one].partners.filter(j => P[j]) : [];
  const couples = []; const seen = new Set();
  for (const i of ids()) for (const j of P[i].partners) if (P[j] && !seen.has(j + '+' + i)) { seen.add(i + '+' + j); }
  const quick = [defaultCentre(), ...SITE.roots.map(r => r[0])].filter((v, k, a) => parseCentre(v).length && a.indexOf(v) === k).slice(0, 6);
  return `<div class="fanpage"><div class="fanwrap" id="fanwrap"><div id="faninner">${fanSVG(centre, g + 1, 'tree', g)}</div>
   <div class="fancard"><span class="kicker">Ancestor fan</span><h1>${esc(centreLabel(centre))}</h1>
    <input id="centrePick" list="peopleList" placeholder="Put someone in the centre…" autocomplete="off" aria-label="Put someone in the centre">
    <datalist id="peopleList">${ids().sort(byName).map(i => `<option value="${esc(P[i].name)}${P[i].dates ? ' (' + esc(P[i].dates) + ')' : ''}">`).join('')}</datalist>
    <div class="row">${partners.map(j => `<a class="chip" href="#/tree/${one}+${j}?g=${g}">With ${esc(P[j].name)}</a>`).join('')}${roots.length > 1 ? roots.map(k => `<a class="chip" href="#/tree/${k}?g=${g}">${esc(P[k].name.split(' ')[0])} alone</a>`).join('') : ''}${kind === 'one' ? (() => { const sib = ids().filter(j => j !== one && P[j].parents.some(Boolean) && P[j].parents.join() === P[one].parents.join()); return sib.length ? `<a class="chip" href="#/tree/${[one, ...sib].join('+')}?g=${g}">With siblings</a>` : ''; })() : ''}<a class="chip" href="#/person/${one}">Profile</a><a class="chip" href="#/tree/${one}?view=desc">Descendants</a>${centre !== defaultCentre() ? `<a class="chip" href="#/tree?g=${g}">Start again</a>` : ''}</div></div>
   <div class="fanbar"><label class="pillsel">Generations <select id="gens">${[3, 4, 5, 6, 7].map(n => `<option value="${n}"${n === g ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
   <span class="zoom"><button type="button" data-fz="0.8" aria-label="Zoom out">−</button><button type="button" data-fz="0" aria-label="Reset view" id="fzNum">100%</button><button type="button" data-fz="1.25" aria-label="Zoom in">+</button></span></div>
   <p class="tip">Select a name to put that person in the centre · Drag to move · Scroll or pinch to zoom · “?” needs checking</p></div></div>`;
}
function setupFan(params) {
  const wrap = $('#fanwrap'); if (!wrap) return;
  fz = 1; fdx = fdy = 0;
  const inner = $('#faninner'), apply = () => { inner.style.transform = `translate(${fdx}px,${fdy}px) scale(${fz})`; $('#fzNum').textContent = Math.round(fz * 100) + '%'; };
  apply();
  $('#gens').onchange = e => { const c = location.hash.replace(/^#\/tree\/?/, '').split('?')[0]; location.hash = `#/tree/${c || defaultCentre()}?g=${e.target.value}`; };
  const pick = $('#centrePick');
  pick.onchange = () => { const v = norm(pick.value.replace(/\s*\(.*\)$/, '')); const hit = ids().find(i => norm(P[i].name) === v) || ids().find(i => norm(P[i].name).includes(v)); if (hit) location.hash = `#/tree/${hit}?g=${params.get('g') || 6}`; };
  wrap.querySelector('.fanbar').onclick = e => { const b = e.target.closest('[data-fz]'); if (!b) return; const v = +b.dataset.fz; if (!v) { fz = 1; fdx = fdy = 0; } else { fz = Math.min(5, Math.max(.5, fz * v)); } apply(); };
  let drag = null, moved = 0; const pts = new Map(); let pinch = null;
  wrap.onpointerdown = e => { if (e.target.closest('.fanbar')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [p, q] = [...pts.values()]; pinch = [Math.hypot(p[0] - q[0], p[1] - q[1]), fz]; } drag = [e.clientX, e.clientY]; moved = 0; };
  wrap.onpointermove = e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) { const [p, q] = [...pts.values()]; fz = Math.min(5, Math.max(.5, pinch[1] * Math.hypot(p[0] - q[0], p[1] - q[1]) / pinch[0])); moved = 99; apply(); return; }
    if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6) { if (!wrap.hasPointerCapture(e.pointerId)) wrap.setPointerCapture(e.pointerId); fdx += dx; fdy += dy; apply(); wrap.classList.add('panning'); } drag = [e.clientX, e.clientY];
  };
  wrap.onpointerup = wrap.onpointercancel = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; wrap.classList.remove('panning'); };
  wrap.addEventListener('click', e => { if (moved > 6 && e.target.closest('a')) { e.preventDefault(); moved = 0; } }, true);
  wrap.onwheel = e => { e.preventDefault(); fz = Math.min(5, Math.max(.5, fz * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); apply(); };
}

function descendantsView(root) {
  root = P[root] ? root : SITE.roots[0][0];
  setTitle('Descendants');
  const seen = new Set();
  function node(i, depth) {
    if (seen.has(i) || depth > 9) return '';
    seen.add(i);
    const partners = (P[i].partners || []).filter(j => P[j]);
    const ch = kids(i);
    const box = j => `<a class="twig${P[j].tentative ? ' tentative' : ''}" href="#/person/${j}"><b>${esc(P[j].name)}</b><small>${esc(P[j].dates || '')}</small></a>`;
    return `<li><div class="couple">${box(i)}${partners.map(j => '<span class="amp">&amp;</span>' + box(j)).join('')}</div>${ch.length ? '<ul>' + ch.map(c => node(c, depth + 1)).join('') + '</ul>' : ''}</li>`;
  }
  return `<span class="kicker">Descendants</span><h1>Family lines</h1><p class="muted">Choose an earliest known ancestor to follow the family down. A dashed box marks a link or name that still needs checking. <a href="#/tree">Back to the ancestor fan</a></p>
  <div class="row" style="margin:18px 0 28px">${SITE.roots.filter(r => P[r[0]]).map(([k, label]) => `<a class="chip${k === root ? ' sel' : ''}" href="#/tree/${k}?view=desc">${esc(label)}</a>`).join('')}</div>
  <div class="tree"><ul>${node(root, 0)}</ul></div>`;
}

function peopleView(params) {
  setTitle('People');
  const f = params.get('f') || '';
  const chips = `<a class="chip${!f ? ' sel' : ''}" href="#/people">Everyone</a>` + Object.entries(SITE.families).map(([k, [l, c]]) => `<a class="chip${f === k ? ' sel' : ''}" href="#/people?f=${k}"><span class="swatch" style="background:${c}"></span>${esc(l)}</a>`).join('');
  const list = ids().filter(i => !f || P[i].family === f).sort(byName);
  return `<span class="kicker">Directory</span><h1>${list.length} people</h1><div class="row" style="margin:16px 0">${chips}</div>
  <input class="field" id="pf" type="search" placeholder="Filter by name or variant, including Hebrew" aria-label="Filter people" style="width:100%;padding:11px 15px;border-radius:12px;border:1px solid #3333;margin-bottom:12px">
  <div class="list" id="plist">${list.map(i => personRow(i)).join('')}</div>`;
}

function personView(i) {
  const p = P[i]; if (!p) return notFound();
  setTitle(p.name);
  const ch = kids(i), sibs = ids().filter(j => j !== i && P[j].parents.some(k => k && p.parents.includes(k)));
  const partners = [...new Set([...(p.partners || []), ...ch.flatMap(c => P[c].parents).filter(k => k && k !== i)])].filter(k => P[k]);
  const evs = E.filter(e => e.people.includes(i));
  const pics = p.sources.filter(k => S[k]?.images?.length);
  const group = (t, arr) => arr.length ? `<h4>${t}</h4><div class="list">${arr.map(k => personRow(k)).join('')}</div>` : '';
  return `<div class="person-head">${badge(i)}<div><span class="kicker">${esc(SITE.families[p.family]?.[0] || '')}</span><h1>${esc(p.name)}</h1><small>${esc([p.dates, p.status].filter(Boolean).join(' · '))}</small></div></div>
  <div class="cols"><div>
   ${p.tentative ? '<div class="note">A name or relationship for this person still needs checking. See the notes and sources.</div>' : ''}
   <p class="story">${esc(p.story) || (p.living ? 'Living relatives appear by name and family link only.' : 'No story recorded yet.')}</p>
   ${p.aka?.length ? `<p><small>Also recorded as: ${esc(p.aka.join(' · '))}</small></p>` : ''}
   ${p.facts?.length ? '<table class="facts">' + p.facts.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('') + '</table>' : ''}
   ${p.notes ? `<h4 style="margin-top:28px">Research notes</h4><div class="note">${esc(p.notes)}</div>` : ''}
   ${pics.length ? '<h4>Images</h4><div class="grid">' + pics.map(cardRecord).join('') + '</div>' : ''}
   ${evs.length ? '<h4 style="margin-top:28px">Life events</h4>' + evs.map(evtRow).join('') : ''}
   <h4 style="margin-top:28px">Ancestors</h4>${p.parents.some(k => P[k]) ? `<div class="minifan">${fanSVG(i, 5, 'person')}</div><p><a href="#/tree/${i}">Open the full fan with ${esc(p.name)} in the centre →</a></p>` : '<p class="muted">No parents recorded yet.</p>'}
  </div><aside class="side">
   ${group('Parents', p.parents.filter(k => P[k]))}${group('Spouses and partners', partners)}${group('Children', ch)}${group('Siblings', sibs)}${group('Other connections', (p.related || []).filter(k => P[k]))}
   <h4>Sources</h4><div class="list">${p.sources.map(srcRow).join('') || '<p class="muted">No sources listed.</p>'}</div>
   ${p.origin ? `<p><small>Original tree reference: ${esc(p.origin)}</small></p>` : ''}
  </aside></div>`;
}
function recordsView(params) {
  setTitle('Records');
  const ev = params.get('e') || '';
  const keys = Object.keys(S).filter(k => !ev || S[k].evidence === ev);
  const imgs = keys.filter(k => S[k].images?.length), text = keys.filter(k => !S[k].images?.length);
  const chips = `<a class="chip${!ev ? ' sel' : ''}" href="#/records">All</a>` + Object.entries(EVID).map(([k, [l]]) => `<a class="chip${ev === k ? ' sel' : ''}" href="#/records?e=${k}">${l}</a>`).join('');
  return `<span class="kicker">Evidence</span><h1>${keys.length} records</h1><p class="muted">Each record says what kind of evidence it is. An image means the original was inspected. An index or contributed tree is a transcription or a copy, and copies of the same tree do not count as independent evidence.</p><div class="row" style="margin:16px 0 30px">${chips}</div>
  ${imgs.length ? '<div class="grid">' + imgs.map(cardRecord).join('') + '</div>' : ''}
  ${text.length ? '<h2 style="margin-top:40px">Text records and indexes</h2><div class="list">' + text.map(srcRow).join('') + '</div>' : ''}`;
}
function recordView(k, params) {
  const s = S[k]; if (!s) return notFound();
  setTitle(s.title);
  const n = Math.min(+(params.get('p') || 0), Math.max(0, (s.images?.length || 1) - 1));
  const linked = ids().filter(i => P[i].sources.includes(k)).sort(byName);
  const url = safeUrl(s.url);
  return `<span class="kicker">${esc(s.kind)} · ${esc(s.when)}</span><h1>${esc(s.title)}</h1><div class="row" style="margin-bottom:20px">${evTag(s.evidence)}</div>
  ${s.images?.length ? `<div class="viewer" id="viewer"><img src="media/${esc(s.images[n])}.jpg" alt="${esc(s.title)}, page ${n + 1}"><div class="pages">${s.images.length > 1 ? `<a href="#/record/${k}?p=${(n + s.images.length - 1) % s.images.length}"><button type="button">‹ Previous</button></a><span>Page ${n + 1} of ${s.images.length}</span><a href="#/record/${k}?p=${(n + 1) % s.images.length}"><button type="button">Next ›</button></a>` : ''}<a href="media/${esc(s.images[n])}.jpg" target="_blank" rel="noopener"><button type="button">Full size</button></a></div></div>` : ''}
  <div class="cols" style="margin-top:30px"><div>
   <p class="story">${esc(s.desc)}</p>
   ${s.reading ? `<h3>${esc(s.label || 'Reading notes')}</h3><p class="reading">${esc(s.reading)}</p>` : ''}
   ${url ? `<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.linkTitle || 'Open the collection')} ↗</a></p>` : ''}
   <div class="credit">${esc(s.credit)}</div>
  </div><aside class="side"><h4>People in this record</h4>${linked.length ? '<div class="list">' + linked.map(i => personRow(i)).join('') + '</div>' : '<p class="muted">None linked.</p>'}</aside></div>`;
}

function storiesView() { setTitle('Stories'); return `<span class="kicker">Family history</span><h1>${ST.length} stories</h1><div class="grid" style="margin-top:24px">${ST.map(cardStory).join('')}</div>`; }
function storyView(id) {
  const s = ST.find(x => x.id === id); if (!s) return notFound();
  setTitle(s.title);
  const fig = s.image2 ? `<figure><div class="portraits"><img src="media/${esc(s.image)}.jpg" alt=""><img src="media/${esc(s.image2)}.jpg" alt=""></div><figcaption>${esc(s.caption)}</figcaption></figure>`
    : s.rows ? `<div class="ledger">${s.rows.map(([a, b, c]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b><span>${esc(c)}</span></div>`).join('')}</div><p class="muted" style="text-align:center"><i>${esc(s.caption)}</i></p>`
    : s.image ? `<figure><img src="media/${esc(s.image)}.jpg" alt=""><figcaption>${esc(s.caption)}</figcaption></figure>` : `<p class="muted"><i>${esc(s.caption)}</i></p>`;
  const i = ST.indexOf(s), next = ST[(i + 1) % ST.length];
  return `<article style="max-width:720px;margin:auto"><span class="kicker">${esc(s.tag)}</span><h1>${esc(s.title)}</h1><div class="story">${s.paras.map((p, j) => `<p>${esc(p)}</p>${j === 0 ? fig : ''}`).join('')}</div>
  <h4>People</h4>${peopleChips(s.people)}<h4>Sources</h4><div class="list">${s.sources.map(srcRow).join('')}</div><p style="margin-top:30px"><a href="#/story/${next.id}">Next story: ${esc(next.title)} →</a></p></article>`;
}

const evtRow = e => `<div class="evt"><div class="when">${esc(e.date)}${e.places.length ? '<br><small>' + e.places.map(k => `<a href="#/places/${k}">${esc(placeName(k))}</a>`).join(', ') + '</small>' : ''}</div><div><h4>${esc(e.title)}</h4><p>${esc(e.body)}</p>${peopleChips(e.people)}<small>${e.sources.filter(k => S[k]).map(k => `<a href="#/record/${k}">${esc(S[k].title)}</a>`).join(' · ')}</small></div></div>`;
function timelineView(params) {
  setTitle('Timeline');
  const f = params.get('f') || '';
  const list = E.filter(e => !f || e.people.some(i => P[i]?.family === f));
  let out = '', dec = null;
  for (const e of list) { const d = Math.floor(e.year / 10) * 10; if (d !== dec) { dec = d; out += `<div class="decade">${d}s</div>`; } out += evtRow(e); }
  const chips = `<a class="chip${!f ? ' sel' : ''}" href="#/timeline">All families</a>` + Object.entries(SITE.families).map(([k, [l, c]]) => `<a class="chip${f === k ? ' sel' : ''}" href="#/timeline?f=${k}"><span class="swatch" style="background:${c}"></span>${esc(l)}</a>`).join('');
  return `<span class="kicker">Through the years</span><h1>${list.length} events</h1><div class="row" style="margin:16px 0">${chips}</div><div class="timeline">${out}</div>`;
}

/* ---------- map ---------- */
let mz = 1, mdx = 0, mdy = 0, coast = null;
function placesView(focus) {
  setTitle('Places');
  const counts = Object.fromEntries(Object.keys(L).map(k => [k, E.filter(e => e.places.includes(k)).length]));
  const listed = Object.keys(L).filter(k => counts[k]).sort((a, b) => placeName(a).localeCompare(placeName(b)));
  const V = SITE.views || {}, view = k => V[k] ? `<figure class="townview"><a href="media/${esc(V[k].image)}.jpg" target="_blank" rel="noopener"><img src="media/${esc(V[k].image)}.jpg" alt="${esc(V[k].title)}" loading="lazy"></a><figcaption><b>${esc(V[k].title)}</b>, ${esc(V[k].date)}. ${esc(V[k].credit)} Not a family photograph. ${V[k].url ? `<a href="${esc(V[k].url)}" target="_blank" rel="noopener">Original</a>` : ''}</figcaption></figure>` : '';
  const detail = focus && L[focus] ? `<h2 id="placeDetail">${esc(L[focus][0])} <small>${esc(L[focus][1])}</small></h2>${view(focus)}${E.filter(e => e.places.includes(focus)).map(evtRow).join('')}` : '<p class="muted" id="placeDetail">Select a marker or a place to see what happened there.</p>';
  return `<span class="kicker">Migration</span><h1>${listed.length} places</h1><p class="muted">Modern boundaries, approximate locations. Map data: Natural Earth via world-atlas.</p>
  <div class="mapwrap" id="map"><canvas></canvas><div id="marks"></div><div class="mapctl"><button type="button" data-z="1.4" aria-label="Zoom in">+</button><button type="button" data-z="0.71" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Reset map">⟲</button></div></div>
  ${!focus && Object.keys(V).length ? `<h2 style="margin-top:30px">The towns, then</h2><div class="grid towns">${Object.keys(V).filter(k => L[k]).map(k => `<a class="card" href="#/places/${k}"><div class="thumb"><img src="media/${esc(V[k].image)}.jpg" alt="" loading="lazy"></div><small>${esc(V[k].date)}</small><h3>${esc(L[k][0])}</h3></a>`).join('')}</div>` : ''}
  <div class="cols" style="margin-top:30px"><div>${detail}</div><aside class="side"><h4>All places</h4><div class="list">${listed.map(k => `<a class="entry" href="#/places/${k}"><span class="grow"><b>${esc(L[k][0])}</b><small>${esc(L[k][1])}</small></span>${counts[k]}</a>`).join('')}</div></aside></div>`;
}
async function setupMap(focus) {
  if (!world) world = await fetch('data/world.json').then(r => r.json());
  const wrap = $('#map'); if (!wrap) return;
  if (focus && L[focus]) { mz = Math.max(mz, 3); }
  const geo = () => {
    if (coast) return coast;
    const [sx, sy] = world.transform.scale, [tx, ty] = world.transform.translate;
    const arcs = world.arcs.map(v => { let a = 0, b = 0; return v.map(([x, y]) => [(a += x) * sx + tx, (b += y) * sy + ty]); });
    const path = new Path2D();
    for (const g of world.objects.countries.geometries) {
      if (g.id === '010' || !g.arcs) continue;
      for (const poly of g.type === 'Polygon' ? [g.arcs] : g.arcs) for (const ring of poly) {
        let first = true;
        for (const no of ring) { const arc = no < 0 ? arcs[~no] : arcs[no]; for (let j = 0; j < arc.length; j++) { const [x, y] = arc[no < 0 ? arc.length - 1 - j : j]; if (first) { path.moveTo(x, -y); first = false; } else path.lineTo(x, -y); } }
        path.closePath();
      }
    }
    return coast = path;
  };
  const counts = Object.fromEntries(Object.keys(L).map(k => [k, E.filter(e => e.places.includes(k)).length]));
  function draw() {
    const w = wrap.clientWidth, h = wrap.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), cv = wrap.querySelector('canvas');
    cv.width = w * dpr; cv.height = h * dpr;
    const k = Math.min(w / 120, h / 100) * mz, cx = w / 2 + mdx - 15 * k, cy = h / 2 + mdy + 12 * k;   // centre near 15°E 12°N: Europe to South Africa
    const ctx = cv.getContext('2d');
    ctx.setTransform(k * dpr, 0, 0, k * dpr, cx * dpr, cy * dpr);
    ctx.fillStyle = '#f8f7ef'; ctx.fill(geo(), 'evenodd'); ctx.lineWidth = .7 / k; ctx.strokeStyle = '#c9cbbf'; ctx.stroke(geo());
    const stacks = [];
    for (const p of Object.keys(L)) {
      if (!counts[p]) continue;
      const x = cx + L[p][3] * k, y = cy - L[p][2] * k;
      const near = stacks.find(o => Math.hypot(x - o.x, y - o.y) < 34);
      if (near) { near.ids.push(p); near.n += counts[p]; } else stacks.push({ ids: [p], x, y, n: counts[p] });
    }
    $('#marks').innerHTML = stacks.map(({ ids: g, x, y, n }) => { const sz = Math.min(46, 22 + Math.sqrt(n) * 5); return `<button class="spot" data-p="${g.join(',')}" style="left:${x}px;top:${y}px;width:${sz}px;height:${sz}px" aria-label="${esc(g.map(placeName).join(', '))}">${n}<span>${esc(g.length > 1 ? g.length + ' places' : placeName(g[0]))}</span></button>`; }).join('');
  }
  if (focus && L[focus]) { const w = wrap.clientWidth, h = wrap.clientHeight, k = Math.min(w / 120, h / 100) * mz; mdx = -(L[focus][3] - 15) * k; mdy = (L[focus][2] - 12) * k; }
  draw();
  wrap.onclick = e => {
    const z = e.target.closest('[data-z]'), s = e.target.closest('[data-p]');
    if (z) { const v = +z.dataset.z; if (!v) { mz = 1; mdx = mdy = 0; } else { mz = Math.min(40, Math.max(.7, mz * v)); mdx *= v; mdy *= v; } draw(); }
    if (s) { const g = s.dataset.p.split(','); if (g.length === 1) location.hash = '#/places/' + g[0]; else { const v = Math.min(40, mz * 2.5) / mz; mz *= v; mdx = -(s.offsetLeft - wrap.clientWidth / 2 - mdx) * v; mdy = -(s.offsetTop - wrap.clientHeight / 2 - mdy) * v; draw(); } }
  };
  let drag = null;
  wrap.onpointerdown = e => { if (e.target.closest('button')) return; drag = [e.clientX, e.clientY]; wrap.setPointerCapture(e.pointerId); };
  wrap.onpointermove = e => { if (!drag) return; mdx += e.clientX - drag[0]; mdy += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; draw(); };
  wrap.onpointerup = wrap.onpointercancel = () => drag = null;
  wrap.onwheel = e => { e.preventDefault(); const v = e.deltaY < 0 ? 1.15 : 1 / 1.15; mz = Math.min(40, Math.max(.7, mz * v)); mdx *= v; mdy *= v; draw(); };
  window.onresize = draw;
}

function researchView() {
  setTitle('Research');
  return `<span class="kicker">Open questions</span><h1>Research notes</h1><p class="muted">Conclusions are rated supported, probable, possible or rejected. Leads are not facts until an original record confirms them.</p>
  <section class="block"><h2>Updates</h2>${U.map(u => `<div class="lead"><span class="kicker">${esc(u.date)}</span><h3>${esc(u.title)}</h3><ul>${u.items.map(x => '<li>' + esc(x) + '</li>').join('')}</ul></div>`).join('')}</section>
  <section class="block"><h2>${R.length} questions</h2>${R.map(r => { const u = safeUrl(r.url); return `<div class="lead"><span class="kicker">${esc(r.status)}</span><h3>${esc(r.question)}</h3><p>${esc(r.summary)}</p><p><b>Next step.</b> ${esc(r.next)}</p><small>${esc(r.refs)}</small>${u ? `<p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open collection ↗</a></p>` : ''}</div>`; }).join('')}</section>`;
}

function searchView(q) {
  setTitle('Search');
  const n = norm(q);
  if (!n) return '<h1>Search</h1><p class="muted">Type a name, place, year or word.</p>';
  const ppl = ids().filter(i => norm([P[i].name, (P[i].aka || []).join(' '), P[i].dates, P[i].story].join(' ')).includes(n)).sort(byName);
  const src = Object.keys(S).filter(k => norm([S[k].title, S[k].desc, S[k].reading, S[k].credit].join(' ')).includes(n));
  const pl = Object.keys(L).filter(k => norm(L[k][0] + L[k][1]).includes(n));
  return `<span class="kicker">Search</span><h1>“${esc(q)}”</h1>
  ${ppl.length ? `<h2>People</h2><div class="list">${ppl.map(i => personRow(i)).join('')}</div>` : ''}
  ${pl.length ? `<h2 style="margin-top:30px">Places</h2><div class="list">${pl.map(k => `<a class="entry" href="#/places/${k}"><span class="grow"><b>${esc(L[k][0])}</b><small>${esc(L[k][1])}</small></span></a>`).join('')}</div>` : ''}
  ${src.length ? `<h2 style="margin-top:30px">Records</h2><div class="list">${src.map(srcRow).join('')}</div>` : ''}
  ${!ppl.length && !src.length && !pl.length ? '<p class="muted">No matches. Try another spelling or a shorter word.</p>' : ''}`;
}
function aboutView() {
  setTitle('About');
  return `<article style="max-width:720px"><span class="kicker">About</span><h1>About this archive</h1><p class="story">${esc(SITE.privacy)}</p>
  <p>The records here come from family papers, contributed online trees and public archives. Every person and event cites its sources. A dashed box or a question mark marks a name or relationship that needs checking.</p>
  <p>If you recognise someone in a photograph or hold a record about these families, please get in touch with the family. Living relatives are shown by name and family link only.</p>
  <p><small>Fonts: DM Sans and Newsreader, SIL Open Font License. Map: Natural Earth via world-atlas.</small></p></article>`;
}
const notFound = () => '<h1>Not found</h1><p><a href="#/">Back to the start</a></p>';

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, ''), [path, qs] = h.split('?'), params = new URLSearchParams(qs || ''), [view, arg] = path.split('/');
  const map = { '': home, tree: () => treeView(arg, params), people: () => peopleView(params), person: () => personView(arg), records: () => recordsView(params), record: () => recordView(arg, params),
    stories: storiesView, story: () => storyView(arg), timeline: () => timelineView(params), places: () => placesView(arg), research: researchView, search: () => searchView(params.get('q') || ''), about: aboutView };
  app.innerHTML = (map[view] || notFound)();
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('sel', a.dataset.nav === view || (view === 'person' && a.dataset.nav === 'people') || (view === 'record' && a.dataset.nav === 'records') || (view === 'story' && a.dataset.nav === 'stories')));
  if (view === 'tree') setupFan(params);
  if (view === 'places') setupMap(arg).then(() => { if (arg) $('#placeDetail')?.scrollIntoView({ block: 'nearest' }); });
  if (!(view === 'record' && params.get('p'))) window.scrollTo(0, 0);
  const pf = $('#pf');
  if (pf) pf.oninput = () => { const n = norm(pf.value), f = params.get('f') || ''; $('#plist').innerHTML = ids().filter(i => (!f || P[i].family === f) && norm([P[i].name, (P[i].aka || []).join(' ')].join(' ')).includes(n)).sort(byName).map(i => personRow(i)).join('') || '<p class="muted">No matches.</p>'; };
  const v = $('#viewer'); if (v) v.querySelector('img').onclick = () => v.classList.toggle('zoom');
}
window.addEventListener('hashchange', route);
$('#searchForm').addEventListener('submit', e => { e.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent($('#q').value.trim()); });
load().catch(err => { app.innerHTML = '<h1>Could not load the archive</h1><p class="muted">' + esc(err.message) + '</p>'; });
