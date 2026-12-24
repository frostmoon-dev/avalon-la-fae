// Thistlewake: talking, catching lies, the journal, the map and the four endings.
{
const T = TW, $ = T.$ = id => document.getElementById(id), KEY = 'thistlewake.save.1';
const fresh = () => ({ lit: [], met: {}, heard: {}, shadow: {}, clue: {}, truth: {}, debt: {}, seen: [], nerve: 5, oil: 3, day: 1, hour: 8.2, falls: 0, pos: null, done: '', intro: false });
T.S = fresh();
T.load = () => { let d = null; try { d = window.claude?.hot?.data?.lit ? window.claude.hot.data : JSON.parse(localStorage.getItem(KEY)); } catch {} if (d && Array.isArray(d.lit)) { T.S = Object.assign(fresh(), d); return true; } return false; };
T.save = () => { const m = T.me; if (m && T.started) T.S.pos = [m.x, m.y, m.z].map(v => Math.round(v * 10) / 10); try { localStorage.setItem(KEY, JSON.stringify(T.S)); } catch {} };
T.wipe = () => { T.S = fresh(); try { localStorage.removeItem(KEY); } catch {} };
try { window.claude?.hot?.snapshot?.(() => T.S); } catch {}
const S = () => T.S; T.maxNerve = () => 5 + (S().debt.aunt || S().truth.aunt && S().kept?.aunt ? 2 : 0); T.maxOil = () => 3 + (S().debt.pell ? 1 : 0);
const truths = () => Object.keys(S().truth).length, el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };

