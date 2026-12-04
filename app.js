'use strict';
// Rymdresan – the content. core.js (stations, stars, sound, result) is Skolappar's engine and stays as it is.
// Five stations and a final quiz. Every round: tasks drawn from a bank, an explanation after every answer,
// a missed task comes back once at the end (not scored), a result and a line "Det här kan du nu".

const LEARN = {
  skala: 'Det här kan du nu: beskriva hur solsystemet är uppbyggt och hur stora avstånden är – det mesta är tom rymd (FY.7-9.1.1).',
  ljus: 'Det här kan du nu: använda ljusår och tal i grundpotensform för universums avstånd, från månen till andra galaxer (FY.7-9.1.1, MA.7-9.1.3).',
  banor: 'Det här kan du nu: förklara hur gravitationen och farten tillsammans ger en bana – och skilja på massa och tyngd (FY.7-9.1.9).',
  stjarna: 'Det här kan du nu: beskriva hur stjärnor föds, lever och dör, och varför massan avgör slutet (FY.7-9.1.1).',
  manen: 'Det här kan du nu: förklara månens faser med solljus som reflekteras och var månen står i sin bana (FY.7-9.1.6).',
  quiz: 'Det här kan du nu: använda begreppen om universums uppbyggnad och utveckling, och känna igen vanliga missuppfattningar (FY.7-9.1.1).',
};

// a question to talk about together after each station (projected in class: think, pair, share)
const TALK = {
  skala: 'Om solen var en fotboll vid skolan skulle Neptunus ligga ungefär 700 m bort. Varför ritas solsystemet nästan aldrig i rätt skala i böcker – och vad blir fel i bilden då?',
  ljus: 'Vi ser Andromedagalaxen som den var för 2,5 miljoner år sedan. Kan vi någonsin veta hur universum ser ut just nu? Vad tycker du – och varför?',
  banor: 'Tusentals satelliter kretsar runt jorden och trasiga delar blir kvar i banorna som rymdskrot. Vem borde ta ansvar för att städa? Vad tycker du – och varför?',
  stjarna: 'Kolet och syret i din kropp har bildats inne i stjärnor. Ändrar det hur du ser på dig själv eller på rymden?',
  manen: 'Många vuxna tror att jordens skugga ger månens faser. Hur skulle du med en lampa och en boll visa en kompis att det inte stämmer?',
  quiz: 'Om vi hittade bakterier på en annan planet – borde vi få landa där och ta prover, eller lämna den orörd? Vad tycker du – och varför?',
};
// mastery: a station is "klar" with at most one miss on the first try (5 of 6, 7 of 8)
const MAX = { skala: 6, ljus: 6, banor: 6, stjarna: 6, manen: 6, quiz: 8 };
const needed = (sid) => MAX[sid] - 1;
function showMastery() {
  const best = G.store.get('stars', {});
  for (const sid of Object.keys(MAX)) {
    const btn = document.querySelector(`.station[data-go="${sid}"]`); if (!btn) continue;
    let tag = btn.querySelector('.klar'); if (!tag) { tag = document.createElement('em'); tag.className = 'klar'; btn.append(tag); }
    const ok = (best[sid] || 0) >= needed(sid); tag.textContent = ok ? '✔ Klar' : ''; tag.hidden = !ok;
    btn.setAttribute('aria-label', `${btn.querySelector('b').textContent}${ok ? ', klar' : ''}`);
  }
}

const G = game({ id: 'rymdresan', stations: [
  { id: 'skala', max: 6, start: startSkala },
  { id: 'ljus', max: 6, start: startLjus },
  { id: 'banor', max: 6, start: startBanor },
  { id: 'stjarna', max: 6, start: startStjarna },
  { id: 'manen', max: 6, start: startManen },
  { id: 'quiz', max: 8, start: startQuiz },
] });
const { feedback, finish } = G;
showMastery();
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
const dec = (n, d = 1) => fmt(n, d);
const pow = (e) => `10<sup>${e}</sup>`;
const SVGNS = 'http://www.w3.org/2000/svg';
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// a point in an svg's own coordinates
function svgPoint(svg, ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }

// ---------- the round: tasks one by one, feedback, a missed task comes back once, a result ----------
function round(sid, tasks) {
  const play = $(sid + '-play'); const res = $(sid + '-res'); const fb = $(sid + '-fb'); const next = $(sid + '-next');
  play.hidden = false; res.innerHTML = '';
  const queue = [...tasks]; const scored = tasks.filter((t) => !t.free).length; const marks = [];
  let i = 0; let got = 0; let again = 0; let alive = true;
  G.cleanups.push(() => { alive = false; });
  const draw = () => {
    const t = queue[i]; const n = queue.slice(0, i + 1).filter((q) => !q.free && !q.again).length;
    let streak = 0; for (let k = Math.min(i, marks.length - 1); k >= 0; k--) { if (queue[k].free || marks[k] == null) continue; if (marks[k] === true) streak++; else break; }
    $(sid + '-count').textContent = (t.free ? 'utforska' : t.again ? 'en gång till' : `${n}/${scored}`) + (streak >= 2 ? ` · ${streak} rätt i rad` : '');
    $(sid + '-dots').innerHTML = queue.map((q, k) => {
      const m = marks[k]; const cls = m === true ? 'ok' : m === false ? 'no' : k === i ? 'now' : '';
      return `<span class="dot ${cls}${q.free ? ' free' : ''}${q.again ? ' again' : ''}">${m === true ? '✔' : m === false ? '✘' : ''}</span>`;
    }).join('');
    $(sid + '-dots').setAttribute('aria-label', `Uppgift ${Math.min(i + 1, queue.length)} av ${queue.length}`);
  };
  const show = () => {
    const t = queue[i]; fb.textContent = ''; fb.className = 'feedback'; next.hidden = true;
    window.scrollTo(0, 0); $(sid + '-task').innerHTML = t.text; const stage = $(sid + '-stage'); stage.innerHTML = ''; draw();
    t.show(stage, { answer, skip: () => { marks[i] = null; i++; show(); } });
  };
  function answer(ok, html) {
    if (!alive || marks[i] !== undefined) return;
    const t = queue[i]; marks[i] = ok;
    if (ok && !t.again) got++;
    if (!ok) G.sk('hint');
    feedback(fb, ok, `<b>${ok ? '✔ Rätt!' : '✘ Inte riktigt.'}</b> ${html}`);
    if (!ok && !t.again && t.retry && again < 2) { again++; queue.push({ ...t.retry(), again: true }); }
    next.hidden = false; next.textContent = i < queue.length - 1 ? 'Nästa' : 'Se resultatet'; draw();
    setTimeout(() => next.scrollIntoView?.({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }), 30);
  }
  next.onclick = () => { i++; if (i < queue.length) show(); else end(); };
  function end() {
    play.hidden = true; $(sid + '-count').textContent = '';
    const tail = got === scored ? 'rätt på första försöket – full pott!' : got >= scored * 0.7 ? 'rätt på första försöket. Snyggt!' : 'rätt på första försöket. Kör igen – uppgifterna blandas.';
    const klar = got >= needed(sid);
    const goal = klar ? `<p class="goal ok">✔ Stationen är klar: minst ${needed(sid)} av ${scored} rätt på första försöket.</p>`
      : `<p class="goal">Stationen blir klar med minst ${needed(sid)} av ${scored} rätt på första försöket.</p>`;
    finish(sid, got, scored, res, `${tail}${goal}<p class="learn">${LEARN[sid]}</p><p class="talk"><b>Prata om i klassen:</b> ${TALK[sid]}</p>`);
    showMastery();
  }
  show();
}

// the typical misconception behind a wrong answer, keyed by the answer's text: explains THIS mistake
const MISS = {
  'Jordens skugga täcker olika mycket av månen': 'du tänkte nog på jordens skugga – den vanligaste förklaringen, men den stämmer inte. Vid halvmåne står månen i rät vinkel mot solen, och jordens skugga pekar rakt bort från solen: den når inte månen alls. Skuggan träffar månen bara vid en månförmörkelse, och då är det fullmåne.',
  'Månen lyser själv olika starkt': 'månen lyser inte själv. Den är en sten som reflekterar solljus.',
  'Månen lyser själv som en stjärna': 'månen har ingen egen ljuskälla. Den är en sten som reflekterar solljus – därför ser vi bara den del som solen lyser på.',
  'Fullmåne': 'vid fullmåne står jorden mellan solen och månen. Då kan det bli månförmörkelse – inte solförmörkelse.',
  'Den vänstra sidan är ljus': 'det är tvärtom. Från Sverige växer månen från höger och avtar från höger: ljust till vänster betyder att den avtar.',
  'Ingenting': 'solen lyser alltid upp halva månen, precis som halva jorden alltid har dag. Vid nymåne är den ljusa halvan bara vänd bort från oss.',
  'Jorden är närmare solen på sommaren': 'avståndet till solen ändras bara några procent under året, och jorden är närmast solen i januari – mitt i vår vinter. Samtidigt är det sommar i Australien.',
  'Det finns ingen gravitation i rymden': 'gravitationen når hur långt som helst – den blir bara svagare med avståndet. Utan den skulle månen fortsätta rakt ut i rymden.',
  'Det finns ingen gravitation 400 km upp': '400 km är nära i rymden: jordens radie är 6 400 km. Gravitationen där är nästan lika stark som vid marken.',
  'Den blir hälften': 'gravitationen avtar inte i samma takt som avståndet växer, utan med kvadraten på avståndet: 2 gånger längre bort ger 2 · 2 = 4 gånger svagare.',
  'En tid: ett år i rymden': 'ordet "år" lurar. Ett ljusår är hur långt ljuset hinner på ett år – en sträcka, som en kilometer.',
  'Ljusets fart': 'ljusets fart är 300 000 km/s. Ett ljusår är sträckan ljuset hinner med den farten på ett år.',
  'Centrum ligger 26 000 km bort': 'ett ljusår är inte en kilometer. 26 000 ljusår är ungefär 2,5·10<sup>17</sup> km.',
  'Den brinner som en jättelik brasa': 'eld kräver syre, och en brasa stor som solen hade brunnit ut för länge sedan. Fusion ger miljontals gånger mer energi per kilo bränsle än förbränning.',
  'Fission: urankärnor klyvs': 'fission används i kärnkraftverk på jorden. Solen består nästan bara av väte och helium – där slås lätta kärnor ihop (fusion).',
  'Vid Big Bang': 'Big Bang gav nästan bara väte och helium. Allt tyngre, också guld, har bildats senare.',
  'Proxima Centauri': 'Proxima Centauri är närmast efter solen. Men solen är också en stjärna – och den är närmast.',
  'Som ett svart hål': 'ett svart hål kan bara bli kvar efter en stjärna som är många gånger tyngre än solen. Solen är för lätt.',
  'Den exploderar som en supernova': 'bara stjärnor med mer än ungefär 8 gånger solens massa exploderar. Solen är för lätt.',
  'Som en neutronstjärna': 'neutronstjärnor blir kvar efter supernovor, och solen är för lätt för att explodera.',
  '0 kg': 'att sväva är inte att sakna massa. Du består av lika mycket materia var du än är – massan blir aldrig 0 kg.',
  'Ungefär 8 kg': 'du delade nog med 6. Det gäller tyngden: på månen är tyngden ungefär en sjättedel. Massan ändras inte.',
  'Ungefär 300 000 km/s': 'det är ljusets fart – ingen raket kommer i närheten av den.',
  'Ungefär 340 m/s': 'det är ljudets fart i luft – långt ifrån nog för att lämna jorden.',
  'Längre – den har ju mer bränsle': 'det är den vanligaste gissningen! Mer bränsle har den, men den bränner det mycket, mycket fortare.',
  'Den kommer aldrig att dö': 'alla stjärnor gör slut på sitt bränsle till slut. Solen har ungefär 5 miljarder år kvar.',
  'Nyss, på en bråkdel av en sekund': 'ljuset är snabbt men inte oändligt snabbt. 150 miljoner km tar drygt 8 minuter även för ljus.',
  'För 4 200 år sedan': 'ett ljusår är sträckan ljuset går på ett år, så 4,2 ljusår bort betyder 4,2 år – inte tusentals.',
};

