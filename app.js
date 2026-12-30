// @ts-check
// Sortering och kopiering för källtabellen. Mönstret (aria-sort på th, knapp i rubriken)
// kommer från flaskors CellarTable, här utan ramverk: raderna finns redan i HTML:en.

const table = /** @type {HTMLTableElement} */ (document.querySelector('table.kallor'));
const head = /** @type {HTMLTableSectionElement} */ (table.tHead);
const body = table.tBodies[0];
const kvitto = /** @type {HTMLElement} */ (document.getElementById('status'));

head.addEventListener('click', (e) => {
  const th = /** @type {Element} */ (e.target).closest('th');
  if (!th || !th.querySelector('button')) return;
  const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
  for (const h of head.rows[0].cells) h.removeAttribute('aria-sort');
  th.setAttribute('aria-sort', dir);

  const i = /** @type {HTMLTableCellElement} */ (th).cellIndex;
  const numeric = /** @type {HTMLElement} */ (th).dataset.type === 'num';
  const sign = dir === 'ascending' ? 1 : -1;
  /** @param {HTMLTableRowElement} r */
  const key = (r) => r.cells[i].dataset.sort ?? r.cells[i].textContent ?? '';
  const rows = [...body.rows].sort((a, b) => {
    const x = key(a), y = key(b);
    // Tomma värden hamnar sist åt båda hållen, annars fyller de toppen vid fallande sortering.
    if (x === '' || y === '') return Number(x === '') - Number(y === '');
    return sign * (numeric ? Number(x) - Number(y) : x.localeCompare(y, 'sv'));
  });
  body.append(...rows);
});

// Chrome rullar bara fram ett fokuserat element som inte syns alls. Ett halvt synligt blev kvar bakom den
// klistrade textkolumnen (Titel, från 760 px) eller utanför ramens högerkant (sista kopieringsknappen i mobil).
// Bara :focus-visible: ett musklick som rullar under pekaren kan annars tappa klicket.
const ram = /** @type {HTMLElement} */ (table.parentElement);
table.addEventListener('focusin', (e) => {
  const el = /** @type {Element} */ (e.target);
  if (!el.matches(':focus-visible')) return;
  const text = el.closest('tr')?.cells[2]; // left är auto när kolumnen inte är klistrad
  ram.style.scrollPaddingLeft = text && !text.contains(el) && getComputedStyle(text).left !== 'auto' ? text.offsetWidth + 'px' : '';
  ram.style.scrollPaddingTop = head.contains(el) ? '' : head.offsetHeight + 'px';
  // WebKit och Firefox rullar fönstret så att ramen hamnar överst, under sajtens klistrade sidhuvud: knappar i översta raden doldes.
  document.documentElement.style.scrollPaddingTop = (/** @type {HTMLElement | null} */ (document.querySelector('.site-header'))?.offsetHeight ?? 0) + 'px';
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});

// Första besöket: typsnitten byts in efter rullningen till en länkad källa (#jordan-2014), raderna ovanför
// krymper och raden glider in under tabellhuvudet (upp till 39 px i Chromium och WebKit). Rätta när typsnitten är på plats.
// Mät cellen, inte thead: bara th är klistrad. Har besökaren hunnit rulla själv, eller laddat om (Firefox minns ramens läge), får läget vara.
let egen = /** @type {PerformanceNavigationTiming | undefined} */ (performance.getEntriesByType('navigation')[0])?.type !== 'navigate';
for (const typ of ['wheel', 'pointerdown', 'keydown']) addEventListener(typ, () => { egen = true; }, { once: true, passive: true });
const fram = () => requestAnimationFrame(() => {
  const tr = document.querySelector('tbody tr:target');
  const under = tr ? head.rows[0].cells[0].getBoundingClientRect().bottom - tr.getBoundingClientRect().top : 0;
  if (under > 0 && !egen) ram.scrollTop -= under;
});
document.fonts.addEventListener('loadingdone', fram);
document.fonts.ready.then(fram);

const FEL = 'Kunde inte kopiera. Markera texten och kopiera för hand.';
let felTid = 0;

/**
 * Skriver till urklipp och kvitterar i statusraden. Ger false när urklippet inte gick att nå.
 * @param {string} text
 * @param {string} html
 * @param {string} klart
 */