let tt; T.toast = (s, sec = 2.8) => { const n = $('toast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => n.classList.remove('on'), sec * 1000); };
let pt; T.announce = (a, b) => { const n = $('place'); n.children[0].textContent = a; n.children[1].textContent = b; n.classList.add('on'); T.audio.play('place'); clearTimeout(pt); pt = setTimeout(() => n.classList.remove('on'), 4200); };
T.bossBar = (name, n) => { $('boss').hidden = !name; if (name) { $('boss').children[0].textContent = name; for (let i = 0; i < 3; i++) $('boss').children[i + 1].className = i < n ? '' : 'off'; } };
T.meters = () => { const s = S(), a = T.maxNerve(), b = T.maxOil(); $('nerve').innerHTML = Array.from({ length: a }, (_, i) => `<i class="${i < s.nerve ? '' : 'off'}"></i>`).join(''); $('nerve').ariaLabel = `Nerve ${s.nerve} of ${a}`; $('oil').innerHTML = Array.from({ length: b }, (_, i) => `<i style="--f:${Math.round(Math.max(0, Math.min(1, s.oil - i)) * 100)}%"></i>`).join(''); };
T.goal = () => {
  const s = S(), near = T.places.filter(p => !p.lit).sort((a, b) => dist(a) - dist(b))[0]; let a, b;
  if (!s.lit.length) { a = 'Follow the path up from the jetty'; b = 'Wake the lamp on the cliff at Dover'; }
  else if (near) { a = `Lamps awake: ${s.lit.length} of 8`; b = `Nearest dark lamp: ${near.name}, ${Math.round(dist(near))} paces`; if (!truths()) b += '. By lamplight, watch the fairies\u2019 shadows.'; }
  else if (s.done) { a = 'The island is yours to wander'; b = `Lies caught: ${truths()} of 10`; }
  else if (!s.truth.hollin) { a = 'All eight lamps are awake'; b = 'Ask the queen in Edinburgh why they were put out, or go home by the ferry at Dover'; }
  else { a = 'The chair must not stand empty'; b = truths() < 10 ? `Decide in Edinburgh, or at the ferry. Lies caught: ${truths()} of 10` : 'You know everyone\u2019s truth. Speak to the queen.'; }
  $('goalText').textContent = a; $('goalSub').textContent = b;
};
const dist = p => Math.hypot(p.x - T.me.x, p.z - T.me.z);

// ---- conversation
let who = null; T.talking = () => !!who; T.talkingTo = () => who;
const show = (text, opts, art) => { $('tText').textContent = text; $('tShadow').hidden = !art; if (art) { const c = $('tShadow').firstElementChild.getContext('2d'); c.clearRect(0, 0, 256, 256); c.drawImage(art, 0, 0); } const box = $('tOpts'); box.replaceChildren(); opts.forEach(([label, fn, cls], i) => { const b = el('button', '', cls); b.append(el('b', String(i + 1)), label); b.onclick = fn; box.append(b); }); $('talk').scrollTop = 0; };
T.pick = n => $('tOpts').children[n]?.click();
const open = (name, title) => { $('tName').replaceChildren(name, el('span', title)); $('talk').hidden = false; $('hud').style.visibility = 'hidden'; document.exitPointerLock?.(); };
T.closeTalk = () => { who = null; $('talk').hidden = true; $('hud').style.visibility = ''; T.save(); T.goal(); };
const say = p => T.audio.play('talk', p.pitch);
T.talk = p => { who = p; const s = S(), first = !s.met[p.id]; s.met[p.id] = 1; s.heard[p.id] ||= []; open(p.name, p.title); say(p); T.look(p); menu(p, s.truth[p.id] ? p.after : first ? p.greet : 'You again. Well? What is it now?'.replace('You again', ['You again', 'Back so soon', 'Ah'][Math.floor(Math.random() * 3)])); };
const menu = (p, text, art) => {
  const s = S(), o = [], known = s.truth[p.id], back = (t, a) => { say(p); menu(p, t, a); };
  if (p.queen && !s.done && T.places.every(l => l.lit) && known) { if (truths() === 10) o.push(['Offer the chair to the one outside', () => ending('table'), 'key']); o.push(['Take the chair from her', () => confirm(p, 'Sit down, then. You should know that it is not a loan. Nobody will come and relieve you.', 'Sit down', () => ending('chair'))]); }
  if (p.queen && known && truths() < 10 && T.places.every(l => l.lit)) o.push(['Is there no other way?', () => back(`There may be. I have never asked the others, because I never knew which of them to believe. There are ten of us who lie to you, visitor. You have caught ${truths()}. Come back when you know us all.`)]);
  p.topics.forEach(([q, a], i) => { if (!s.heard[p.id].includes(i)) o.push([q, () => { s.heard[p.id].push(i); back(a); }]); });
  if (!known) {
    o.push(['Tell me three things about yourself', () => { s.heard[p.id].includes(9) || s.heard[p.id].push(9); back('Three things, as is polite.\n' + p.claims.map(c => '\u201C' + c + '\u201D').join('\n')); }]);
    if (p.lamp.lit) o.push(['Look at the shadow', () => { const n = !s.shadow[p.id]; s.shadow[p.id] = 1; if (n) T.audio.play('clue'); menu(p, p.shadow + '\n' + p.shadowHint, p.art); }]);
    if (s.clue[p.id]) o.push([`Show: ${p.clue.name}`, () => back(['Where did you get that?', 'Put that away. Please.', 'Oh. I see. You have been walking.'][p.name.length % 3])]);
    if (s.heard[p.id].includes(9)) o.push(['One of those was a lie. I know which.', () => accuse(p), 'key']);
    if (p.bargain && !s.debt[p.id]) o.push([p.bargain.offerLabel || 'Is there something you want from me?', () => { say(p); show(p.bargain.ask + '\nIt would only cost you something small.', [['Agree', () => { s.debt[p.id] = 1; if (p.id === 'aunt') s.nerve += 2; if (p.id === 'pell') s.oil += 1; if (p.id === 'tam') T.wilds.forEach(w => w.known = true); T.meters(); T.toast(p.bargain.gain + ' You feel a little less like yourself.', 5); back(p.bargain.yes); }, 'deal'], ['No, thank you', () => back('Suit yourself. The offer stands. Offers do, here.')]]); }, 'deal']);
  } else if (!s.heard[p.id].includes(8)) o.push(['Tell me again what you were hiding', () => { back(p.truth); }]);
  o.push([known ? 'Goodbye' : 'Leave', T.closeTalk]); show(text, o.slice(0, 9), art);
};
const confirm = (p, text, yes, fn) => { say(p); show(text, [[yes, fn, 'key'], ['Not yet', () => menu(p, 'Wise. Or slow. They look alike from here.')]]); };
const accuse = p => { say(p); show('Go on, then. Which one? Be sure. It is very rude to be wrong.', [...p.claims.map((c, i) => ['\u201C' + c + '\u201D', () => i === p.lie ? right(p) : wrong(p)]), ['I am not sure yet', () => menu(p, 'Then look harder. We leave the truth lying about all over the place.')]]); };
const wrong = p => { T.audio.play('wrong'); T.closeTalk(); T.hurt(2, p.body.position, p.name); T.toast(`${p.name} was telling the truth about that. It costs you two nerve. Look for a shadow or a clue first.`, 6); };
const reveal = p => { const s = S(); s.truth[p.id] = 1; const owed = s.debt[p.id]; if (owed && p.id === 'aunt') (s.kept ||= {}).aunt = 1; T.audio.play('truth'); who = p; open(p.name, p.title); T.look(p); s.nerve = T.maxNerve(); T.meters();
  menu(p, p.truth + (owed ? '\nWhat you lent is given back. You feel like yourself again.' : '')); T.save(); };
const right = p => { if (p.knight && !S().truth[p.id]) { say(p); show(['You have said it aloud. Then I have to stop you saying it twice.', 'That word does not leave this place. Defend yourself, visitor.'][p.name.length % 2], [['Raise your lantern', () => { T.closeTalk(); T.danger.startDuel(p, () => setTimeout(() => reveal(p), 900)); }, 'key'], ['Step back', T.closeTalk]]); } else reveal(p); };

// ---- lamps, clues, ferry
T.wake = p => { const s = S(); if (p.lit) { who = p; open(`The lamp at ${p.name}`, p.sub); show(p.line, [['Rest until morning', () => rest(8)], ['Wait for dusk', () => rest(18.8)], ['Walk on', T.closeTalk]]); return; }
  T.lightLamp(p); s.lit.push(p.id); s.nerve = T.maxNerve(); s.oil = T.maxOil(); T.audio.play('lamp'); T.shake(.25); T.meters(); who = p; open(`The lamp at ${p.name}`, 'Awake'); show('There are words cut into the stone, warm now.\n\u201C' + p.line + '\u201D' + (s.lit.length === 1 ? '\nFairies cast their true shadows by lamplight. Snuffs will not step into it.' : s.lit.length === 8 ? '\nFar off, in the high house at Edinburgh, somebody has just looked up from a ledger.' : ''), [['Walk on', T.closeTalk]]); T.save(); };
const rest = h => T.fade(() => { const s = S(); if (h <= s.hour) s.day++; s.hour = h; s.nerve = T.maxNerve(); s.oil = T.maxOil(); T.danger.clear(); T.meters(); T.closeTalk(); });
T.takeClue = p => { const s = S(); s.clue[p.id] = 1; p.clue.mesh.visible = false; T.audio.play('clue'); who = p.clue; open(p.clue.name, 'Found'); show(p.clue.text, [['Keep it', T.closeTalk]]); T.save(); };
T.ferry = () => { const s = S(); who = 1; open('The ferry', 'One sail, no crew'); if (!T.places.every(p => p.lit)) { show(`The boat will not move. A slate hangs from the mast: "No sailing until eight lamps show the rocks." You have woken ${s.lit.length}.`, [['Step back', T.closeTalk]]); return; }
  show('The sail fills, though there is no wind. A ledger lies open on the bench, waiting for a name.', [['Write your name and go home', () => ending(s.debt.tam && !s.truth.tam ? 'hare' : 'home'), 'key'], ['Stay a while', T.closeTalk]]); };

const END = {
  hare: ['The hare\u2019s passage', 'You reach for your name and it is not there. You remember lending it to somebody. He had such an honest hat.', 'Tam Tansy steps past you onto the boat with a suitcase, signs the ledger in your handwriting, and does not look back until he is quite far out. Then he waves. He is wearing your coat.', 'There is a new figure on the hill west of London, cut in white chalk. It is walking. On some mornings it is facing the other way.'],
  home: ['Home by lamplight', 'You write your name. It takes a moment to remember how it is spelled, and then it is yours.', 'Eight lights stand along the coast as the island goes down behind you, and for a while you can count them. In the high house the queen is still sitting. On the northern shore somebody is still waiting to be asked in.', 'Your coat never quite dries. On evenings when you leave a lamp in the window, your shadow looks a little better than you do.'],
  chair: ['The chair', 'It is warmer than it looks. The queen stands up, for the first time in four hundred years, and is mostly surprised by how tall she is not. She says thank you. She has forgotten how, and gets it right the second time.', 'The ledger is open at a clean page. You write the date, and the names of the lamps, and under "necessary" you leave a blank.', 'The Night comes to the window at midnight, as it does. You look at each other. Neither of you says anything. There will be plenty of time.'],
  table: ['A place at the table', 'You tell them all to come, and because you know the truth of each of them, they do. The knights walk without their weapons. The old lamplighter brings his pole. Aunt Oakapple brings an oak, which came by itself.', 'The queen gets up. It takes a while. She puts her hand on the back of the chair and says to the dark in the doorway, in a voice with hardly any name left in it: "I am sorry. We should have asked. Will you sit down?"', 'And the Night, which has been standing for four hundred years, sits down. All across the island the Snuffs take off their iron hats, and are people, and are cold, and are brought inside.', 'It still gets dark on the island. It is only evening now. There are fifteen places at the table, and somebody has set a sixteenth, in case you come back.']
};
const ending = id => T.fade(() => { const s = S(); T.closeTalk(); s.done = id; T.danger.clear(); const [h, ...ps] = END[id]; T.paused = true; $('end').hidden = false; $('end').querySelector('h1').textContent = h; $('endText').replaceChildren(...ps.map(p => el('p', p))); $('endStats').innerHTML = [['Lies caught', `${truths()} of 10`], ['Days on the island', s.day], ['Times the night caught you', s.falls], ['Endings', 'There are four. This is one.']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); T.audio.play('truth'); T.save(); $('endGo').focus(); });
$('endGo').onclick = () => { $('end').hidden = true; T.paused = false; if (S().done !== 'table') S().done = ''; T.goal(); T.save(); };

// ---- journal and map
T.sheet = id => { const was = !$(id).hidden; for (const s of ['map', 'book']) $(s).hidden = true; T.paused = false; if (was || who) return; $(id).hidden = false; T.paused = true; document.exitPointerLock?.(); id === 'map' ? drawMap() : drawBook(); $(id).querySelector('.close').focus(); };
document.querySelectorAll('.close').forEach(b => b.onclick = () => T.sheet(b.parentNode.id));
const drawBook = () => { const s = S(), L = T.people.filter(p => s.met[p.id] || s.clue[p.id]); $('bookBody').replaceChildren(...(L.length ? L : [null]).map(p => { if (!p) return el('p', 'Nothing yet. You have only just arrived.'); const a = el('article'), d = el('div'); if (s.shadow[p.id]) { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(p.art, 0, 0); a.append(c); } else a.append(el('div', '', 'none')); a.append(d);
  const met = s.met[p.id]; d.append(el('h3', met ? p.name : 'Someone you have not met'), el('p', met ? `${p.title}, ${p.lamp.name}` : 'You are carrying something of theirs.', 'q'));
  if (s.truth[p.id]) { d.append(el('p', `The lie: \u201C${p.claims[p.lie]}\u201D`, 'true')); } else { if (s.heard[p.id]?.includes(9)) p.claims.forEach(c => d.append(el('p', '\u201C' + c + '\u201D'))); }
  if (s.shadow[p.id]) d.append(el('p', `Shadow: ${p.shadow} ${s.clue[p.id] ? '' : p.shadowHint}`, 'q')); if (s.clue[p.id]) d.append(el('p', `${p.clue.name}: ${p.clue.text}`)); if (s.debt[p.id] && !s.truth[p.id]) d.append(el('p', 'You owe them something. The Snuffs seem to know.', 'true')); return a; })); };
let painted, drawnMap = false; T.picture('art/map.webp', () => { drawnMap = T.mapReady = true; $('mapWrap').classList.add('drawn'); }); // the drawn map covers x -817 to 817 and z -1120 to 1060
const pct = (x, z) => drawnMap ? [(x + 817.5) / 16.35 + '%', (z + 1120) / 21.8 + '%'] : [((x - T.X0) / (T.NX * T.CELL) * 100) + '%', ((z - T.Z0) / (T.NZ * T.CELL) * 100) + '%'];
const drawMap = () => {
  if (!painted) { painted = 1; const c = $('mapC').getContext('2d'), im = c.createImageData(T.NX, T.NZ), H = T.H; for (let k = 0; k < H.length; k++) { const h = H[k], sh = T.clamp(1 + (h - (H[k + T.NX + 1] ?? h)) * .055, .6, 1.4); let r, g, b; if (h < 0) { const q = h > -1.6 ? .55 : Math.sin(h * 2.1) > .8 ? .2 : 0; r = 27 + q * 120; g = 49 + q * 120; b = 64 + q * 110; } else { const t = Math.min(1, h / 80); r = (214 - t * 60) * sh; g = (222 - t * 100) * sh; b = (196 - t * 30) * sh; if (T.RD[k] < 3) { r = 190; g = 92; b = 74; } } im.data.set([r, g, b, 255], k * 4); } c.putImageData(im, 0, 0); }
  const s = S(), box = $('mapPins'); box.replaceChildren(); $('mapList').replaceChildren(); const at = (n, x, z) => { [n.style.left, n.style.top] = pct(x, z); box.append(n); return n; };
  for (const p of T.places) { const go = () => { if (T.danger.duel || T.danger.hunted > 0) { T.sheet('map'); T.toast('Not while you are being hunted.'); return; } T.fade(() => { T.sheet('map'); const q = T.free(p.x + 2.6, p.z + 2.6); T.teleport(q.x, q.z); }); }; const b = el('button', '', p.lit ? 'lit' : ''); b.append(el('i')); b.ariaLabel = p.name; b.disabled = !p.lit; b.onclick = go; at(b, p.x, p.z); at(el('span', p.name), p.x, p.z);
    const li = el('li'), q = el('button', p.name); q.append(el('span', p.lit ? 'Travel' : 'Dark')); q.disabled = !p.lit; q.onclick = go; li.append(q); $('mapList').append(li); }
  for (const w of T.wilds) if (w.known || s.seen.includes(w.name) || s.debt.tam) { const n = at(el('span', w.name, 'wild'), w.x, w.z); if (T.places.some(p => Math.abs(p.z + 45 - w.z) < 60 && p.x > w.x && p.x - w.x < 220)) n.style.transform = 'translate(-88%,-50%)'; }
  const m = at(el('div', '', 'me'), T.me.x, T.me.z); m.style.setProperty('--r', (180 - T.facing() * 57.3) + 'deg');
};
}