// one try: answers[0] is right; every button shows ✔ or ✘ afterwards
function pickTask(text, answers, why, extra = {}) {
  return { text, ...extra, show(stage, { answer }) {
    const box = document.createElement('div'); box.className = 'choices'; stage.append(box);
    if (extra.figure) box.insertAdjacentHTML('beforebegin', extra.figure);
    for (const a of shuffle(answers)) {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = a; b.dataset.right = a === answers[0] ? '1' : '';
      b.onclick = () => {
        if (box.dataset.done) return; box.dataset.done = '1';
        const ok = a === answers[0];
        for (const c of box.children) { c.disabled = true; if (c.dataset.right) c.classList.add('right'); }
        if (!ok) b.classList.add('wrong');
        const base = typeof why === 'function' ? why(ok) : why;
        const miss = ok ? '' : (extra.miss?.[a] || MISS[a] || '');
        answer(ok, miss ? `<span class="miss"><b>Ditt svar:</b> ${miss}</span> <span class="why"><b>Så här är det:</b> ${base}</span>` : base);
      };
      box.append(b);
    }
  } };
}

// tap the cards in the right order into the numbered slots; a wrong tap counts as a miss
function orderTask(text, items, why, { distractor, prompt } = {}) {
  return { text, show(stage, { answer }) {
    stage.insertAdjacentHTML('beforeend', `<ol class="slots">${items.map((_, k) => `<li class="slot"><span class="n">${k + 1}</span><span class="t"></span></li>`).join('')}</ol>
      ${prompt ? `<p class="ask">${prompt}</p>` : ''}<div class="steps"></div>`);
    const slots = stage.querySelectorAll('.slot'); const box = stage.querySelector('.steps');
    let k = 0; let missed = 0; let done = false;
    for (const it of shuffle([...items, ...(distractor ? [distractor] : [])])) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'step'; b.innerHTML = it;
      b.onclick = () => {
        if (done || b.dataset.out) return;
        if (it === items[k]) {
          slots[k].classList.add('filled'); slots[k].querySelector('.t').innerHTML = it; b.classList.add('used'); k++; G.tone(520 + k * 60, 0.08, 0.1);
          if (k === items.length) { done = true; box.querySelectorAll('.step').forEach((s) => { s.disabled = true; }); answer(missed === 0, why); }
        } else {
          missed++; G.wrong(); b.classList.add('bad', 'shake'); setTimeout(() => b.classList.remove('shake'), 400);
          if (it === distractor) b.dataset.out = '1'; else setTimeout(() => b.classList.remove('bad'), 900);
        }
      };
      box.append(b);
    }
  } };
}

// ================= Station 1: the solar system to scale =================
const PLANETS = [ // name, distance from the sun in AU (rounded), colour
  ['Merkurius', 0.39, '#9a8f86'], ['Venus', 0.72, '#d9b36b'], ['Jorden', 1, '#3f7fd0'], ['Mars', 1.52, '#c4512a'],
  ['Jupiter', 5.2, '#d9a066'], ['Saturnus', 9.58, '#e3c77f'], ['Uranus', 19.2, '#7cc7d6'], ['Neptunus', 30.1, '#3e63c9'],
];
const DRAG = [ // what is placed on the line: name, AU, colour, tolerance
  ['Mars', 1.52, '#c4512a', 0.7], ['asteroidbältet', 2.7, '#8b7d6b', 0.9], ['Jupiter', 5.2, '#d9a066', 1.4],
  ['Saturnus', 9.58, '#e3c77f', 2], ['Uranus', 19.2, '#7cc7d6', 3.5], ['Neptunus', 30.1, '#3e63c9', 4.5],
];
const AU_MAX = 32;
const minutes = (m) => m < 10 ? `${dec(m, 1)} min` : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`;
const metres = (m) => m < 10 ? `${dec(m, 1)} m` : m < 100 ? `${Math.round(m)} m` : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${dec(m / 1000, 1)} km`;

function scaleLine(stage, placed, { draggable, start = 16, onMove } = {}) {
  const X = (au) => 60 + au / AU_MAX * 900;
  const ticks = [0, 5, 10, 15, 20, 25, 30].map((a) => `<path d="M${X(a)} 150v16" stroke="#7d86b8" stroke-width="3"/>${a ? '' : '<!--'}<text x="${X(a)}" y="204" class="ax" text-anchor="middle">${a}</text>${a ? '' : '-->'}`).join('');
  const dots = placed.map(([n, au, c], k) => { const y = [122, 94, 66][k % 3]; const x = Math.max(70, X(au));
    return `<g><circle cx="${X(au)}" cy="150" r="11" fill="${c}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y}" class="lbl small" text-anchor="${X(au) < 120 ? 'start' : 'middle'}">${n}</text><path d="M${X(au)} ${y + 6}V137" stroke="#7d86b8" stroke-width="2"/></g>`; }).join('');
  stage.insertAdjacentHTML('beforeend', `<div class="lineview"><svg viewBox="0 0 1000 220" role="slider" tabindex="0" aria-label="Avstånd från solen i AE" aria-valuemin="0" aria-valuemax="${AU_MAX}">
    <rect x="0" y="0" width="1000" height="220" rx="24" fill="#1c2250"/>
    <circle cx="20" cy="150" r="46" fill="#f2b632"/><text x="6" y="206" class="lbl small">Solen</text>
    <path d="M${X(0)} 150H${X(AU_MAX)}" stroke="#7d86b8" stroke-width="4"/>${ticks}<text x="975" y="204" class="ax" text-anchor="end">AE</text>${dots}
    <g class="handle" ${draggable ? '' : 'style="display:none"'}><path d="M0 150V60" stroke="#ff9a52" stroke-width="5"/><circle cx="0" cy="150" r="16" fill="#ff9a52" stroke="#fff" stroke-width="4"/><path d="M-14 52h28l-14 18z" fill="#ff9a52"/></g>
  </svg></div><p class="readout" ${draggable ? '' : 'hidden'}></p>`);
  const svg = stage.querySelector('.lineview svg'); const handle = svg.querySelector('.handle'); const out = stage.querySelector('.readout');
  let au = start; let locked = !draggable;
  const set = (v) => { au = Math.max(0, Math.min(AU_MAX, v)); handle.setAttribute('transform', `translate(${X(au)} 0)`); svg.setAttribute('aria-valuenow', dec(au)); out.innerHTML = `Din markering: <b>${dec(au, 1)} AE</b> från solen ≈ ${fmt(au * 150 >= 1000 ? Math.round(au * 15) * 10 : Math.round(au * 150))} miljoner km`; onMove?.(au); };
  set(start);
  if (draggable) {
    const at = (ev) => set((svgPoint(svg, ev).x - 60) / 900 * AU_MAX);
    svg.addEventListener('pointerdown', (ev) => { if (locked) return; svg.setPointerCapture(ev.pointerId); at(ev); });
    svg.addEventListener('pointermove', (ev) => { if (!locked && svg.hasPointerCapture(ev.pointerId)) at(ev); });
    svg.addEventListener('keydown', (ev) => { if (locked) return; const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[ev.key]; if (d) { ev.preventDefault(); set(au + d); } });
  }
  return { get: () => au, lock() { locked = true; svg.classList.add('locked'); },
    mark(name, a, c) { svg.insertAdjacentHTML('beforeend', `<g><circle cx="${X(a)}" cy="150" r="13" fill="${c}" stroke="#fff" stroke-width="3"/><text x="${X(a) > 640 ? 975 : Math.max(80, X(a))}" y="44" class="lbl light" text-anchor="${X(a) > 640 ? 'end' : 'middle'}">✔ ${name}: ${dec(a, a < 10 ? 1 : 0)} AE</text><path d="M${X(a)} 54V137" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/></g>`); } };
}