async function kopiera(text, html, klart) {
  let ok = true;
  try {
    // text/html följer med så att kursiven överlever inklistring i Word.
    await navigator.clipboard.write([new ClipboardItem({
      'text/plain': new Blob([text], { type: 'text/plain' }),
      'text/html': new Blob([html], { type: 'text/html' }),
    })]);
  } catch {
    // Urklipp kan saknas helt (osäker kontext) eller nekas av webbläsaren: säg det i stället för att tiga.
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
  }
  // Felet syns för alla i 8 s: knappen såg annars likadan ut som före klicket och bara skärmläsare fick veta.
  clearTimeout(felTid);
  kvitto.classList.toggle('fel', !ok);
  if (!ok) felTid = setTimeout(() => kvitto.classList.remove('fel'), 8000);
  // Töm först: samma text två gånger i rad läses annars inte upp igen.
  kvitto.textContent = '';
  setTimeout(() => { kvitto.textContent = ok ? klart : FEL; }, 50);
  return ok;
}

body.addEventListener('click', async (e) => {
  const btn = /** @type {Element} */ (e.target).closest('button.kopiera');
  const ref = btn?.closest('td')?.querySelector('.ref');
  if (!btn || !ref) return;
  const text = ref.textContent ?? '';
  if (!await kopiera(text, ref.innerHTML, 'Kopierat: ' + text)) return;
  btn.classList.add('klar');
  setTimeout(() => btn.classList.remove('klar'), 1500);
});

// Hela referenslistan i ett klipp. Tabellen står i läsordning, APA vill ha bokstavsordning: efternamnet bokstav för
// bokstav (DeChurch före de Wit, därför utan blanksteg), och verk utan år före dem med årtal.
const alla = /** @type {HTMLButtonElement} */ (document.getElementById('alla'));
const allaText = alla.textContent;
alla.addEventListener('click', async () => {
  /** @param {Element} r */
  const key = (r) => (r.textContent ?? '').replace(/^[^,.]+/, (namn) => namn.replace(/\s/g, '')).replace('(u.å.)', '(0)');
  const refs = [...body.querySelectorAll('td.apa .ref')].sort((a, b) => key(a).localeCompare(key(b), 'sv'));
  // Ett stycke per referens med hängande indrag, så att listan är färdig i Word.
  const html = refs.map((r) => `<p style="margin:0 0 0 1.27cm;text-indent:-1.27cm">${r.innerHTML}</p>`).join('');
  // Kvittot säger bara antalet: hela listan uppläst vore 42 referenser i ett svep.
  const klart = `Kopierat: ${refs.length} referenser i bokstavsordning`;
  const ok = await kopiera(refs.map((r) => r.textContent).join('\n'), html, klart);
  alla.textContent = ok ? klart : 'Kunde inte kopiera';
  setTimeout(() => { alla.textContent = allaText; }, 2500);
});

// Tio minuter före samtalet: fyra meningar blir en öppning. Texten kan gälla en namngiven medarbetare,
// därför bara textContent och ingen lagring.
const oppningForm = /** @type {HTMLFormElement} */ (document.getElementById('oppning-form'));
const oppningText = /** @type {HTMLElement} */ (document.getElementById('oppning-text'));
const exempel = [...oppningText.children];
const slutfraga = exempel[exempel.length - 1];
const duSager = /** @type {HTMLElement} */ (document.getElementById('ova-du'));

/**
 * Det besökaren skrev, färdigt att sätta efter meningens start.
 * @param {string} skrivet
 * @param {string} start
 */
const stada = (skrivet, start) => {
  // Hela starten eller slutet av den skrivs lätt en gång till: "Jag förstår att", "förstår att", "att".
  // Även med egen ordföljd: "Det betyder att".
  const upprepat = [start, start.replace('betyder det', 'det betyder')]
    .flatMap((s) => s.split(' ').map((_, i, ord) => ord.slice(i).join(' '))).join('|');
  return skrivet.replace(/\s+/g, ' ').trim()
    .replace(new RegExp(`^(?:${upprepat}|att)(?=[ .…]|$)`, 'i'), '')
    .replace(/^[ .…]+|[ .…!?,;:]+$/g, '')
    // Mitt i meningen nu. Inte "De": det kan vara ett efternamn, De Geer.
    .replace(/^(?:Jag|Du|Vi|Ni|Han|Hon|Hen|Det|Den|Man)(?= |$)/, (ord) => ord.toLowerCase());
};
const falten = [...oppningForm.querySelectorAll('textarea')];
/**
 * Ordtipset under fältet: första mallen som träffar. Ordgränsen är skriven så här för att \b inte kan å, ä och ö,
 * och för att lookbehind stoppar hela skriptet i äldre Safari.
 * @param {HTMLTextAreaElement} t
 */
const visaTips = (t) => {
  const text = t.value.replace(/\s+/g, ' ');
  const plats = /** @type {HTMLElement} */ (t.nextElementSibling);
  let nyckel = '';
  /** @type {DocumentFragment[]} */
  const nytt = [];
  for (const mall of /** @type {NodeListOf<HTMLTemplateElement>} */ (t.parentElement?.querySelectorAll('template') ?? [])) {
    const { monster, utom } = mall.dataset;
    // "inte alltid" och "inte med flit" är redan mjuka: de träffar utan grupp och hoppas över.
    const mjukt = utom ? `(?:${utom}) (?:${monster})|` : '';
    const ord = [...text.matchAll(new RegExp(`(?:^|[^\\p{L}])(?:${mjukt}(${monster}))(?!\\p{L})`, 'giu'))].find((m) => m[1])?.[1];
    if (!ord) continue;
    const tips = /** @type {DocumentFragment} */ (mall.content.cloneNode(true));
    /** @type {Element} */ (tips.querySelector('.ord')).textContent = ord;
    nyckel = `${mall.dataset.tips} ${ord}`;
    nytt.push(tips);
    break;
  }
  // Bara vid ändring: annars läser skärmläsaren upp samma tips vid varje tangent.
  if ((plats.dataset.visar ?? '') === nyckel) return;
  plats.dataset.visar = nyckel;
  plats.replaceChildren(...nytt);
};
const provaHard = /** @type {HTMLElement} */ (document.getElementById('prova-hard'));
const visaOppning = () => {
  falten.forEach(visaTips);
  // Knappen skriver över fälten, så den syns bara när alla är tomma. Här och inte med :has(), som äldre webbläsare saknar.
  provaHard.style.visibility = falten.some((t) => t.value) ? 'hidden' : '';
  const egna = falten.flatMap((t) => {
    const start = t.dataset.start ?? '', slut = stada(t.value, start);
    if (!slut) return [];
    const p = document.createElement('p');
    p.textContent = `${start} ${slut}.`;
    return [p];
  });
  oppningText.replaceChildren(...(egna.length ? [...egna, slutfraga] : exempel));
  duSager.textContent = [...oppningText.children].slice(-2).map((p) => p.textContent).join(' ');
  for (const e of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.exempel'))) {
    // Märkningen står kvar så länge något fält är det påhittade hårda exemplet: ingen ska ta det för sin egen öppning.
    e.hidden = egna.length > 0 && !falten.some((t) => t.value === t.dataset.hard);
  }
};
oppningForm.addEventListener('input', visaOppning);
visaOppning(); // det som skrevs innan skriptet kom
oppningForm.addEventListener('reset', () => setTimeout(visaOppning)); // reset körs innan fälten töms
provaHard.addEventListener('click', () => {
  for (const t of falten) t.value = t.dataset.hard ?? '';
  visaOppning();
  falten[0].focus({ preventScroll: true }); // knappen försvinner
  falten[0].parentElement?.scrollIntoView(); // överst: tipset under fältet ska synas, även med tangentbordet uppe
});

// Vad samtalet gäller: byter exemplet, ledtexterna och den hårda öppningen, aldrig det besökaren själv har skrivit.
const situationsknappar = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.situationer button'));
/** @param {HTMLElement} vald */
const visaSituation = (vald) => {
  for (const k of situationsknappar) k.setAttribute('aria-pressed', String(k === vald));
  /** @type {string[]} */
  const mjuka = JSON.parse(vald.dataset.exempel ?? '');
  /** @type {string[]} */
  const harda = JSON.parse(vald.dataset.hard ?? '');
  falten.forEach((t, i) => {
    // Värdet före data-hard: annars ser en påhittad hård mening ut som besökarens egen och tappar märkningen "Exempel".
    if (t.value && t.value === t.dataset.hard) t.value = harda[i];
    t.dataset.hard = harda[i];
    t.placeholder = mjuka[i];
    exempel[i].textContent = `${t.dataset.start} ${mjuka[i]}.`;
  });
  visaOppning();
};
for (const k of situationsknappar) k.addEventListener('click', () => visaSituation(k));