function startSkala() {
  const placed = [['Jorden', 1, '#3f7fd0']];
  const dragTask = ([name, au, c, tol]) => ({ text: `Dra markören dit <b>${name}</b> ligger. Jorden ligger 1 AE från solen (1 AE = 150 miljoner km).`,
    retry: () => dragTask([name, au, c, tol]),
    show(stage, { answer }) {
      const line = scaleLine(stage, placed, { draggable: true, start: 16 });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'primary check'; b.textContent = 'Kolla'; stage.append(b);
      b.onclick = () => {
        b.disabled = true; line.lock(); const you = line.get(); const ok = Math.abs(you - au) <= tol; line.mark(name, au, c);
        if (!placed.some((p) => p[0] === name)) placed.push([name, au, c]);
        const rule = 'Tumregel: de fyra stenplaneterna ryms inom 1,5 AE. Sedan ungefär fördubblas avståndet för varje planet: Jupiter 5, Saturnus 10, Uranus 19, Neptunus 30 AE.';
        answer(ok, ok ? `${name} ligger ${dec(au, au < 10 ? 1 : 0)} AE från solen – ${dec(au, au < 10 ? 1 : 0)} gånger jordens avstånd. Du satte ${dec(you, 1)} AE.`
          : `${name} ligger ${dec(au, au < 10 ? 1 : 0)} AE från solen, du satte ${dec(you, 1)} AE. ${rule}`);
      };
    } });
  const lightTask = ([name, au]) => {
    const m = 8.3 * au;
    const wrong = [m / 8.3 * 1, m * 10, m / 10].map(minutes);
    const right = minutes(m);
    const opts = [right, ...wrong.filter((w) => w !== right)].slice(0, 4);
    const miss = { [wrong[0]]: 'du tog avståndet i AE som minuter. Men varje AE tar 8,3 minuter för ljuset – multiplicera med 8,3.',
      [wrong[1]]: 'det blev tio gånger för mycket – kolla decimalen när du multiplicerar.', [wrong[2]]: 'det blev tio gånger för lite – kolla decimalen när du multiplicerar.' };
    return pickTask(`Ljuset från solen når jorden på 8,3 minuter. Hur lång tid tar ljuset till <b>${name}</b>, ${dec(au, au < 10 ? 2 : 1)} AE från solen?`, opts,
      `Avståndet är ${dec(au, au < 10 ? 2 : 1)} gånger jordens, så tiden blir ${dec(au, au < 10 ? 2 : 1)} × 8,3 min ≈ ${right}. Ljuset går lika fort hela vägen: 300 000 km/s.`,
      { retry: () => lightTask([name, au]), miss });
  };
  const ballTask = ([name, au]) => {
    const d = 23.6 * au; const right = '≈ ' + metres(d);
    const opts = [right, ...[d / 10, d * 10, d / 100].map((x) => '≈ ' + metres(x))].filter((v, k, a) => a.indexOf(v) === k).slice(0, 4);
    return pickTask(`Tänk dig solen som en fotboll, 22 cm bred. Då är jorden ett pepparkorn, 2 mm. Hur långt från fotbollen ligger <b>${name}</b>?`, opts,
      `I den skalan är 1 AE ungefär 24 m. ${name} ligger ${dec(au, au < 10 ? 2 : 1)} AE ut: ${dec(au, au < 10 ? 2 : 1)} × 24 m ${right.replace('≈', '≈')}. Nästan allt i solsystemet är tom rymd.`,
      { retry: () => ballTask([name, au]) });
  };
  const others = PLANETS.filter((p) => p[0] !== 'Jorden');
  const tasks = [
    ...shuffle(DRAG).slice(0, 3).sort((a, b) => a[1] - b[1]).map(dragTask),
    ...shuffle(others).slice(0, 2).map(lightTask),
    ballTask(pick1(PLANETS)),
  ];
  round('skala', tasks);
}

// ================= Station 2: light-years and powers of ten =================
const LY = 9.46e12; // km in one light-year
const FAR = [ // name, short label, distance in km, a line of explanation
  ['den internationella rymdstationen ISS (höjd över marken)', 'ISS', 4e2, 'ISS flyger ungefär 400 km upp – närmare än Stockholm–Göteborg.'],
  ['ett varv runt jorden', 'Jordens omkrets', 4.0e4, 'Jordens omkrets är ungefär 40 000 km.'],
  ['månen', 'Månen', 3.84e5, 'Månen ligger ungefär 384 000 km bort – drygt en ljussekund.'],
  ['solen', 'Solen', 1.5e8, 'Solen ligger 150 miljoner km bort (1 AE) – drygt 8 ljusminuter.'],
  ['Neptunus', 'Neptunus', 4.5e9, 'Neptunus ligger ungefär 4,5 miljarder km från solen – drygt 4 ljustimmar.'],
  ['Proxima Centauri, närmaste stjärnan efter solen', 'Proxima', 4.2 * LY, 'Proxima Centauri ligger 4,2 ljusår bort ≈ 4·10<sup>13</sup> km.'],
  ['Sirius, den ljusaste stjärnan på natthimlen', 'Sirius', 8.6 * LY, 'Sirius ligger 8,6 ljusår bort ≈ 8·10<sup>13</sup> km.'],
  ['Vintergatans centrum', 'V-centrum', 26000 * LY, 'Vintergatans centrum ligger ungefär 26 000 ljusår bort ≈ 2,5·10<sup>17</sup> km.'],
  ['tvärs över hela Vintergatan', 'Vintergatan', 100000 * LY, 'Vintergatan är ungefär 100 000 ljusår bred ≈ 10<sup>18</sup> km.'],
  ['Andromedagalaxen', 'Andromeda', 2.5e6 * LY, 'Andromedagalaxen ligger ungefär 2,5 miljoner ljusår bort ≈ 2,4·10<sup>19</sup> km.'],
  ['kanten av det observerbara universum', 'Universums kant', 4.6e10 * LY, 'Kanten av det vi kan observera ligger ungefär 46 miljarder ljusår bort ≈ 4·10<sup>23</sup> km.'],
];
const E_MIN = 2; const E_MAX = 24;
const WORDS = { 3: 'tusen', 6: 'en miljon', 9: 'en miljard', 12: 'en biljon', 15: 'en biljard', 18: 'en triljon', 21: 'en triljard', 24: 'en kvadriljon' };
function sci(x, d = 1) { const e = Math.floor(Math.log10(x)); let m = x / 10 ** e; let ee = e; if (Number(m.toFixed(d)) >= 10) { m /= 10; ee++; } return `${dec(m, d)}·${pow(ee)}`; }

function ladder(stage, placed) {
  const X = (e) => 50 + (e - E_MIN) / (E_MAX - E_MIN) * 900;
  const ticks = []; for (let e = E_MIN; e <= E_MAX; e++) ticks.push(`<path d="M${X(e)} 150v${e % 4 === 2 ? 18 : 10}" stroke="#7d86b8" stroke-width="3"/>${e % 4 === 2 ? `<text x="${X(e)}" y="206" class="ax" text-anchor="middle">10<tspan dy="-14" class="sup">${e}</tspan></text>` : ''}`);
  const dots = placed.map(([n, km], k) => `<g><circle cx="${X(Math.log10(km))}" cy="150" r="10" fill="#f2b632" stroke="#fff" stroke-width="3"/><text x="${Math.min(920, Math.max(80, X(Math.log10(km))))}" y="${k % 2 ? 112 : 86}" class="lbl small" text-anchor="middle">${n}</text></g>`).join('');
  stage.insertAdjacentHTML('beforeend', `<div class="lineview"><svg viewBox="0 0 1000 220" role="slider" tabindex="0" aria-label="Avstånd i kilometer, som tiopotens" aria-valuemin="${E_MIN}" aria-valuemax="${E_MAX}">
    <rect x="0" y="0" width="1000" height="220" rx="24" fill="#1c2250"/>
    <path d="M${X(E_MIN)} 150H${X(E_MAX)}" stroke="#7d86b8" stroke-width="4"/>${ticks.join('')}<text x="985" y="206" class="ax" text-anchor="end">km</text>${dots}
    <g class="handle"><path d="M0 150V60" stroke="#ff9a52" stroke-width="5"/><circle cx="0" cy="150" r="16" fill="#ff9a52" stroke="#fff" stroke-width="4"/><path d="M-14 52h28l-14 18z" fill="#ff9a52"/></g>
  </svg></div><p class="readout"></p>`);
  const svg = stage.querySelector('.lineview svg'); const handle = svg.querySelector('.handle'); const out = stage.querySelector('.readout');
  let e = 12; let locked = false;
  const set = (v) => {
    e = Math.round(Math.max(E_MIN, Math.min(E_MAX, v)) * 10) / 10; handle.setAttribute('transform', `translate(${X(e)} 0)`); svg.setAttribute('aria-valuenow', String(e));
    const r = Math.round(e); out.innerHTML = `Din markering: <b>≈ ${sci(10 ** e)} km</b>${WORDS[r] && Math.abs(e - r) < 0.15 ? ` (${WORDS[r]} km)` : ''}`;
  };
  set(12);
  const at = (ev) => set(E_MIN + (svgPoint(svg, ev).x - 50) / 900 * (E_MAX - E_MIN));
  svg.addEventListener('pointerdown', (ev) => { if (locked) return; svg.setPointerCapture(ev.pointerId); at(ev); });
  svg.addEventListener('pointermove', (ev) => { if (!locked && svg.hasPointerCapture(ev.pointerId)) at(ev); });
  svg.addEventListener('keydown', (ev) => { if (locked) return; const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[ev.key]; if (d) { ev.preventDefault(); set(e + d); } });
  return { get: () => e, lock() { locked = true; svg.classList.add('locked'); },
    mark(km) { const x = X(Math.log10(km)); svg.insertAdjacentHTML('beforeend', `<path d="M${x} 40V137" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><circle cx="${x}" cy="150" r="13" fill="#7ee0b0" stroke="#fff" stroke-width="3"/><text x="${Math.min(930, Math.max(70, x))}" y="34" class="lbl light" text-anchor="middle">✔ här</text>`); } };
}

const LOOK = [ // what you see, the right answer, three wrong ones, the explanation
  ['Solljuset som träffar dig just nu – när lämnade det solen?', 'För drygt 8 minuter sedan', 'Nyss, på en bråkdel av en sekund', 'För 8 timmar sedan', 'För 8 år sedan', 'Solen ligger 8,3 ljusminuter bort: du ser alltid solen som den var för drygt 8 minuter sedan.'],
  ['Du tittar på månen. Hur gammalt är ljuset du ser?', 'Drygt 1 sekund', 'Drygt 8 minuter', 'Ungefär 1 timme', 'Ungefär 1 år', 'Månen ligger 384 000 km bort. Ljuset går 300 000 km på en sekund, så det tar drygt 1 sekund.'],
  ['Proxima Centauri ligger 4,2 ljusår bort. När lämnade ljuset stjärnan?', 'För drygt 4 år sedan', 'För drygt 4 minuter sedan', 'För 42 år sedan', 'För 4 200 år sedan', 'Ett ljusår är hur långt ljuset går på ett år. 4,2 ljusår bort = ljuset har färdats i 4,2 år.'],
  ['Sirius ligger 8,6 ljusår bort. Hur gammal är bilden av Sirius du ser i kväll?', 'Ungefär 8–9 år', 'Ungefär 8–9 minuter', 'Ungefär 86 år', 'Den är helt ny', 'Ljuset har färdats i 8,6 år. Om Sirius ändrades i dag skulle vi se det först om drygt 8 år.'],
  ['Andromedagalaxen syns med blotta ögat en mörk höstkväll. När lämnade ljuset den?', 'För ungefär 2,5 miljoner år sedan', 'För ungefär 2 500 år sedan', 'För ungefär 25 år sedan', 'För ungefär 2,5 miljarder år sedan', 'Andromeda ligger ungefär 2,5 miljoner ljusår bort. Ljuset gav sig av långt innan det fanns moderna människor.'],
  ['Ljuset från Vintergatans centrum har färdats i ungefär 26 000 år. Vad betyder det?', 'Vi ser centrum som det såg ut för 26 000 år sedan', 'Centrum ligger 26 000 km bort', 'Ljuset blev 26 000 år gammalt i centrum', 'Det tar 26 000 år för oss att resa dit med raket', 'Att titta långt ut i rymden är att titta bakåt i tiden. Ett ljusår är en sträcka, inte en tid.'],
];
const CONV = [['Proxima Centauri', 4.2], ['Sirius', 8.6], ['Vega', 25], ['Arcturus', 37], ['Vintergatans diameter', 100000], ['Andromedagalaxen', 2.5e6]];
const SIZES = [ // ordered smallest to largest; name and a line about its size
  ['Jorden', 'jorden: 12 700 km bred'], ['Månens bana', 'månens bana: ungefär 770 000 km bred'], ['Solen', 'solen: 1,4 miljoner km bred – större än månens bana!'],
  ['Solsystemet ut till Neptunus', 'Neptunus bana: ungefär 60 AE bred'], ['Vintergatan', 'Vintergatan: ungefär 100 000 ljusår'],
  ['Lokala galaxhopen (Vintergatan, Andromeda och fler)', 'Lokala galaxhopen: omkring 10 miljoner ljusår'], ['Det observerbara universum', 'det observerbara universum: ungefär 93 miljarder ljusår'],
];