const stor = /** @type {HTMLDialogElement} */ (document.getElementById('stor'));
const visaStort = /** @type {HTMLElement} */ (document.getElementById('visa-stort'));
visaStort.addEventListener('click', () => {
  stor.querySelector('.oppning-text')?.replaceChildren(...[...oppningText.children].map((p) => p.cloneNode(true)));
  stor.showModal();
  stor.scrollTop = 0;
  document.getElementById('stor-rubrik')?.focus({ preventScroll: true }); // annars hamnar fokus på Stäng, efter texten
});
// Safari ger inte en klickad knapp fokus, så webbläsaren har inget att gå tillbaka till.
stor.addEventListener('close', () => visaStort.focus({ preventScroll: true }));

const kopieraOppning = /** @type {HTMLElement} */ (document.getElementById('kopiera-oppning'));
kopieraOppning.addEventListener('click', async () => {
  const ok = await kopiera([...oppningText.children].map((p) => p.textContent).join(' '), oppningText.innerHTML, 'Kopierat: öppningen');
  kopieraOppning.textContent = ok ? 'Kopierat' : 'Kunde inte kopiera';
  setTimeout(() => { kopieraOppning.textContent = 'Kopiera'; }, 2500);
});

// Öva på svaret: en reaktion i taget. Svaren öppnas och stängs av webbläsaren själv, som i övningen.
const ova = /** @type {HTMLElement} */ (document.getElementById('ova'));
const reaktionsknappar = /** @type {NodeListOf<HTMLElement>} */ (ova.querySelectorAll('[data-reaktion]'));
/** @param {HTMLElement} vald */
const visaReaktion = (vald) => {
  for (const d of ova.querySelectorAll('details')) d.open = false;
  for (const k of reaktionsknappar) k.setAttribute('aria-pressed', String(k === vald));
  for (const r of /** @type {NodeListOf<HTMLElement>} */ (ova.querySelectorAll('.reaktion'))) r.hidden = r.id !== vald.dataset.reaktion;
};
for (const k of reaktionsknappar) k.addEventListener('click', () => visaReaktion(k));
oppningForm.addEventListener('reset', () => visaReaktion(reaktionsknappar[0]));

// Övningen: visa ett läge i taget. Svaren öppnas och stängs av webbläsaren själv (details med samma name).
const ovning = /** @type {HTMLElement} */ (document.getElementById('ovning'));
ovning.addEventListener('click', (e) => {
  const knapp = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('button[data-till]'));
  if (!knapp) return;
  if ('borjaOm' in knapp.dataset) for (const d of ovning.querySelectorAll('details')) d.open = false;
  for (const l of /** @type {NodeListOf<HTMLElement>} */ (ovning.querySelectorAll('.lage'))) l.hidden = l.id !== knapp.dataset.till;
  const rubrik = /** @type {HTMLElement} */ (ovning.querySelector('.lage:not([hidden]) h3'));
  rubrik.focus({ preventScroll: true });
  rubrik.scrollIntoView({ block: 'nearest' });
});

// Din egen konflikt: det högsta ikryssade steget gäller, även om lägre rutor är tomma. Alla råd ligger färdiga i HTML:en.
const kryssform = /** @type {HTMLFormElement} */ (document.querySelector('.egen'));
const liknar = /** @type {HTMLElement} */ (kryssform.querySelector('.liknar'));
const liknarTom = liknar.textContent;
const visaSteg = () => {
  const steg = /** @type {HTMLInputElement | undefined} */ ([...kryssform.querySelectorAll('input:checked')].at(-1))?.value;
  for (const li of kryssform.querySelectorAll('.trappa li')) {
    if (li.textContent === steg) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  }
  let text = liknarTom;
  for (const r of /** @type {NodeListOf<HTMLElement>} */ (kryssform.querySelectorAll('.rad'))) {
    r.hidden = r.dataset.steg !== steg;
    if (!r.hidden) text = r.dataset.liknar ?? '';
  }
  // Bara vid ändring: annars läser skärmläsaren upp samma steg igen när ett lägre kryss sätts.
  if (liknar.textContent !== text) liknar.textContent = text;
};
kryssform.addEventListener('change', visaSteg);
kryssform.addEventListener('reset', () => setTimeout(visaSteg)); // reset körs innan rutorna töms
kryssform.addEventListener('submit', (e) => e.preventDefault()); // Enter i en ruta skickar annars formuläret och laddar om sidan

// Utfallet ska synas direkt: svaret ovanför stängs och drar sidan uppåt, och längst ner öppnas utfallet under kanten.
// toggle bubblar inte, därför fångas den på vägen ner.
for (const del of [ova, ovning]) del.addEventListener('toggle', (e) => {
  const svar = /** @type {HTMLDetailsElement} */ (e.target);
  if (svar.open) svar.scrollIntoView({ block: 'nearest' });
}, true);