function startLjus() {
  const placed = [];
  const placeTask = ([name, short, km, line]) => ({ text: `Dra markören till avståndet till <b>${name}</b>. Skalan hoppar en tiopotens per streck.`,
    retry: () => placeTask([name, short, km, line]),
    show(stage, { answer }) {
      const lad = ladder(stage, placed);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'primary check'; b.textContent = 'Kolla'; stage.append(b);
      b.onclick = () => {
        b.disabled = true; lad.lock(); const e = lad.get(); const truth = Math.log10(km); const ok = Math.abs(e - truth) <= 1; lad.mark(km);
        if (!placed.some((p) => p[0] === short)) placed.push([short, km]);
        const diff = Math.round(Math.abs(e - truth));
        answer(ok, ok ? `${line}` : `${line} Du satte ${sci(10 ** e)} km – ${diff >= 2 ? `${pow(diff)} gånger` : 'tio gånger'} ${e > truth ? 'för långt' : 'för kort'}. Varje steg på skalan är tio gånger längre än det förra.`);
      };
    } });
  const lookTask = (row) => pickTask(row[0], row.slice(1, 5), row[5], { retry: () => lookTask(row) });
  const convTask = ([name, ly]) => {
    const km = ly * LY; const e = Math.floor(Math.log10(km)); const m = km / 10 ** e;
    const opts = [sci(km), `${dec(m, 1)}·${pow(e - 1)}`, `${dec(m, 1)}·${pow(e + 1)}`, sci(ly / 9.46 * 1e12)];
    const e1 = Math.floor(Math.log10(ly)); const m1 = ly / 10 ** e1; const raw = `${dec(m1 * 9.46, 1)}·${pow(e1 + 12)}`;
    const miss = { [opts[1]]: 'exponenten blev en för liten. Lägg ihop exponenterna och flytta sedan kommat ett steg om talet framför blir 10 eller mer – då ökar exponenten med 1.',
      [opts[2]]: `exponenten blev en för stor. Lägg ihop exponenterna: ${e1} + 12 = ${e1 + 12}, och flytta kommat bara om talet framför blir 10 eller mer.`,
      [opts[3]]: 'du delade med 9,46 i stället för att multiplicera. Ett ljusår är 9,46·10<sup>12</sup> km, så fler ljusår ger fler km.' };
    const t = pickTask(`Ett ljusår är ungefär 9,46·${pow(12)} km. <b>${name}</b> ligger ${fmt(ly, ly < 10 ? 1 : 0)} ljusår bort${name === 'Vintergatans diameter' ? ' (tvärs över)' : ''}. Hur många km är det?`, opts.filter((v, k, a) => a.indexOf(v) === k),
      `Skriv avståndet i grundpotensform och multiplicera: ${dec(m1, 1)}·${pow(e1)} × 9,46·${pow(12)} = ${raw} ≈ ${sci(km)} km. Talen framför multipliceras, exponenterna läggs ihop (${e1} + 12 = ${e1 + 12}).`,
      { retry: () => convTask([name, ly]), miss });
    const inner = t.show;
    t.show = (stage, api) => { // a worked example on demand, with other numbers (Altair, about 17 light-years)
      const hb = document.createElement('button'); hb.type = 'button'; hb.className = 'ghost hintbtn'; hb.textContent = 'Visa ett löst exempel först';
      const ex = document.createElement('div'); ex.className = 'worked'; ex.hidden = true;
      ex.innerHTML = `<b>Löst exempel – Altair, ungefär 17 ljusår:</b><ol><li>Skriv 17 i grundpotensform: 1,7·${pow(1)}</li><li>Multiplicera talen framför: 1,7 × 9,46 ≈ 16,1</li><li>Lägg ihop exponenterna: 1 + 12 = 13. Det ger 16,1·${pow(13)}</li><li>Talet framför ska vara mellan 1 och 10: 16,1·${pow(13)} = 1,6·${pow(14)} km</li></ol>`;
      hb.onclick = () => { ex.hidden = false; hb.hidden = true; G.sk('hint'); };
      stage.append(hb, ex); inner(stage, api);
    };
    return t;
  };
  const orderOne = () => {
    const ids = shuffle([...SIZES.keys()]).slice(0, 4).sort((a, b) => a - b); const rows = ids.map((k) => SIZES[k]);
    return orderTask('Från minst till störst: tryck i rätt ordning.', rows.map((r) => r[0]), 'Storlekarna: ' + rows.map((r) => r[1]).join('; ') + '.', {});
  };
  const tasks = [
    ...shuffle(FAR).slice(0, 3).sort((a, b) => a[2] - b[2]).map(placeTask),
    lookTask(pick1(LOOK)), convTask(pick1(CONV)), orderOne(),
  ];
  round('ljus', tasks);
}

// ================= Station 3: gravity and orbits – Newton's cannon =================
const V_C = 7.9; const R0 = 1.12; // circular speed near the surface (km/s); the mountain top in earth radii
const VIEW = 2.6;
function cannon(stage, { speed = 7, fixed = false } = {}) {
  stage.insertAdjacentHTML('beforeend', `<div class="sim"><canvas width="720" height="720" role="img" aria-label="Jorden sedd från rymden med en kanon på ett högt berg"></canvas><p class="hud" aria-live="polite"></p></div>
    <div class="speed"><label for="cn-speed">Fart: <b class="v"></b></label><input id="cn-speed" type="range" min="0" max="13" step="0.1" value="${speed}" ${fixed ? 'disabled' : ''}></div>
    <button class="primary fire" type="button">Skjut</button>`);
  const cv = stage.querySelector('canvas'); const g = cv.getContext('2d'); const hud = stage.querySelector('.hud');
  const inp = stage.querySelector('input'); const vOut = stage.querySelector('.v'); const fire = stage.querySelector('.fire');
  const S = cv.width / (2 * VIEW); const px = (x) => cv.width / 2 + x * S; const py = (y) => cv.height / 2 - y * S;
  const stars = Array.from({ length: 70 }, (_, k) => [(k * 97 % 720), (k * 53 % 720), (k % 3) + 1]);
  const trails = []; let raf = 0; let running = false;
  const showV = () => { vOut.textContent = `${dec(Number(inp.value), 1)} km/s`; };
  inp.addEventListener('input', showV); showV();
  function scene(trail) {
    g.fillStyle = '#141a42'; g.fillRect(0, 0, cv.width, cv.height);
    for (const [x, y, s] of stars) { g.fillStyle = '#ffffff88'; g.fillRect(x, y, s, s); }
    const eg = g.createRadialGradient(px(-0.3), py(0.3), 10, px(0), py(0), S);
    eg.addColorStop(0, '#6aa8f0'); eg.addColorStop(1, '#2a5fae'); g.fillStyle = eg; g.beginPath(); g.arc(px(0), py(0), S, 0, 7); g.fill();
    g.fillStyle = '#4f8f5a'; g.beginPath(); g.moveTo(px(-0.22), py(0.975)); g.lineTo(px(0), py(R0 + 0.01)); g.lineTo(px(0.22), py(0.975)); g.closePath(); g.fill();
    g.fillStyle = '#2b2f45'; g.fillRect(px(0) - 10, py(R0) - 14, 30, 12);
    trails.forEach((t, k) => { g.strokeStyle = k === trails.length - 1 && trail ? '#ff9a52' : '#ffffff44'; g.lineWidth = k === trails.length - 1 && trail ? 5 : 3; g.beginPath(); t.forEach(([x, y], j) => (j ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y)))); g.stroke(); });
    const t = trails[trails.length - 1]; if (trail && t) { const [x, y] = t[t.length - 1]; g.fillStyle = '#fff'; g.beginPath(); g.arc(px(x), py(y), 8, 0, 7); g.fill(); }
  }
  scene(false);
  // classify from the energy and the closest point; the animation only shows it
  function outcome(v) {
    const u = v / V_C; const u2 = u * u;
    if (u2 >= 2) return 'escape';
    const rp = u < 1 ? R0 * u2 / (2 - u2) : R0;
    if (rp < 1) return 'crash';
    return Math.abs(u - 1) <= 0.026 ? 'circle' : 'ellipse';
  }
  function shoot(v, done) {
    if (running) return; running = true; fire.disabled = true; inp.disabled = true;
    const u = v / V_C; let x = 0; let y = R0; let vx = u * Math.sqrt(1 / R0); let vy = 0; const dt = 0.0025;
    const path = [[x, y]]; trails.push(path); if (trails.length > 4) trails.shift();
    let swept = 0; let last = Math.atan2(x, y); let end = null; let frames = 0;
    const acc = (x1, y1) => { const r = Math.hypot(x1, y1); const k = -1 / (r * r * r); return [k * x1, k * y1]; };
    let [ax, ay] = acc(x, y);
    const step = () => {
      for (let n = 0; n < 24 && !end; n++) {
        vx += ax * dt / 2; vy += ay * dt / 2; x += vx * dt; y += vy * dt; [ax, ay] = acc(x, y); vx += ax * dt / 2; vy += ay * dt / 2;
        const ang = Math.atan2(x, y); let d = ang - last; if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI; swept += d; last = ang;
        const r = Math.hypot(x, y);
        if (r < 1) end = { kind: 'crash', deg: Math.round(swept * 180 / Math.PI) };
        else if (swept >= 2 * Math.PI) end = { kind: 'orbit' };
        else if (r > VIEW * 1.5) end = { kind: 'away' };
      }
      path.push([x, y]); frames++;
      if (!end && frames > 1400) end = { kind: 'orbit' };
      scene(true);
      if (end) { running = false; fire.disabled = false; if (!fixed) inp.disabled = false; done?.(outcome(v), end); return; }
      raf = requestAnimationFrame(step);
    };
    if (reduced()) { while (!end) { step(); cancelAnimationFrame(raf); } } else raf = requestAnimationFrame(step);
  }
  G.cleanups.push(() => cancelAnimationFrame(raf));
  const words = { crash: 'faller ner på jorden', circle: 'går i en cirkelbana runt jorden', ellipse: 'går runt jorden i en avlång bana (ellips)', escape: 'lämnar jorden för gott' };
  return { inp, fire, hud, shoot, outcome, words, speed: () => Number(inp.value) };
}

const PLANET_G = [['Månen', 1.6], ['Mars', 3.7], ['Merkurius', 3.7], ['Venus', 8.9]];
const GRAV_IDEAS = [
  ['Varför faller inte månen ner på jorden?', 'Den faller hela tiden mot jorden – men rör sig så fort åt sidan att den hela tiden missar', 'Det finns ingen gravitation i rymden', 'Månen är för lätt för att dras av jorden', 'Solen drar månen uppåt',
    'Gravitationen drar månen mot jorden hela tiden och böjer av dess väg. Utan gravitationen skulle månen fortsätta rakt fram ut i rymden.'],
  ['Astronauterna på rymdstationen ISS svävar. Varför?', 'De och stationen faller fritt runt jorden tillsammans', 'Det finns ingen gravitation 400 km upp', 'Rymdstationen har en maskin som tar bort tyngden', 'De är för långt från jorden för att dras',
    'På ISS höjd är gravitationen ungefär 90 % av den vid marken. Men allt ombord faller lika fort, och därför svävar de i förhållande till stationen.'],
  ['Om avståndet till en planet blir dubbelt så stort – hur ändras dragningskraften?', 'Den blir en fjärdedel', 'Den blir hälften', 'Den blir dubbelt så stor', 'Den ändras inte',
    'Gravitationen avtar med kvadraten på avståndet: dubbelt avstånd ger 1/(2·2) = 1/4 av kraften.'],
  ['Vad håller planeterna kvar i sina banor runt solen?', 'Solens gravitation', 'Solvinden', 'Magnetism från solen', 'Ingenting – de svävar fritt',
    'Solen har 99,8 % av solsystemets massa. Dess gravitation böjer planeternas väg till banor runt den.'],
];
function startBanor() {
  const explore = { free: true, text: 'Utforska först: ändra farten och skjut några gånger. Vad händer när farten ökar? (Modellen har ingen luft.)',
    show(stage, { skip }) {
      const c = cannon(stage, { speed: 6 }); let shots = 0;
      const go = document.createElement('button'); go.type = 'button'; go.className = 'secondary'; go.textContent = 'Jag är redo för uppgifterna'; go.hidden = true; stage.append(go);
      c.fire.onclick = () => c.shoot(c.speed(), (o) => { shots++; c.hud.textContent = `${dec(c.speed(), 1)} km/s: kulan ${c.words[o]}.`; if (shots >= 2) go.hidden = false; });
      go.onclick = skip;
    } };
  const predict = (v) => ({ text: `Kulan skjuts med <b>${dec(v, 1)} km/s</b>. Gissa först: vad händer?`, retry: () => predict(v),
    show(stage, { answer }) {
      const c = cannon(stage, { speed: v, fixed: true }); c.fire.hidden = true;
      const truth = c.outcome(v); const key = truth === 'circle' || truth === 'ellipse' ? 'orbit' : truth;
      const opts = { crash: 'Den faller ner på jorden', orbit: 'Den går runt jorden och kommer tillbaka', escape: 'Den lämnar jorden för gott' };
      const box = document.createElement('div'); box.className = 'choices three'; stage.append(box);
      for (const k of ['crash', 'orbit', 'escape']) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = opts[k]; box.append(b);
        b.onclick = () => {
          if (box.dataset.done) return; box.dataset.done = '1'; [...box.children].forEach((x) => { x.disabled = true; });
          b.classList.add(k === key ? 'right' : 'wrong'); if (k !== key) [...box.children][['crash', 'orbit', 'escape'].indexOf(key)].classList.add('right');
          c.hud.textContent = 'Kulan flyger …';
          c.shoot(v, (o) => { c.hud.textContent = `${dec(v, 1)} km/s: kulan ${c.words[o]}.`;
            const why = { crash: `Under 7,9 km/s hinner kulan inte "missa" jorden: gravitationen drar ner den innan den kommit runt.`,
              orbit: 'Mellan 7,9 och 11,2 km/s faller kulan hela tiden mot jorden men missar – den går i bana. Snabbare än 7,9 km/s blir banan avlång.',
              escape: 'Vid 11,2 km/s eller mer räcker inte gravitationen för att vända kulan: det är jordens flykthastighet.' }[key];
            answer(k === key, why); });
        };
      }
    } });
  const TARGETS = {
    circle: ['Ställ in farten så att kulan går i en <b>cirkelbana</b> runt jorden, och skjut.', (o) => o === 'circle', 'En cirkelbana nära jordytan kräver ungefär 7,9 km/s (här 7,7–8,1).'],
    ellipse: ['Få kulan att gå runt jorden i en <b>avlång bana (ellips)</b> – men inte lämna jorden.', (o) => o === 'ellipse', 'Snabbare än cirkelfarten men under 11,2 km/s ger en ellips: ungefär 8,2–11,1 km/s.'],
    escape: ['Få kulan att <b>lämna jorden för gott</b>, med så låg fart som möjligt (högst 12 km/s).', (o, v) => o === 'escape' && v <= 12, 'Flykthastigheten nära jordytan är 11,2 km/s. Lägre fart – kulan vänder; mycket högre behövs inte.'],
    far: ['Få kulan att slå ner på <b>andra sidan</b> jorden: mer än ett kvarts varv bort (på nedre halvan).', (o, v, end) => o === 'crash' && end.deg >= 90, 'Strax under cirkelfarten, ungefär 7,3–7,7 km/s, hinner kulan långt runt innan den slår ner.'],
  };
  const target = (key) => ({ text: TARGETS[key][0], retry: () => target(key),
    show(stage, { answer }) {
      const c = cannon(stage, { speed: 5 });
      c.fire.onclick = () => { const v = c.speed(); c.hud.textContent = 'Kulan flyger …';
        c.shoot(v, (o, end) => { c.hud.textContent = `${dec(v, 1)} km/s: kulan ${c.words[o]}${o === 'crash' ? ` efter ${Math.abs(end.deg)}° runt jorden` : ''}.`;
          c.fire.disabled = true; c.inp.disabled = true; answer(TARGETS[key][1](o, v, end), TARGETS[key][2]); }); };
    } });
  const jump = () => { const [p, gp] = pick1(PLANET_G.filter((x) => x[1] < 9)); const h0 = pick1([0.4, 0.5, 0.6]); const h = h0 * 9.8 / gp;
    return pickTask(`Du hoppar ${dec(h0, 1)} m högt på jorden (g = 9,8 N/kg). Ungefär hur högt kommer du med samma hopp på <b>${p}</b> (g = ${dec(gp, 1)} N/kg)?`,
      [`≈ ${dec(h, 1)} m`, `≈ ${dec(h0 * gp / 9.8, 2)} m`, `${dec(h0, 1)} m – samma`, `≈ ${dec(h * 3, 1)} m`],
      `Tyngdkraften är ${dec(9.8 / gp, 1)} gånger svagare, så samma hopp går ${dec(9.8 / gp, 1)} gånger högre: ${dec(h0, 1)} × ${dec(9.8 / gp, 1)} ≈ ${dec(h, 1)} m.`,
      { retry: jump, miss: { [`≈ ${dec(h0 * gp / 9.8, 2)} m`]: 'du räknade åt fel håll. Svagare tyngdkraft drar ner dig mindre – hoppet blir högre, inte lägre.',
        [`${dec(h0, 1)} m – samma`]: 'benen ger samma fart uppåt, men en svagare tyngdkraft bromsar dig långsammare. Därför kommer du högre.' } }); };
  const weight = () => { const [p, gp] = pick1(PLANET_G); const m = pick1([60, 80, 100, 120]);
    return pickTask(`En astronaut med dräkt har massan ${m} kg. Hur stor är hennes <b>tyngd</b> (kraften nedåt) på ${p}, där g = ${dec(gp, 1)} N/kg?`,
      [`${fmt(Math.round(m * gp))} N`, `${m} kg`, `${fmt(Math.round(m * 9.8))} N`, `${fmt(Math.round(m / gp))} N`],
      `Tyngd = massa × g = ${m} kg × ${dec(gp, 1)} N/kg ≈ ${fmt(Math.round(m * gp))} N. Massan (${m} kg) är densamma överallt – det är tyngden som ändras.`,
      { retry: weight, miss: { [`${m} kg`]: 'kg är enheten för massa. Tyngd är en kraft och mäts i newton (N).', [`${fmt(Math.round(m * 9.8))} N`]: `det är tyngden på jorden, där g = 9,8 N/kg. På ${p} är g bara ${dec(gp, 1)} N/kg.`,
        [`${fmt(Math.round(m / gp))} N`]: 'du delade med g. Tyngd = massa × g – du ska multiplicera.' } }); };
  const mass = () => { const [p, gp] = pick1(PLANET_G); const m = pick1([50, 65, 75]);
    return pickTask(`En elev har massan ${m} kg på jorden. Vilken <b>massa</b> har eleven på ${p}?`,
      [`${m} kg`, `${fmt(Math.round(m * gp / 9.8))} kg`, '0 kg', `${fmt(Math.round(m * gp))} kg`],
      `Massan är hur mycket materia du består av – den är ${m} kg var du än är. Det som ändras är tyngden: på ${p} ${fmt(Math.round(m * gp))} N i stället för ${fmt(Math.round(m * 9.8))} N.`,
      { retry: mass, miss: { [`${fmt(Math.round(m * gp / 9.8))} kg`]: 'du räknade om massan med g. Men g påverkar bara tyngden – kraften – inte hur mycket materia du består av.' } }); };
  const idea = () => { const r = pick1(GRAV_IDEAS); return pickTask(r[0], r.slice(1, 5), r[5], { retry: () => pickTask(r[0], r.slice(1, 5), r[5]) }); };
  const speeds = shuffle([[pick1([3, 4.5, 6, 6.8])], [pick1([9, 10])], [pick1([12, 12.5, 13])]]).slice(0, 2).map((a) => a[0]);
  const tasks = [explore, ...speeds.map(predict), ...shuffle(Object.keys(TARGETS)).slice(0, 2).map(target), ...shuffle([jump, weight, mass, idea, idea]).slice(0, 2).map((f) => f())];
  round('banor', tasks);
}

// ================= Station 4: the life of a star =================
const SUN_CHAIN = ['Ett moln av gas och stoft', 'En protostjärna drar ihop sig', 'Huvudserien: väte blir helium i kärnan', 'Röd jätte', 'Planetarisk nebulosa (yttre lagren blåses bort)', 'Vit dvärg'];
const BIG_CHAIN = ['Ett moln av gas och stoft', 'En protostjärna drar ihop sig', 'Huvudserien: lyser blåvitt och slösar bränsle', 'Röd superjätte', 'Supernova (explosion)', 'Neutronstjärna eller svart hål'];
const SORT = [ // statement, bin: sol / tung / bada, why
  ['Blir till slut en vit dvärg', 'sol', 'En stjärna som solen blir en vit dvärg: en het kärna stor som jorden.'],
  ['Exploderar som en supernova', 'tung', 'Bara stjärnor med mer än ungefär åtta gånger solens massa exploderar.'],
  ['Kan bli ett svart hål', 'tung', 'Ett svart hål kan bli kvar efter en mycket tung stjärna.'],
  ['Lever i ungefär 10 miljarder år', 'sol', 'Solen är ungefär 4,6 miljarder år – ungefär halvvägs.'],
  ['Lever bara några miljoner år', 'tung', 'Tunga stjärnor förbrukar bränslet mycket snabbare, trots att de har mer.'],
  ['Blir en röd superjätte', 'tung', 'De tyngsta stjärnorna sväller till superjättar; solen blir "bara" en röd jätte.'],
  ['Blir en röd jätte och sväller ut förbi Merkurius', 'sol', 'Om ungefär 5 miljarder år sväller solen till en röd jätte.'],
  ['Kastar av sina yttre lager som en planetarisk nebulosa', 'sol', 'Det skal som blåses bort lyser upp som en planetarisk nebulosa.'],
  ['Skapar grundämnen som är tyngre än järn i en explosion', 'tung', 'Tunga grundämnen bildas i supernovor och när neutronstjärnor krockar.'],
  ['Lyser gul-vitt, med en yta på ungefär 5 500 °C', 'sol', 'Solen är en gul stjärna. Blåvita stjärnor är mycket hetare.'],
  ['Lyser blåvitt och är mycket het', 'tung', 'Ju tyngre stjärna, desto hetare och blåare lyser den.'],
  ['Föds i ett moln av gas och stoft', 'bada', 'Alla stjärnor föds när ett gasmoln drar ihop sig av sin egen gravitation.'],
  ['Får sin energi av fusion: väte blir helium', 'bada', 'Under huvudserien slås vätekärnor ihop till helium i alla stjärnor.'],
  ['Hålls ihop av sin egen gravitation', 'bada', 'Gravitationen drar inåt och trycket från den heta gasen trycker utåt – i alla stjärnor.'],
  ['Kan bli en neutronstjärna', 'tung', 'En neutronstjärna är en kärna tyngre än solen men bara cirka 20 km bred.'],
];
const BINS = { sol: ['Som solen', 'medelstor stjärna'], tung: ['Mycket tung', 'mer än 8 solmassor'], bada: ['Båda', 'gäller alla stjärnor'] };

function sortTask([s, bin, why]) {
  return { text: 'Vilken stjärna stämmer det på? Dra kortet till rätt låda – eller tryck på lådan.', retry: () => sortTask([s, bin, why]),
    show(stage, { answer }) {
      stage.insertAdjacentHTML('beforeend', `<div class="sortstage"><div class="dragcard" tabindex="0">${s}</div></div><div class="bins three">${Object.entries(BINS).map(([k, [b, sm]]) => `<button class="bin" type="button" data-bin="${k}"><b>${b}</b><small>${sm}</small></button>`).join('')}</div>`);
      const card = stage.querySelector('.dragcard'); const bins = [...stage.querySelectorAll('.bin')]; let done = false;
      const choose = (k) => {
        if (done) return; done = true; const ok = k === bin;
        bins.forEach((b) => { b.disabled = true; if (b.dataset.bin === bin) b.classList.add('right'); else if (b.dataset.bin === k) b.classList.add('wrong'); });
        card.classList.add('gone'); card.style.transform = '';
        answer(ok, `${why}${ok ? '' : ` Rätt låda: ${BINS[bin][0]}.`}`);
      };
      bins.forEach((b) => { b.onclick = () => choose(b.dataset.bin); });
      let sx = 0; let sy = 0; let hot = null;
      const under = (ev) => { card.style.visibility = 'hidden'; const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.bin'); card.style.visibility = ''; return el; };
      card.addEventListener('pointerdown', (ev) => { if (done) return; card.setPointerCapture(ev.pointerId); sx = ev.clientX; sy = ev.clientY; card.classList.add('dragging'); });
      card.addEventListener('pointermove', (ev) => {
        if (!card.hasPointerCapture(ev.pointerId)) return; card.style.transform = `translate(${ev.clientX - sx}px, ${ev.clientY - sy}px) rotate(-2deg)`;
        const b = under(ev); if (b !== hot) { hot?.classList.remove('hot'); hot = b; hot?.classList.add('hot'); }
      });
      const drop = (ev) => { if (!card.classList.contains('dragging')) return; card.classList.remove('dragging'); hot?.classList.remove('hot'); const b = under(ev); hot = null;
        if (b) choose(b.dataset.bin); else card.style.transform = ''; };
      card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', () => { card.classList.remove('dragging'); card.style.transform = ''; });
    } };
}
// the mass decides: a model to try before the tasks (rounded; sizes and colours approximate)
const MASSES = [ // solar masses, colour name, fill, lifetime on the main sequence, the end
  [0.5, 'orangeröd', '#f08a4b', 'tiotals miljarder år – längre än universum har funnits', 'blir till slut en vit dvärg (ingen sådan stjärna har hunnit dö än)'],
  [1, 'gulvit', '#ffd65a', 'ungefär 10 miljarder år', 'röd jätte → planetarisk nebulosa → vit dvärg'],
  [2, 'vit', '#fff6e0', 'ungefär 1–2 miljarder år', 'röd jätte → planetarisk nebulosa → vit dvärg'],
  [5, 'blåvit', '#dfe9ff', 'omkring 100 miljoner år', 'röd jätte → planetarisk nebulosa → vit dvärg'],
  [10, 'blåvit', '#c4d6ff', 'omkring 20–30 miljoner år', 'röd superjätte → supernova → neutronstjärna'],
  [25, 'blå', '#9dbbff', 'bara några miljoner år', 'röd superjätte → supernova → ofta ett svart hål'],
];
function starLab(stage, onTried) {
  stage.insertAdjacentHTML('beforeend', `<div class="starlab"><svg viewBox="0 0 400 240" role="img" aria-label="En stjärna vars storlek och färg följer massan">
      <rect width="400" height="240" rx="22" fill="#141a42"/><g class="glow"></g><text x="384" y="228" class="lbl tiny" text-anchor="end">storlek och färg ungefärliga</text></svg>
    <div class="speed"><label for="st-mass">Massa: <b class="v"></b></label><input id="st-mass" type="range" min="0" max="${MASSES.length - 1}" step="1" value="1"></div>
    <p class="readout star-out" aria-live="polite"></p></div>`);
  const inp = stage.querySelector('#st-mass'); const glow = stage.querySelector('.glow'); const out = stage.querySelector('.star-out'); const v = stage.querySelector('.starlab .v');
  const seen = new Set();
  const render = () => {
    const [m, cname, fill, life, end] = MASSES[Number(inp.value)]; const r = 26 * m ** 0.45;
    glow.innerHTML = `<circle cx="200" cy="112" r="${r + 10}" fill="${fill}" opacity=".25"/><circle cx="200" cy="112" r="${r}" fill="${fill}"/>`;
    v.textContent = `${dec(m, m < 1 ? 1 : 0)} ${m === 1 ? 'solmassa (som solen)' : 'solmassor'}`;
    out.innerHTML = `Färg: <b>${cname}</b><br>Lever: <b>${life}</b><br>Slutet: <b>${end}</b>`;
    seen.add(m); onTried?.(seen.size);
  };
  inp.addEventListener('input', render); render();
  return { inp };
}
const MASS_QS = [ // question, right, three wrong, why
  ['En stjärna med 10 gånger solens massa har mycket mer bränsle. Hur länge lever den jämfört med solen?', 'Mycket kortare – den gör av med bränslet mycket snabbare', 'Längre – den har ju mer bränsle', 'Lika länge – alla stjärnor lever lika länge', 'Det går inte att veta',
    'En tung stjärna har högre tryck och temperatur i kärnan. Fusionen går så fort att bränslet tar slut på några tiotal miljoner år i stället för omkring 10 miljarder.'],
  ['Vilken färg har en ung stjärna med mycket stor massa?', 'Blåvit', 'Röd', 'Gul som solen', 'Svart', 'Tunga stjärnor har hetast yta och lyser blåvitt. De minsta stjärnorna är svalare och lyser rödaktigt.'],
  ['Vilken av de här stjärnorna kommer att explodera som en supernova?', 'En stjärna med 12 solmassor', 'En stjärna med 1 solmassa', 'En stjärna med 0,5 solmassor', 'En stjärna med 3 solmassor', 'Gränsen går vid ungefär 8 solmassor. Lättare stjärnor blåser bort sina yttre lager och blir vita dvärgar.'],
  ['Varför är det bra för livet på jorden att solen är en ganska lätt stjärna?', 'Den lyser stadigt i miljarder år – tid nog för liv att utvecklas', 'Den kommer aldrig att dö', 'Den lyser blått och ger mer värme', 'Den ligger mitt i Vintergatans centrum', 'Liv har funnits på jorden i minst 3,5 miljarder år. En stjärna som lever bara några miljoner år ger inte den tiden.'],
];

function startStjarna() {
  const sun = Math.random() < 0.5;
  const chain = sun ? orderTask('En stjärna <b>som solen</b>: tryck stegen i rätt ordning, från födsel till slut. Ett kort hör inte hit.', SUN_CHAIN,
    'Solen föds i ett gasmoln, lyser i ungefär 10 miljarder år på huvudserien, sväller till en röd jätte, blåser bort sina yttre lager och blir en vit dvärg. Den är för lätt för att explodera.', { distractor: 'Supernova (explosion)' })
    : orderTask('En <b>mycket tung</b> stjärna (mer än 8 solmassor): tryck stegen i rätt ordning. Ett kort hör inte hit.', BIG_CHAIN,
      'En tung stjärna gör slut på bränslet på några miljoner år, sväller till en röd superjätte och exploderar som supernova. Kvar blir en neutronstjärna eller ett svart hål.', { distractor: 'Vit dvärg' });
  chain.retry = () => (sun ? orderTask('En gång till – stjärnan som solen, i rätt ordning:', SUN_CHAIN, 'Gasmoln → protostjärna → huvudserien → röd jätte → planetarisk nebulosa → vit dvärg.')
    : orderTask('En gång till – den tunga stjärnan, i rätt ordning:', BIG_CHAIN, 'Gasmoln → protostjärna → huvudserien → röd superjätte → supernova → neutronstjärna eller svart hål.'));
  // the model first, with a guess before it (predict, then try): not scored
  const explore = { free: true, text: 'Gissa först: en tung stjärna har mycket mer bränsle än solen. Lever den <b>längre</b> eller <b>kortare</b> än solen?',
    show(stage, { skip }) {
      const box = document.createElement('div'); box.className = 'choices three guess'; stage.append(box);
      const go = document.createElement('button'); go.type = 'button'; go.className = 'secondary'; go.textContent = 'Jag är redo för uppgifterna'; go.hidden = true;
      const note = document.createElement('p'); note.className = 'ask'; note.hidden = true;
      let guess = '';
      for (const [k, t] of [['long', 'Längre'], ['short', 'Kortare'], ['same', 'Lika länge']]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t; box.append(b);
        b.onclick = () => { if (guess) return; guess = k; b.classList.add('picked'); [...box.children].forEach((x) => { x.disabled = true; });
          note.hidden = false; note.textContent = `Din gissning: ${t.toLowerCase()}. Prova nu modellen: dra reglaget och se hur länge stjärnan lever.`;
          starLab(stage, (n) => { if (n >= 3 && go.hidden) { go.hidden = false;
            note.textContent = guess === 'short' ? 'Du gissade rätt: ju tyngre, desto kortare liv – den bränner bränslet mycket fortare.' : 'Överraskande? Ju tyngre stjärna, desto kortare liv – den bränner bränslet mycket fortare än den lätta.'; } });
          stage.append(go); setTimeout(() => stage.querySelector('.starlab')?.scrollIntoView?.({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }), 30); };
      }
      stage.append(note); go.onclick = skip;
    } };
  const massQ = (r) => pickTask(r[0], r.slice(1, 5), r[5], { retry: () => massQ(r) });
  round('stjarna', [explore, chain, massQ(pick1(MASS_QS)), ...shuffle(SORT).slice(0, 4).map(sortTask)]);
}

// ================= Station 5: the phases of the moon =================
const PHASES = ['Nymåne', 'Tilltagande skära', 'Tilltagande halvmåne (första kvarteret)', 'Tilltagande, nästan full', 'Fullmåne', 'Avtagande, nästan full', 'Avtagande halvmåne (sista kvarteret)', 'Avtagande skära'];
// the moon as we see it from Sweden; phi is the moon's angle in its orbit from the direction of the sun (0 = new moon)
function moonDisc(phi, r = 80, cx = 100, cy = 100) {
  const a = ((phi % 360) + 360) % 360; const c = Math.cos(a * Math.PI / 180);
  const waxing = a <= 180; const rx = Math.abs(c) * r;
  // lit half on the right while waxing, then the terminator: bulging towards the lit side for a crescent
  const sweepT = c > 0 ? 0 : 1;
  let d = `M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${rx} ${r} 0 0 ${sweepT} ${cx} ${cy - r}Z`;
  const flip = waxing ? '' : ` transform="translate(${2 * cx} 0) scale(-1 1)"`;
  if (a < 2 || a > 358) d = '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2a3166" stroke="#59609a" stroke-width="2"/>${d ? `<path d="${d}" fill="#f4efd9"${flip}/>` : ''}`;
}
function orbitView(stage, { phi = 90, live = true, movable = true, target = null } = {}) {
  stage.insertAdjacentHTML('beforeend', `<div class="moonwrap">
    <div class="orbit"><svg viewBox="0 0 400 400" role="slider" tabindex="0" aria-label="Månens plats i banan runt jorden, sett ovanifrån"><rect width="400" height="400" rx="24" fill="#141a42"/>
      ${[70, 130, 190, 250, 310].map((y) => `<path d="M392 ${y}h-40" stroke="#f2b632" stroke-width="4"/><path d="M352 ${y}l10 -7v14z" fill="#f2b632"/>`).join('')}
      <text x="388" y="40" class="lbl light tiny" text-anchor="end">solljus</text>
      <circle cx="190" cy="200" r="140" fill="none" stroke="#59609a" stroke-width="2" stroke-dasharray="6 6"/>
      <path d="M162.6 44.4A158 158 0 0 0 88.4 79" fill="none" stroke="#9aa0cf" stroke-width="3"/><path d="M88.4 79l4 -14l9 12z" fill="#9aa0cf"/>
      <circle cx="190" cy="200" r="30" fill="#2a5fae"/><path d="M190 170a30 30 0 0 1 0 60z" fill="#7fb4f0"/>
      <g class="moon"><circle r="20" fill="#2a3166" stroke="#9aa0cf" stroke-width="2"/><path d="M0 -20a20 20 0 0 1 0 40z" fill="#f4efd9"/></g>
    </svg><p class="cap">Ovanifrån: jorden, månens bana och solljuset</p></div>
    <div class="seen"><svg viewBox="0 0 200 200" role="img" aria-label="Så ser vi månen"><g class="disc"></g></svg><p class="cap seen-cap"></p></div></div>`);
  const svg = stage.querySelector('.orbit svg'); const moon = svg.querySelector('.moon'); const disc = stage.querySelector('.disc'); const cap = stage.querySelector('.seen-cap');
  let a = phi; let locked = !movable; let showLive = live;
  const render = () => {
    const rad = a * Math.PI / 180; moon.setAttribute('transform', `translate(${190 + 140 * Math.cos(rad)} ${200 - 140 * Math.sin(rad)})`); svg.setAttribute('aria-valuenow', String(Math.round(a)));
    if (target != null && !showLive) { disc.innerHTML = moonDisc(target); cap.textContent = 'Så här ser månen ut i kväll'; } else if (showLive) { disc.innerHTML = moonDisc(a); cap.textContent = 'Så ser vi den från Sverige'; } else { disc.innerHTML = '<circle cx="100" cy="100" r="80" fill="none" stroke="#9aa0cf" stroke-width="3" stroke-dasharray="8 8"/><text x="100" y="114" text-anchor="middle" class="lbl" font-size="44">?</text>'; cap.textContent = 'Hur ser den ut från jorden?'; }
  };
  render();
  const at = (ev) => { const p = svgPoint(svg, ev); a = (Math.atan2(200 - p.y, p.x - 190) * 180 / Math.PI + 360) % 360; render(); };
  svg.addEventListener('pointerdown', (ev) => { if (locked) return; svg.setPointerCapture(ev.pointerId); at(ev); });
  svg.addEventListener('pointermove', (ev) => { if (!locked && svg.hasPointerCapture(ev.pointerId)) at(ev); });
  svg.addEventListener('keydown', (ev) => { if (locked) return; const d = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5 }[ev.key]; if (d) { ev.preventDefault(); a = (a + d + 360) % 360; render(); } });
  return { get: () => a, lock() { locked = true; svg.classList.add('locked'); }, reveal() { showLive = true; render(); } };
}
const MOON_IDEAS = [
  ['Varför har månen faser?', 'Vi ser olika stor del av månens solbelysta halva', 'Jordens skugga täcker olika mycket av månen', 'Moln skymmer en del av månen', 'Månen lyser själv olika starkt', 'Solen lyser alltid upp halva månen. När månen går runt jorden ser vi olika mycket av den ljusa halvan. Jordens skugga på månen är en månförmörkelse – det är något annat.'],
  ['Hur lång tid är det från en fullmåne till nästa?', 'Ungefär 29,5 dygn', 'Ungefär 7 dygn', 'Ett dygn', 'Ett år', 'Det tar ungefär 29,5 dygn – ungefär en månad, därav ordet.'],
  ['Varför ser vi alltid samma sida av månen?', 'Månen snurrar ett varv runt sin axel på samma tid som ett varv runt jorden', 'Månen snurrar inte alls', 'Baksidan är alltid i mörker', 'Jorden skymmer baksidan', 'Rotationen och varvet runt jorden tar lika lång tid, så samma sida vänds alltid mot oss. Baksidan får lika mycket solljus som framsidan.'],
  ['Var kommer månens ljus ifrån?', 'Solljus som månens yta reflekterar', 'Månen lyser själv som en stjärna', 'Ljus från jordens städer', 'Glödande lava på månen', 'Månen lyser inte själv. Den reflekterar solens ljus, som en grå sten i solsken.'],
  ['Vid vilken månfas kan det bli solförmörkelse?', 'Nymåne', 'Fullmåne', 'Halvmåne', 'Vilken fas som helst', 'Vid nymåne står månen mellan solen och jorden och kan skymma solen. Månförmörkelse kan bara bli vid fullmåne.'],
  ['Hur stor del av månen lyses upp av solen vid nymåne?', 'Hälften – den sida vi inte ser', 'Ingenting', 'Hela månen', 'En smal skära', 'Solen lyser alltid upp halva månen. Vid nymåne är den ljusa halvan vänd bort från oss.'],
  ['Fullmånen går upp ungefär när …', '… solen går ner', '… solen går upp', '… mitt på dagen', '… mitt i natten', 'Vid fullmåne står månen mitt emot solen sett från jorden: när solen går ner i väster går fullmånen upp i öster.'],
  ['Hur vet du i Sverige att månen är tilltagande (växer)?', 'Den högra sidan är ljus', 'Den vänstra sidan är ljus', 'Den är rödaktig', 'Den syns bara på morgonen', 'På norra halvklotet växer månen från höger: ljust till höger = tilltagande, ljust till vänster = avtagande.'],
];
function startManen() {
  const explore = { free: true, text: 'Utforska: dra månen runt jorden. Titta på bilden bredvid – hur ser månen ut från jorden på olika platser?',
    show(stage, { skip }) { orbitView(stage, { phi: 30 });
      const go = document.createElement('button'); go.type = 'button'; go.className = 'secondary'; go.textContent = 'Jag är redo för uppgifterna'; stage.append(go); go.onclick = skip; } };
  const nameIt = (k) => {
    const others = shuffle(PHASES.filter((_, j) => j !== k)).slice(0, 3);
    return { text: 'Månen står här i sin bana. Vilken fas ser vi från jorden?', retry: () => nameIt(k),
      show(stage, { answer }) {
        const v = orbitView(stage, { phi: k * 45, live: false, movable: false });
        const box = document.createElement('div'); box.className = 'choices'; stage.append(box);
        for (const n of shuffle([PHASES[k], ...others])) {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = n; box.append(b);
          b.onclick = () => { if (box.dataset.done) return; box.dataset.done = '1'; const ok = n === PHASES[k];
            [...box.children].forEach((x) => { x.disabled = true; if (x.textContent === PHASES[k]) x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); v.reveal();
            answer(ok, `Det är ${PHASES[k].toLowerCase()}. ${explainPhase(k)}`); };
        }
      } };
  };
  const placeIt = (k) => ({ text: `I kväll ser månen ut som bilden: <b>${PHASES[k].toLowerCase()}</b>. Dra månen till rätt plats i banan och tryck Kolla.`, retry: () => placeIt(k),
    show(stage, { answer }) {
      const v = orbitView(stage, { phi: (k * 45 + 180) % 360, live: false, target: k * 45 });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'primary check'; b.textContent = 'Kolla'; stage.append(b);
      b.onclick = () => { b.disabled = true; v.lock(); const got = Math.round(v.get() / 45) % 8; v.reveal();
        answer(got === k, got === k ? explainPhase(k) : `Där du satte månen ser vi ${PHASES[got].toLowerCase()}. ${explainPhase(k)}`); };
    } });
  const idea = (r) => pickTask(r[0], r.slice(1, 5), r[5], { retry: () => idea(r) });
  const ks = shuffle([1, 2, 3, 4, 5, 6, 7, 0]);
  round('manen', [explore, nameIt(ks[0]), nameIt(ks[1]), placeIt(ks[2]), placeIt(ks[3]), ...shuffle(MOON_IDEAS).slice(0, 2).map(idea)]);
}
function explainPhase(k) {
  return ['Månen står mellan jorden och solen: den belysta halvan är vänd bort från oss.',
    'Månen har gått en bit från solen: vi ser en smal kant av den belysta halvan, till höger.',
    'Månen står i rät vinkel mot solen: vi ser halva den belysta halvan – högra sidan.',
    'Månen är på väg mot jordens bortre sida: nästan hela den belysta halvan syns.',
    'Jorden står mellan solen och månen: hela den belysta halvan är vänd mot oss.',
    'Månen är på väg tillbaka mot solen: den högra kanten blir mörk först.',
    'Månen står i rät vinkel mot solen igen: nu syns den vänstra halvan.',
    'Snart nymåne: en smal kant till vänster syns, ofta på morgonen.'][k];
}

// ================= The final quiz =================
const BANK = [ // question, right, three wrong, why
  ['Vilken är den närmaste stjärnan till jorden?', 'Solen', 'Proxima Centauri', 'Sirius', 'Polstjärnan', 'Solen är en stjärna, 8 ljusminuter bort. Närmast efter den kommer Proxima Centauri, 4,2 ljusår bort.'],
  ['Vad är ett ljusår?', 'En sträcka: hur långt ljuset går på ett år', 'En tid: ett år i rymden', 'Hur länge en stjärna lyser', 'Ljusets fart', 'Ett ljusår är ungefär 9,5·10<sup>12</sup> km – en sträcka, inte en tid.'],
  ['Hur gammalt är universum enligt dagens forskning?', 'Ungefär 13,8 miljarder år', 'Ungefär 4,6 miljarder år', 'Ungefär 100 miljoner år', 'Ungefär 6 000 år', 'Universum började med Big Bang för ungefär 13,8 miljarder år sedan. Solsystemet är yngre: 4,6 miljarder år.'],
  ['Hur gammalt är solsystemet?', 'Ungefär 4,6 miljarder år', 'Ungefär 13,8 miljarder år', 'Ungefär 460 miljoner år', 'Ungefär 1 miljon år', 'Solen och planeterna bildades ur ett gasmoln för ungefär 4,6 miljarder år sedan.'],
  ['Vad får solen att lysa?', 'Fusion: vätekärnor slås ihop till helium', 'Den brinner som en jättelik brasa', 'Fission: urankärnor klyvs', 'Den reflekterar ljus från andra stjärnor', 'I solens kärna är det cirka 15 miljoner grader. Där slås vätekärnor ihop till helium och energi frigörs. Förbränning skulle kräva syre.'],
  ['Vad är Vintergatan?', 'Den galax som solsystemet ligger i', 'En stjärnbild', 'Ett annat namn för solsystemet', 'Ett gasmoln nära solen', 'Vintergatan är en spiralgalax med några hundra miljarder stjärnor. Solen är en av dem.'],
  ['Ungefär hur många stjärnor finns i Vintergatan?', 'Några hundra miljarder', 'Några tusen', 'Några miljoner', 'Exakt en miljard', 'Uppskattningarna är ungefär 100–400 miljarder stjärnor.'],
  ['Vilka planeter är stenplaneter?', 'Merkurius, Venus, Jorden och Mars', 'Jupiter och Saturnus', 'Uranus och Neptunus', 'Alla åtta', 'De fyra inre planeterna har fast yta. Jupiter och Saturnus är gasjättar, Uranus och Neptunus isjättar.'],
  ['Vad är ett svart hål?', 'Ett område där gravitationen är så stark att inte ens ljus kommer ut', 'Ett hål i rymden till ett annat universum', 'En slocknad planet', 'Ett mörkt moln av damm', 'Ett svart hål kan bildas när en mycket tung stjärna kollapsar.'],
  ['Hur slutar solen sitt liv?', 'Som en vit dvärg', 'Som ett svart hål', 'Som en neutronstjärna', 'Den exploderar som en supernova', 'Solen är för lätt för att explodera. Den blir en röd jätte, blåser bort sina yttre lager och blir en vit dvärg.'],
  ['Var bildades guldet i din mobil från början?', 'I döende och kolliderande stjärnor, långt innan jorden fanns', 'Vid Big Bang', 'I jordens inre, av trycket där', 'I gruvan där det bröts', 'Big Bang gav nästan bara väte och helium. Tyngre grundämnen som guld bildas i extrema händelser som när neutronstjärnor krockar.'],
  ['Vilka grundämnen bildades mest vid Big Bang?', 'Väte och helium', 'Kol och syre', 'Järn och guld', 'Kväve och kisel', 'Allt kol och syre i din kropp har bildats senare, inne i stjärnor. Du är gjord av stjärnstoft.'],
  ['Hur vet forskarna att universum utvidgas?', 'Ljuset från avlägsna galaxer är rödförskjutet – de rör sig bort från oss', 'Stjärnorna blinkar', 'Natthimlen blir mörkare för varje år', 'Planeterna rör sig runt solen', 'Ju längre bort en galax är, desto mer rödförskjutet är dess ljus. Det visar att rummet mellan galaxerna växer.'],
  ['Varför syns inte stjärnorna på dagen?', 'Himlen är för ljus av solljus som sprids i luften', 'Stjärnorna slocknar på dagen', 'Stjärnorna är bara på andra sidan jorden', 'Solen drar bort dem', 'Stjärnorna finns där, men deras svaga ljus drunknar i den ljusa dagshimlen.'],
  ['Du har massan 50 kg på jorden. Vilken massa har du på månen?', '50 kg', 'Ungefär 8 kg', '0 kg', 'Ungefär 300 kg', 'Massan är densamma. Tyngden ändras: ungefär 80 N på månen mot 490 N på jorden.'],
  ['Hur snabbt måste något åka för att lämna jorden helt, utan mer motor?', 'Ungefär 11,2 km/s', 'Ungefär 340 m/s', 'Ungefär 300 000 km/s', 'Ungefär 1 km/s', 'Det kallas flykthastighet. 340 m/s är ljudets fart i luft, 300 000 km/s ljusets.'],
  ['Hur lång tid tar ljuset från solen till jorden?', 'Drygt 8 minuter', 'Drygt 8 sekunder', 'Ungefär 1 dygn', 'Ungefär 1 år', '150 miljoner km delat med 300 000 km/s ≈ 500 s ≈ 8,3 minuter.'],
  ['Vid vilken månfas kan det bli solförmörkelse?', 'Nymåne', 'Fullmåne', 'Halvmåne', 'Vilken fas som helst', 'Bara vid nymåne står månen mellan solen och jorden.'],
  ['Vad är en exoplanet?', 'En planet som kretsar runt en annan stjärna än solen', 'En planet längre ut än Neptunus', 'En dvärgplanet', 'En måne som lämnat sin planet', 'Över 5 000 exoplaneter har hittats sedan 1990-talet.'],
  ['Vad behöver en planet för att liv som vårt ska kunna finnas där?', 'Flytande vatten – den ligger lagom långt från sin stjärna', 'Ringar', 'Många månar', 'Att den är större än Jupiter', 'Området där det varken är för varmt eller för kallt för flytande vatten kallas den beboeliga zonen.'],
  ['Hur har man hittat de flesta exoplaneter?', 'Stjärnan blir lite svagare när planeten passerar framför den', 'Man har sett dem i vanliga kikare', 'Planeterna sänder radiosignaler', 'Planeterna lyser själva', 'Det kallas transitmetoden. Rymdteleskop mäter ljuset från tusentals stjärnor samtidigt.'],
  ['Hur långt är det till månen?', 'Ungefär 384 000 km', 'Ungefär 38 000 km', 'Ungefär 3,8 miljoner km', 'Ungefär 150 miljoner km', 'Ljuset tar drygt en sekund dit. 150 miljoner km är avståndet till solen.'],
  ['Vilken planet har störst massa?', 'Jupiter', 'Saturnus', 'Jorden', 'Neptunus', 'Jupiter har mer än dubbelt så stor massa som alla andra planeter tillsammans.'],
  ['Varför räknas Pluto inte som en planet sedan 2006?', 'Den har inte rensat sin bana från andra himlakroppar', 'Den är för kall', 'Den har inga månar', 'Den går runt en annan stjärna', 'Pluto är en dvärgplanet i Kuiperbältet. Den har faktiskt fem kända månar.'],
  ['Vad är en galax?', 'Ett enormt system av stjärnor, gas och stoft som hålls ihop av gravitationen', 'Ett solsystem med många planeter', 'En stjärnbild på himlen', 'Ett moln av is runt solen', 'Det finns kanske flera hundra miljarder galaxer i det observerbara universum.'],
  ['Varför har månen faser?', 'Vi ser olika stor del av månens solbelysta halva', 'Jordens skugga täcker olika mycket av månen', 'Månen lyser själv olika starkt', 'Moln skymmer månen', 'Jordens skugga på månen är en månförmörkelse. Faserna beror på var månen står i sin bana.'],
  ['Varför är det varmare på sommaren i Sverige?', 'Jordaxeln lutar: solen står högre och dagarna är längre', 'Jorden är närmare solen på sommaren', 'Solen lyser starkare på sommaren', 'Månen står närmare', 'Jorden är faktiskt närmast solen i början av januari. Det är lutningen som ger årstiderna.'],
];
function startQuiz() {
  const one = (r) => pickTask(r[0], r.slice(1, 5), r[5], { retry: () => one(r) });
  round('quiz', shuffle(BANK).slice(0, 8).map(one));
}
