// check_page.js: öppnar den byggda sidan i en riktig webbläsare och prövar sortering, kopiering och mobilbredd.
// Kör: node check_page.js [skärmdump.png]   Krav: playwright (npm i -g playwright)
// Ger: en rad PASS eller FAIL med det som skilde, exit 1 vid fel.
// Ingen server: alla anrop fångas och besvaras från en fast lista filer, så inget utanför listan går att läsa.
const fs = require('fs');
const path = require('path');

function loadPlaywright() {
  for (const p of ['playwright', path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')]) {
    try { return require(p); } catch (_) {}
  }
  console.error('playwright saknas. Installera med: npm i -g playwright');
  process.exit(2);
}

const FILES = {
  '/konflikt/': [path.join(__dirname, 'index.html'), 'text/html'],
  '/konflikt/app.js': [path.join(__dirname, 'app.js'), 'text/javascript'],
  '/style.css': [process.env.STYLE_CSS || path.join(__dirname, '..', 'elwyndaz.github.io', 'style.css'), 'text/css'], // STYLE_CSS: i en worktree ligger syskonrepot inte bredvid
};

(async () => {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('js-fel: ' + e.message));
  await page.route('**/*', (route) => {
    const hit = FILES[new URL(route.request().url()).pathname];
    return hit ? route.fulfill({ body: fs.readFileSync(hit[0]), contentType: hit[1] }) : route.abort();
  });
  await page.goto('http://localhost/konflikt/');

  const sortBy = (name) => page.locator('thead').getByRole('button', { name, exact: true });
  const first = () => page.locator('tbody tr').first().locator('td.text').innerText();
  const lastYear = () => page.locator('tbody tr').last().locator('td').nth(4).innerText();
  const expect = (what, got, want) => { if (got !== want) errors.push(`${what}: fick ${JSON.stringify(got)}, väntade ${JSON.stringify(want)}`); };

  expect('antal rader', await page.locator('tbody tr').count(), JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json'), 'utf8')).length);
  expect('startordning', await first(), 'Jordan, Konfliktkunskapens ABC');
  // Cloudflare cachar app.js i 4 timmar: adressen ska bära hashen av den aktuella filen, annars får besökare den gamla.
  // Räknat på LF, som Pages serverar: en Windows-worktree har CRLF och gav en annan hash för samma fil.
  expect('app.js-version', await page.locator('script[src^="app.js"]').getAttribute('src'), 'app.js?v=' + require('crypto').createHash('sha256').update(fs.readFileSync(FILES['/konflikt/app.js'][0], 'utf8').replaceAll('\r\n', '\n')).digest('hex').slice(0, 8));
  // Förhandsbilden vid delning stod med ett fast antal texter och följde inte med när en källa lades till.
  expect('description = og:description', await page.evaluate(() => document.querySelector('meta[name=description]')?.getAttribute('content') ?? null), await page.locator('meta[property="og:description"]').getAttribute('content'));
  expect('antal i og:description', (await page.locator('meta[property="og:description"]').getAttribute('content') || '').split(' ')[0], String(await page.locator('tbody tr').count()));

  const cit = sortBy('Citeringar');
  await cit.click();
  expect('citeringar stigande', await first(), 'Scheppa-Lahyani & Zapf');
  await cit.click();
  expect('citeringar fallande', await first(), 'de Wit m.fl.');
  expect('aria-sort', await page.locator('th[aria-sort]').count(), 1);

  const ar = sortBy('År');
  await ar.click();
  expect('år stigande', await first(), 'Glasl');
  expect('tomt år sist (stigande)', await lastYear(), 'u.å.');
  await ar.click();
  expect('tomt år sist (fallande)', await lastYear(), 'u.å.');

  await sortBy('Text').click();
  expect('svensk bokstavsordning, Å sist', await page.locator('tbody tr').last().locator('td.text').innerText(), 'Ågotnes m.fl.');

  const row = page.locator('tbody tr', { hasText: 'Yuan m.fl.' });
  const titel = row.locator('td.titel a').first();
  expect('titelns länk', await titel.getAttribute('href'), 'https://doi.org/10.1037/apl0001315');
  expect('titelns text', (await titel.innerText()).slice(0, 38), 'The paradox of team conflict revisited');
  expect('ingen länkkolumn kvar', await page.locator('thead th').count(), 11);
  // Klicket returnerar innan den asynkrona skrivningen är klar: vänta på klassen som sätts efteråt.
  const copy = async (label) => {
    await row.getByRole('button', { name: label }).click();
    await row.locator(`button.klar[aria-label^="${label}"]`).waitFor();
  };
  // 126 kopieringsknappar hade tre namn: med skärmläsare eller röststyrning gick det inte att veta vilken källa knappen gällde.
  const namn = await page.locator('button.kopiera').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label')));
  expect('kopieringsknappar med unikt namn', new Set(namn).size, namn.length);
  expect('knappnamnet säger källan', await row.locator('td.apa button.kopiera').getAttribute('aria-label'), 'Kopiera APA-referensen för Yuan m.fl. (2026)');
  await copy('Kopiera hänvisningen inom parentes');
  expect('kopierad parentes', await page.evaluate(() => navigator.clipboard.readText()), '(Yuan m.fl., 2026)');
  await copy('Kopiera hänvisningen i löptext');
  expect('kopierad löptext', await page.evaluate(() => navigator.clipboard.readText()), 'Yuan m.fl. (2026)');
  expect('löptext skriver och, parentes &', await page.locator('#oneill-mclarnon-2018 td.kort .ref').allInnerTexts().then((t) => t.join(' | ')), "O'Neill och McLarnon (2018) | (O'Neill & McLarnon, 2018)");
  await copy('Kopiera APA-referensen');
  const html = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return (await item.getType('text/html')).text();
  });
  if (!html.includes('<i>Journal of Applied Psychology, 111</i>')) errors.push('kursiven följde inte med i kopian: ' + html.slice(0, 120));

  // Hela listan: en referens per rad i APA:s bokstavsordning, kursiven med, och kvittot säger bara antalet.
  const antal = await page.locator('tbody tr').count();
  await page.getByRole('button', { name: 'Kopiera hela referenslistan' }).click();
  await page.locator('#alla', { hasText: 'Kopierat' }).waitFor();
  await page.waitForFunction(() => document.getElementById('status')?.textContent?.includes('referenser'));
  expect('kvitto för hela listan', await page.locator('#status').textContent(), `Kopierat: ${antal} referenser i bokstavsordning`);
  const lista = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return { text: await navigator.clipboard.readText(), html: await (await item.getType('text/html')).text() };
  });
  const rader = lista.text.split('\n');
  const plats = (/** @type {string} */ b) => rader.findIndex((r) => r.startsWith(b));
  expect('hela listan: antal', rader.length, antal);
  expect('hela listan: stycken i html', lista.html.split('<p ').length - 1, antal);
  expect('hela listan: först och sist', rader[0].slice(0, 6) + ' ' + rader[antal - 1].slice(0, 7), 'Almost Ågotnes');
  expect('hela listan: ordning (DeChurch, de Wit; Jordan u.å., 2002, 2013, 2014; Zahlquist, Zapf)',
    ['DeChurch', 'de Wit', 'Jordan, T. (u.å.)', 'Jordan, T. (2002)', 'Jordan, T. (2013)', 'Jordan, T. (2014)', 'Zahlquist', 'Zapf'].map(plats).every((p, i, a) => p >= 0 && (i === 0 || p > a[i - 1])), true);
  if (!lista.html.includes('<i>Journal of Applied Psychology, 111</i>')) errors.push('kursiven följde inte med i hela listan');

  // Tvingade färger (Windows kontrastteman) tog bort kvittots bakgrund: kopierad och okopierad knapp såg likadana ut.
  await page.emulateMedia({ forcedColors: 'active' });
  const kvittoSyns = await page.evaluate(() => {
    const k = document.querySelector('button.kopiera');
    if (!k) return false;
    const fore = getComputedStyle(k).backgroundColor;
    k.classList.add('klar');
    const efter = getComputedStyle(k).backgroundColor;
    k.classList.remove('klar');
    return fore !== efter && !/rgba\(\d+, \d+, \d+, 0\)/.test(efter) && efter !== getComputedStyle(document.body).backgroundColor;
  });
  if (!kvittoSyns) errors.push('kopieringskvittot syns inte i tvingade färger');
  await page.emulateMedia({ forcedColors: 'none' });

  // WCAG 1.4.3: liten text i nedladdningsrutan ska ha minst 4,5:1 mot rutans bakgrund.
  const kontrast = await page.evaluate(() => {
    const lum = (/** @type {string} */ c) => {
      const [r, g, b] = (c.match(/[\d.]+/g) || []).slice(0, 3).map((v) => { const s = +v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ruta = document.querySelector('.hamta'), text = document.querySelector('.hamta .eyebrow');
    if (!ruta || !text) return 0;
    const [a, b] = [lum(getComputedStyle(text).color), lum(getComputedStyle(ruta).backgroundColor)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
  if (kontrast < 4.5) errors.push(`kontrast .hamta .eyebrow ${kontrast.toFixed(2)}:1, kravet är 4,5:1`);

  // Tryckytor minst 44 px: nedladdningslänken och kopieringsknappen (36 px synlig, 44 px via ::before).
  const yta = await page.evaluate(() => {
    const lank = document.querySelector('.hamta p a'), knapp = document.querySelector('button.kopiera');
    if (!lank || !knapp) return 'saknas';
    knapp.scrollIntoView({ block: 'center' });
    const r = knapp.getBoundingClientRect();
    const fore = getComputedStyle(knapp, '::before');
    const traff = [[r.left - 3, r.top - 3], [r.left - 3, r.bottom + 3]].every(([x, y]) => document.elementFromPoint(x, y) === knapp);
    return `${lank.getBoundingClientRect().height >= 44} ${traff && parseFloat(fore.width) >= 44 && parseFloat(fore.height) >= 44}`;
  });
  expect('tryckytor 44 px (länk, knapp)', yta, 'true true');

  await sortBy('#').click();
  await page.evaluate(() => { scrollTo(0, 0); document.querySelector('.tabellram')?.scrollTo(0, 0); });
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  // På en bred skärm ska hela tabellen rymmas: ingen sidrullning i ramen. 1440 px får rulla, 1920 får inte.
  for (const width of [1920, 2560]) {
    await page.setViewportSize({ width, height: 1080 });
    const extra = await page.evaluate(() => { const r = document.querySelector('.tabellram'); return r ? r.scrollWidth - r.clientWidth : -1; });
    if (extra !== 0) errors.push(`tabellen rullar i sidled vid ${width}px (${extra}px för bred)`);
    if (process.argv[2]) await page.screenshot({ path: process.argv[2].replace('.png', `-${width}.png`) });
  }
  // Utskrift (Ctrl+P, A4 stående, ca 718 px): ramens max-height och overflow klippte till 7 av 42 rader och halva APA-kolumnen.
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 718, height: 1040 });
  const klipp = await page.evaluate(() => { const r = document.querySelector('.tabellram'); return r ? [r.scrollHeight - r.clientHeight, r.scrollWidth - r.clientWidth] : [-1, -1]; });
  if (klipp[0] || klipp[1]) errors.push(`utskriften klipper tabellen: ${klipp[0]}px rader och ${klipp[1]}px kolumner döljs`);
  // Sajtens klistrade sidhuvud trycktes ovanpå rad 1 och 2 när besökaren hade rullat ner till tabellen före Ctrl+P.
  expect('sidhuvudet i utskrift', await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.querySelector('.site-header'))).position), 'static');
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize({ width: 375, height: 800 });
  // Datumet i överraden bröts vid bindestrecket i mobil ("2026-" / "09-18").
  const datum = await page.evaluate(() => [...document.querySelectorAll('.datum')].filter((d) => d.getClientRects().length > 1).length);
  if (datum || !(await page.locator('.page-head .datum').count())) errors.push(`datum brutet över rader i mobilvy (${datum})`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) errors.push(`sidan är ${overflow}px bredare än skärmen i mobilvy`);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2].replace('.png', '-mobil.png') });

  // Tangentbord: varje fokusstopp i tabellen ska synas, inte ligga bakom den klistrade textkolumnen eller utanför ramen.
  await page.emulateMedia({ reducedMotion: 'reduce' }); // sajtens mjuka rullning av, annars mäts mitt i rörelsen
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.reload();
    // Kolumnrubrikerna, framåt och bakåt: bakåt låg År och Citeringar helt bakom den klistrade Text-rubriken.
    await page.locator('thead button').first().focus();
    const rubriker = [];
    for (let i = 1; i < 21; i++) {
      await page.keyboard.press(i < 11 ? 'Tab' : 'Shift+Tab');
      rubriker.push(await page.evaluate(() => {
        const a = document.activeElement, q = a?.getBoundingClientRect();
        if (!a?.closest('thead') || !q) return '';
        return [0.1, 0.9].every((f) => a.contains(document.elementFromPoint(q.left + q.width * f, q.top + q.height / 2))) ? '' : a.textContent;
      }));
    }
    expect(`dolda kolumnrubriker vid tabbning, ${width}px`, rubriker.filter(Boolean).join(', '), '');
    await page.locator('thead button').last().focus();
    let dolda = 0;
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      dolda += await page.evaluate(() => {
        const a = document.activeElement, q = a?.getClientRects()[0];
        if (!a || !q || !a.closest('tbody')) return 0;
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return hit && a.contains(hit) ? 0 : 1;
      });
    }
    if (dolda) errors.push(`${dolda} av 30 fokusstopp dolda vid ${width}px`);
    // WebKit och Firefox rullar fönstret så att ramen hamnar överst, under sajtens klistrade sidhuvud. Samma läge här:
    // översta radens första tabbstopp får inte ligga bakom sidhuvudet.
    await page.reload();
    await page.locator('thead button').last().focus();
    await page.evaluate(() => scrollTo(0, scrollY + (document.querySelector('.tabellram')?.getBoundingClientRect().top ?? 0)));
    await page.keyboard.press('Tab');
    const underHuvud = await page.evaluate(() => {
      const a = document.activeElement, q = a?.getClientRects()[0];
      const hit = q && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return hit && a?.contains(hit) ? '' : `${a?.tagName} döljs av ${hit?.className}`;
    });
    if (underHuvud) errors.push(`översta raden vid ${width}px: ${underHuvud}`);
  }

  // Länk till en enskild källa: raden ska finnas, märkas ut och synas (inte ligga under sidhuvudet eller tabellhuvudet).
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('about:blank'); // ny inladdning, så som den som följer länken kommer
    await page.goto('http://localhost/konflikt/#jordan-2014');
    expect(`#jordan-2014 vid ${width}px`, await page.evaluate(() => {
      const tr = document.querySelector('tr:target'), td = tr?.querySelector('td.text'), q = td?.getBoundingClientRect();
      if (!tr || !td || !q) return 'ingen rad';
      const hit = document.elementFromPoint(q.left + 20, q.top + 5);
      // Sajtens scroll-padding-top tar sidhuvudet; raden ska bara klara tabellhuvudet, inte få ett dubbelt avstånd.
      const gap = q.top - (document.querySelector('.kallor thead th')?.getBoundingClientRect().bottom ?? 0);
      return `${td.textContent} ${td.contains(hit) ? 'syns' : 'dold'} ${getComputedStyle(/** @type {HTMLTableRowElement} */ (tr).cells[0]).boxShadow !== 'none' ? 'märkt' : 'omärkt'} ${gap >= 0 && gap <= 24 ? 'nära' : `${Math.round(gap)} px under tabellhuvudet`}`;
    }), 'Jordan, Organisationsdiagnos syns märkt nära');
  }
  // Första besöket med långsamma typsnitt: raden gled 39 px in under tabellhuvudet när de byttes in. Den som redan har rullat
  // vidare när typsnitten kommer ska inte ryckas tillbaka till den länkade raden.
  for (const rullat of [false, true]) {
    const sen = await browser.newPage({ viewport: { width: 1440, height: 844 } });
    await sen.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      const font = /^\/fonts\/[\w-]+\.(css|woff2)$/.exec(url.pathname);
      if (font?.[1] === 'woff2') await new Promise((r) => setTimeout(r, 1200));
      const hit = font ? [path.join(path.dirname(FILES['/style.css'][0]), url.pathname), font[1] === 'css' ? 'text/css' : 'font/woff2'] : FILES[url.pathname];
      return hit ? route.fulfill({ body: fs.readFileSync(hit[0]), contentType: hit[1] }) : route.abort();
    });
    await sen.goto('http://localhost/konflikt/#jordan-2014', { waitUntil: 'commit' });
    await sen.locator('tr:target').waitFor();
    if (rullat) { await sen.waitForTimeout(500); await sen.mouse.move(700, 500); await sen.mouse.wheel(0, 2500); }
    await sen.waitForTimeout(2500);
    const gap = await sen.evaluate(() => Math.round((document.querySelector('tr:target')?.getBoundingClientRect().top ?? 0) - (document.querySelector('.kallor thead th')?.getBoundingClientRect().bottom ?? 0)));
    if (rullat ? gap > -1000 : gap < 0 || gap > 24) errors.push(`#jordan-2014 med sena typsnitt${rullat ? ', besökaren har rullat vidare' : ''}: raden ${gap} px från tabellhuvudet`);
    await sen.close();
  }
  expect('unika rad-id', await page.evaluate(() => new Set([...document.querySelectorAll('tbody tr')].map((r) => r.id)).size), await page.locator('tbody tr').count());

  // Fri fulltext: en länk under titeln för just de poster som har "oa" i sources.json, och den pekar dit.
  const medOa = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json'), 'utf8')).filter((/** @type {{oa?: string}} */ r) => r.oa);
  expect('Fri fulltext, länkar i ordning', await page.evaluate(() => [...document.querySelectorAll('tbody tr')].sort((a, b) => Number(a.cells[0].textContent) - Number(b.cells[0].textContent))
    .flatMap((r) => [...r.querySelectorAll('td.titel a.fri')].map((a) => `${a.textContent} ${a.getAttribute('href')}`)).join('\n')), medOa.map((/** @type {{oa: string}} */ r) => 'Fri fulltext ' + r.oa).join('\n'));
  expect('Fri fulltext, lägsta tryckyta 44 px', await page.evaluate(() => Math.min(...[...document.querySelectorAll('td.titel a.fri')].map((a) => a.getBoundingClientRect().height)) >= 44), true);
  // Engelska titlar märkta med språk, i båda kolumnerna: annars läses de upp med svenskt uttal.
  const engelska = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json'), 'utf8')).filter((/** @type {{sprak?: string}} */ r) => !r.sprak).length;
  expect('titlar med lang=en (Titel, APA)', await page.evaluate(() => ['td.titel a[lang=en]', 'td.apa .ref span[lang=en]'].map((s) => document.querySelectorAll(s).length).join()), `${engelska},${engelska}`);
  expect('svensk titel utan lang', await page.locator('#jordan-2014 [lang]').count(), 0);
  if (!medOa.length) errors.push('ingen post har oa i sources.json: kör refresh.py');

  // COinS för Zotero: en span per rad, och Yuan-raden bär titel, tre författare, tidskrift och DOI.
  const coins = await page.evaluate(() => [...document.querySelectorAll('tbody tr')].map((r) => r.querySelectorAll('span.Z3988[title]').length === 1 ? r.id : '').filter(Boolean).length);
  expect('COinS per rad', coins, await page.locator('tbody tr').count());
  const kev = new URLSearchParams(await page.locator('#yuan-2026 span.Z3988').getAttribute('title') || '');
  expect('COinS för Yuan m.fl.', [kev.get('rft.atitle')?.slice(0, 38), kev.getAll('rft.au').join('; '), kev.get('rft.jtitle'), kev.get('rft.volume'), kev.get('rft.issue'), kev.get('rft.pages'), kev.get('rft.date'), kev.get('rft_id')].join(' | '),
    'The paradox of team conflict revisited | Yuan, Z.; Yin, J.; Sun, J. | Journal of Applied Psychology | 111 | 2 | 195–224 | 2026 | info:doi/10.1037/apl0001315');
  expect('COinS syns inte', await page.evaluate(() => [...document.querySelectorAll('span.Z3988')].filter((s) => s.getClientRects().length && s.getBoundingClientRect().width).length), 0);

  // Utan urklipp ska sidan säga att kopieringen misslyckades, inte kasta ett ohanterat fel.
  const utan = await browser.newPage();
  utan.on('pageerror', (e) => errors.push('js-fel utan urklipp: ' + e.message));
  await utan.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await utan.route('**/*', (route) => {
    const hit = FILES[new URL(route.request().url()).pathname];
    return hit ? route.fulfill({ body: fs.readFileSync(hit[0]), contentType: hit[1] }) : route.abort();
  });
  await utan.goto('http://localhost/konflikt/');
  await utan.locator('button.kopiera').first().click();
  await utan.waitForFunction(() => document.getElementById('status')?.textContent !== '', null, { timeout: 2000 }).catch(() => {});
  expect('kvitto utan urklipp', await utan.locator('#status').textContent(), 'Kunde inte kopiera. Markera texten och kopiera för hand.');
  // Och det ska synas, inte bara läsas upp: hela rutan inom fönstret, överst, även i mobil.
  for (const width of [320, 1280]) {
    await utan.setViewportSize({ width, height: 700 });
    expect(`felet syns vid ${width}px`, await utan.evaluate(() => {
      const s = document.getElementById('status'), q = s?.getBoundingClientRect();
      return !!s && !!q && q.width > 200 && q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) === s;
    }), true);
  }

  // Övningen "Vad gör du?": fyra lägen, tre svar i varje, ett läge i taget.
  const ovn = JSON.parse(fs.readFileSync(path.join(__dirname, 'ovning.json'), 'utf8'));
  // Första läget är det valda från start: proven nedan läser dess meningar på fälten.
  for (const [i, f] of ovn.oppning.falt.entries()) { f.exempel = ovn.oppning.situationer[0].exempel[i]; f.hard = ovn.oppning.situationer[0].hard[i]; }
  const prov = async (/** @type {any} */ val) => {
    const sida = await browser.newPage(val);
    sida.on('pageerror', (/** @type {Error} */ e) => errors.push('js-fel i övningen: ' + e.message));
    await sida.route('**/*', (/** @type {any} */ route) => {
      const hit = FILES[new URL(route.request().url()).pathname];
      return hit ? route.fulfill({ body: fs.readFileSync(hit[0]), contentType: hit[1] }) : route.abort();
    });
    await sida.goto('http://localhost/konflikt/');
    return sida;
  };
  const synliga = (/** @type {any} */ sida) => sida.locator('.lage:visible').evaluateAll((/** @type {Element[]} */ l) => l.map((x) => x.id).join());
  if (!(await page.locator('#ovning').count())) errors.push('övningen saknas på sidan');
  else {
    for (const width of [320, 393, 1280]) {
      const o = await prov({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      expect(`övningen vid ${width}px: synligt från start`, `${await synliga(o)} ${await o.locator('#ovning .svar summary:visible').count()} svar`, 'lage-1 3 svar');
      // Musklick: konsekvens, varför och källa visas, och nästa svar stänger det förra.
      const svar = o.locator('#lage-1 details');
      await svar.nth(0).locator('summary').click();
      const s = ovn.lagen[0].svar[0];
      expect(`öppnat svar vid ${width}px`, `${await svar.nth(0).locator('.hander').innerText()} ${await svar.nth(0).locator('.varfor').innerText()} ${await svar.nth(0).locator('.kalla').innerText()}`, `${s.hander} ${s.varfor} Källa: Yeomans m.fl. (2020)`);
      await svar.nth(1).locator('summary').click();
      expect(`ett svar öppet i taget vid ${width}px`, await svar.evaluateAll((/** @type {HTMLDetailsElement[]} */ d) => d.map((x) => Number(x.open)).join()), '0,1,0');
      // Utfallet syns var i fönstret man än trycker: högt upp drog det förra svaret, som stängs, med sig sidan uppåt,
      // och längst ner öppnades utfallet nedanför kanten.
      for (const [lage, y] of [['högt upp', 110], ['längst ner', 745]]) {
        await svar.evaluateAll((/** @type {HTMLDetailsElement[]} */ d, /** @type {boolean} */ forra) => d.forEach((x, i) => { x.open = forra && i === 1; }), lage === 'högt upp');
        await svar.nth(2).locator('summary').evaluate((/** @type {Element} */ e, /** @type {number} */ till) => scrollBy({ top: e.getBoundingClientRect().top - till, behavior: 'instant' }), y);
        await svar.nth(2).locator('summary').click();
        await o.waitForTimeout(200);
        expect(`utfallet av ett svar ${lage} vid ${width}px`, await svar.nth(2).evaluate((/** @type {Element} */ d) => ['.hander', '.kalla'].map((v) => {
          const e = d.querySelector(v), q = e?.getBoundingClientRect();
          return !!e && !!q && e.contains(document.elementFromPoint(q.left + 5, q.top + q.height / 2)) ? 'syns' : 'dold';
        }).join()), 'syns,syns');
      }
      // Tangentbord: framåt till slutet, bakåt ett steg, och börja om. Fokus ska ligga på det nya lägets rubrik, synligt.
      const tryck = async (/** @type {string} */ namn) => {
        await o.locator('.lage-nav button:visible', { hasText: namn }).focus();
        await o.keyboard.press('Enter');
        return o.evaluate(() => {
          const a = document.activeElement, q = a?.getBoundingClientRect();
          const syns = !!a && !!q && a.contains(document.elementFromPoint(q.left + 5, q.top + q.height / 2));
          return `${a?.tagName} ${a?.closest('.lage')?.id} ${syns ? 'syns' : 'dold'}`;
        });
      };
      const matt = async () => {
        const fel = await o.evaluate(() => [...document.querySelectorAll('.hopp a, .ovning summary, .ovning button, .ovning .kalla')]
          .filter((e) => { const h = e.getBoundingClientRect().height; return h > 0 && h < 44; }).map((e) => e.textContent).join(', '));
        expect(`tryckytor under 44 px i övningen vid ${width}px`, fel, '');
        expect(`sidrullning i övningen vid ${width}px`, await o.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      };
      await matt();
      for (const [namn, till] of [['Nästa läge', 'lage-2'], ['Nästa läge', 'lage-3'], ['Föregående', 'lage-2'], ['Nästa läge', 'lage-3'], ['Nästa läge', 'lage-4'], ['Fyra saker', 'lage-5'], ['Börja om', 'lage-1']]) {
        expect(`${namn} till ${till} vid ${width}px`, `${await tryck(namn)} ${await synliga(o)}`, `H3 ${till} syns ${till}`);
        await matt();
      }
      expect(`Börja om stänger svaren vid ${width}px`, await o.locator('.ovning details[open]').count(), 0);

      // Källänken går till rätt rad, märkt och synlig, även när tabellen är sorterad och rullad.
      await o.locator('thead').getByRole('button', { name: 'Citeringar', exact: true }).click();
      await o.evaluate(() => document.querySelector('.tabellram')?.scrollTo(0, 3000));
      await svar.nth(2).locator('summary').click();
      await svar.nth(2).locator('.kalla').click();
      expect(`källänk efter sortering vid ${width}px`, await o.evaluate(() => {
        const tr = /** @type {HTMLTableRowElement | null} */ (document.querySelector('tr:target')), q = tr?.cells[2].getBoundingClientRect();
        if (!tr || !q) return 'ingen rad';
        // Vid 320 px kan textkolumnen ligga utanför i sidled: mät i första cellen.
        const c = tr.cells[0].getBoundingClientRect();
        return `${tr.id} ${tr.cells[0].contains(document.elementFromPoint(c.left + c.width / 2, c.top + 6)) ? 'syns' : 'dold'} ${getComputedStyle(tr.cells[0]).boxShadow !== 'none' ? 'märkt' : 'omärkt'}`;
      }), 'jordan-ua syns märkt');
      await o.close();
    }
    expect('källänkar utan rad i tabellen', await page.evaluate(() => [...document.querySelectorAll('.ovning .kalla[href^="#"]')].map((a) => a.getAttribute('href') ?? '').filter((h) => !document.querySelector('tbody tr' + h)).join()), '');
    expect('antal källänkar', await page.locator('#ovning .kalla').count(), 12);
    // Utan skript ska allt gå att läsa, utan döda knappar.
    const utanJs = await prov({ viewport: { width: 393, height: 800 }, javaScriptEnabled: false });
    expect('lägen utan skript', `${await synliga(utanJs)} ${await utanJs.locator('.lage-nav:visible').count()}`, 'lage-1,lage-2,lage-3,lage-4,lage-5 0');
    await utanJs.close();
    // Aktuellt steg ska skilja sig från de andra även i tvingade färger, och övningen ska inte skrivas ut.
    const o = await prov({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' });
    expect('aktuellt steg i tvingade färger', await o.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('#lage-1 .trappa li')].map((l) => getComputedStyle(l).backgroundColor);
      return a !== b;
    }), true);
    await o.emulateMedia({ media: 'print' });
    expect('övningen i utskrift', await o.locator('.ovning:visible, .hopp:visible').count(), 0);
    await o.close();
  }

  // "Tio minuter före samtalet": fyra meningar blir en öppning. Texten kan gälla en namngiven medarbetare: inget får lämna sidan.
  /** Det besökaren ser i sektionen eller den stora vyn: märkningen Exempel och meningarna. */
  const las = (/** @type {any} */ sida, /** @type {string} */ var_) => sida.locator(var_).evaluate((/** @type {Element} */ r) =>
    ([...r.querySelectorAll('.exempel')].some((e) => e.getClientRects().length) ? 'Exempel: ' : '') + [...(r.querySelector('.oppning-text')?.children ?? [])].map((p) => p.textContent).join(' '));
  if (!(await page.locator('#oppning').count())) errors.push('öppningen saknas på sidan');
  else {
    const o = ovn.oppning;
    const mening = (/** @type {number} */ i, /** @type {string} */ slut) => `${o.falt[i].start} ${slut}.`;
    const exemplet = [...o.falt.map((/** @type {any} */ f, /** @type {number} */ i) => mening(i, f.exempel)), o.fraga].join(' ');
    expect('exemplet i ovning.json', exemplet, 'Jag förstår att du har haft mycket att göra i höst. Jag har sett att rapporten har kommit in sent tre gånger. För mig betyder det att jag måste svara kunden utan siffror. Jag skulle vilja att vi bestämmer en dag som håller. Hur ser du på det?');
    for (const width of [320, 393, 1280]) {
      const d = await prov({ viewport: { width, height: 852 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
      const falt = d.locator('#oppning textarea');
      const syns = (/** @type {string} */ v) => d.locator(v).first().evaluate((/** @type {Element} */ e) => {
        const q = e.getBoundingClientRect(), huvud = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
        return q.top >= huvud && q.bottom <= innerHeight;
      });
      const text = async (/** @type {string} */ vad, /** @type {string} */ vantat) => expect(`${vad} vid ${width}px`, await las(d, '.forbered'), vantat);
      if (width !== 320) expect(`rubriken syns direkt vid ${width}px`, await syns('#oppning h2'), true);
      expect(`första hopplänken vid ${width}px`, await d.locator('.hopp a').first().getAttribute('href'), '#oppning');
      await d.locator('.hopp a').first().click();
      expect(`första fältet syns vid ${width}px`, `${await syns('#oppning h2')} ${await syns('#oppning textarea')}`, 'true true');
      const anrop = /** @type {string[]} */ ([]);
      d.on('request', (/** @type {any} */ r) => anrop.push(r.url()));
      await text('före', 'Exempel: ' + exemplet);
      await falt.nth(1).fill('mötet blev inställt');
      await text('bara fält 2', `${mening(1, 'mötet blev inställt')} ${o.fraga}`);
      await falt.nth(1).fill(' \n  ');
      await text('bara blanksteg', 'Exempel: ' + exemplet);
      // Det folk faktiskt skriver: starten en gång till, "att", radbrytning, punkt på slutet. Namn behåller versalen.
      for (const [i, skrivet, slut] of /** @type {[number, string, string][]} */ ([
        [0, 'Jag förstår att du har\n mycket nu.', 'du har mycket nu'], [0, 'att Kim är trött!', 'Kim är trött'], [0, 'förstår att du är trött', 'du är trött'], [0, 'attityden är bra', 'attityden är bra'],
        [1, '... Kim kom sent?', 'Kim kom sent'], [3, 'att vi ses igen', 'ses igen'], [3, 'vi ses igen.', 'ses igen'], [3, 'vilar i dag', 'vilar i dag'],
        // Versal i början (dator, diktering) och hela meningen i egen ordföljd. Namn behåller versalen, även De Geer.
        [0, 'Du har mycket nu', 'du har mycket nu'], [0, 'De Geer är trött', 'De Geer är trött'], [2, 'Det betyder att jag inte vet', 'jag inte vet'], [0, 'det betyder att du får vänta', 'det betyder att du får vänta'],
      ])) {
        await falt.nth(i).fill(skrivet);
        await text(`skrivet ${JSON.stringify(skrivet)}`, `${mening(i, slut)} ${o.fraga}`);
        await falt.nth(i).fill('');
      }
      // Taket på 140 tecken klippte mitt i ett ord utan att säga det. insertText går genom maxlength, det gör inte fill.
      const lang = 'rapporten kom in sent den 3, 10 och 17 november, och kunden ringde mig varje gång och frågade var siffrorna fanns, så att jag fick be om ursäkt utan att veta varför';
      await falt.nth(1).focus();
      await d.keyboard.insertText(lang);
      await text('en lång mening', `${mening(1, lang)} ${o.fraga}`);
      for (const [i, f] of o.falt.entries()) await falt.nth(i).fill(f.exempel);
      await text('de fyra exemplen', exemplet);
      const kopiera = d.locator('#kopiera-oppning');
      const urklipp = async () => {
        await kopiera.click();
        await d.locator('#kopiera-oppning', { hasText: 'Kopierat' }).waitFor();
        return d.evaluate(async () => {
          const [item] = await navigator.clipboard.read();
          return { text: await navigator.clipboard.readText(), html: await (await item.getType('text/html')).text() };
        });
      };
      expect(`kopierad öppning vid ${width}px`, (await urklipp()).text, exemplet);
      // Uppmärkning är text överallt: på sidan, i den stora vyn och i urklippets html.
      const elak = '<img src=x onerror="window.elak=1">';
      await falt.nth(0).fill(elak);
      await d.locator('#visa-stort').click();
      const klipp = await d.evaluate(() => document.querySelectorAll('#oppning img').length + Number('elak' in window));
      expect(`uppmärkning i fältet vid ${width}px`, `${klipp} ${(await las(d, '#stor')).startsWith(mening(0, elak))}`, '0 true');
      await d.keyboard.press('Escape');
      await d.waitForTimeout(2600); // kvittot på knappen går över
      expect(`uppmärkning i urklippets html vid ${width}px`, /<img/.test((await urklipp()).html), false);

      // Den stora vyn med fyra fulla fält och ett mycket långt ord: täcker fönstret, rullar bara nedåt, Stäng nås alltid.
      for (let i = 0; i < 4; i++) await falt.nth(i).fill(i ? 'lång text om läget '.repeat(9).slice(0, 139) + 'x' : 'å'.repeat(140));
      const fulltext = await las(d, '.forbered');
      for (const satt of ['Escape', 'Stäng']) {
        await d.locator('#visa-stort').click();
        expect(`stora vyn vid ${width}px`, await d.evaluate(() => {
          const s = /** @type {HTMLDialogElement} */ (document.getElementById('stor')), q = s.getBoundingClientRect();
          const k = /** @type {Element} */ (s.querySelector('button')), b = k.getBoundingClientRect();
          return [s.open, q.left <= 0 && q.top <= 0 && q.width >= document.documentElement.clientWidth && q.height >= innerHeight, s.scrollWidth <= s.clientWidth, s.scrollTop,
            b.height >= 44 && k.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)), document.activeElement?.id].join();
        }), 'true,true,true,0,true,stor-rubrik');
        expect(`texten i stora vyn vid ${width}px`, await las(d, '#stor'), fulltext);
        expect(`replikerna i stora vyn vid ${width}px`, await d.locator('#stor .hettar').innerText().then((/** @type {string} */ t) => o.hettar.every((/** @type {any} */ h) => t.includes(h.replik))), true);
        if (satt === 'Escape') await d.keyboard.press('Escape'); else await d.locator('#stor button').click();
        await d.waitForTimeout(50);
        expect(`${satt} stänger och fokus går tillbaka vid ${width}px`, await d.evaluate(() => `${/** @type {HTMLDialogElement} */ (document.getElementById('stor')).open} ${document.activeElement?.id}`), 'false visa-stort');
      }
      expect(`sidrullning med fulla fält vid ${width}px`, await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      expect(`för små ytor i öppningen vid ${width}px`, await d.locator('#oppning button:visible, #oppning textarea, #oppning a:visible').evaluateAll((/** @type {HTMLElement[]} */ l) =>
        l.filter((e) => e.getBoundingClientRect().height < 44 || (e.matches('textarea') && parseFloat(getComputedStyle(e).fontSize) < 16)).length), 0);
      await falt.nth(0).press('Enter');
      await d.locator('#oppning').getByRole('button', { name: 'Börja om' }).click();
      await d.waitForTimeout(50);
      await text('Börja om', 'Exempel: ' + exemplet);
      await d.locator('#visa-stort').click();
      expect(`exemplet i stora vyn vid ${width}px`, await las(d, '#stor'), 'Exempel: ' + exemplet);
      await d.keyboard.press('Escape');
      expect(`anrop, adress och lagring från öppningen vid ${width}px`, `${anrop.join()} ${d.url()} ${await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)}`, ' http://localhost/konflikt/#oppning 0');
      await falt.nth(0).fill('du har mycket');
      await d.reload();
      await text('omladdning', 'Exempel: ' + exemplet);
      expect(`tomma fält efter omladdning vid ${width}px`, await falt.nth(0).inputValue(), '');
      await d.close();
    }
    // Långsamt nät: det som skrevs innan app.js kom ska med i öppningen.
    const sen = await prov({ viewport: { width: 393, height: 852 } });
    await sen.route('**/app.js*', async (/** @type {any} */ route) => {
      await sen.locator('#mening-1').fill('du är trött');
      await route.fallback();
    });
    await sen.reload();
    expect('skrivet innan skriptet kom', await las(sen, '.forbered'), `${mening(0, 'du är trött')} ${o.fraga}`);
    // Vid hot ska hjälpen stå här. Länken "Ta hjälp först" gick till ett tomt frågeformulär, utan ett ord om vart man vänder sig.
    const hot = await sen.locator('#oppning .trygg').innerText();
    expect('hjälpen vid hot står i klartext', ['närmaste chef', 'högre chef', 'skyddsombudet', '112'].filter((o) => !hot.includes(o)).join(), '');
    await sen.close();
    // Steg 5 och 6: rådet är att ta hjälp, inte att förbereda ett eget samtal.
    expect('råd med länk till öppningen', await page.locator('.rad:has(a[href="#oppning"])').evaluateAll((/** @type {HTMLElement[]} */ l) => l.map((r) => r.dataset.steg).join()), '1,2,3,4');
    const utan = await prov({ viewport: { width: 393, height: 852 }, javaScriptEnabled: false });
    expect('öppningen utan skript', `${await las(utan, '.forbered')} ${await utan.locator('#oppning textarea:visible, #oppning button:visible, #stor:visible').count()} ${await utan.locator('#oppning .hettar:visible').count()}`, `Exempel: ${exemplet} 0 0`);
    await utan.close();
  }

  // "Vad gäller samtalet?": sex lägen byter exemplet, ledtexterna, Du-repliken och den hårda öppningen, aldrig egna ord.
  if (!(await page.locator('.situationer').count())) errors.push('valet av läge saknas på sidan');
  else {
    const o = ovn.oppning, s = o.situationer;
    const hel = (/** @type {string[]} */ slut) => [...slut.map((t, i) => `${o.falt[i].start} ${t}.`), o.fraga].join(' ');
    /** Vad besökaren ser: vald knapp, öppningen, Du-repliken, ledtexterna och tipsen. */
    const lage = (/** @type {any} */ sida) => sida.evaluate(() => {
      const q = (/** @type {string} */ v) => [...document.querySelectorAll(v)];
      const marke = (/** @type {string} */ v) => (q(v + ' .exempel').some((e) => e.getClientRects().length) ? 'Exempel: ' : '');
      return [q('.situationer [aria-pressed=true]').map((k) => k.textContent).join('+'), marke('.forbered') + q('#oppning-text p').map((p) => p.textContent).join(' '),
        marke('.ova-du') + document.getElementById('ova-du')?.textContent, q('#oppning textarea').map((t) => /** @type {HTMLTextAreaElement} */ (t).placeholder).join('/'),
        q('.ordtips').map((t) => /** @type {HTMLElement} */ (t).dataset.visar?.split(' ')[0] || '-').join()].join(' | ');
    });
    const vantat = (/** @type {number} */ n, /** @type {string} */ text, /** @type {string} */ du, tips = '-,-,-,-') => [s[n].knapp, text, du, s[n].exempel.join('/'), tips].join(' | ');
    const exemplet = (/** @type {number} */ n) => vantat(n, 'Exempel: ' + hel(s[n].exempel), `Exempel: ${o.falt[3].start} ${s[n].exempel[3]}. ${o.fraga}`);
    const hard = (/** @type {number} */ n, tips = 'etikett,generell,motiv,-') => vantat(n, 'Exempel: ' + hel(s[n].hard), `Exempel: ${o.falt[3].start} ${s[n].hard[3]}. ${o.fraga}`, tips);
    for (const width of [320, 393, 1280]) {
      const d = await prov({ viewport: { width, height: 852 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
      const vad = (/** @type {string} */ v) => `läget: ${v} vid ${width}px`;
      const falt = d.locator('#oppning textarea'), knapp = (/** @type {number} */ n) => d.getByRole('group', { name: 'Vad gäller samtalet?' }).getByRole('button', { name: s[n].knapp, exact: true });
      const varden = () => falt.evaluateAll((/** @type {HTMLTextAreaElement[]} */ l) => l.map((t) => t.value).join('/'));
      const borjaOm = async () => { await d.locator('#oppning').getByRole('button', { name: 'Börja om' }).click(); await d.waitForTimeout(50); };
      const anrop = /** @type {string[]} */ ([]);
      d.on('request', (/** @type {any} */ q) => anrop.push(q.url()));
      expect(vad('från start'), await lage(d), exemplet(0));
      expect(vad('antal knappar'), await d.locator('.situationer button').count(), 6);
      // Baklänges, så att även det första läget är ett byte.
      for (const n of [5, 4, 3, 2, 1, 0]) {
        const plats = () => knapp(n).evaluate((/** @type {Element} */ k) => `${Math.round(k.getBoundingClientRect().top)} ${scrollY}`);
        await knapp(n).scrollIntoViewIfNeeded();
        const fore = await plats();
        await knapp(n).click();
        expect(vad(s[n].knapp), await lage(d), exemplet(n));
        expect(vad(`${s[n].knapp}: fokus kvar, inget rullar`), `${await d.evaluate(() => document.activeElement?.textContent)} ${await plats()}`, `${s[n].knapp} ${fore}`);
      }
      expect(vad('för små eller brutna knappar'), await d.locator('.situationer button').evaluateAll((/** @type {Element[]} */ l) => l.filter((k) => {
        const r = document.createRange(), h = k.getBoundingClientRect().height;
        r.selectNodeContents(k);
        return h < 44 || h > 48 || r.getClientRects().length !== 1 || k.scrollWidth > k.clientWidth;
      }).map((k) => k.textContent).join()), '');
      for (const [n, tangent] of /** @type {[number, string][]} */ ([[1, 'Enter'], [2, 'Space']])) {
        await knapp(n).focus();
        await d.keyboard.press(tangent);
        expect(vad(tangent), `${await lage(d)} ${await d.evaluate(() => document.activeElement?.textContent)}`, `${exemplet(n)} ${s[n].knapp}`);
      }
      // I en kolumn ligger öppningen under fyra fält: länken syns ihop med knapparna och leder till hela öppningen.
      const lasOppningen = d.locator('.valj-situation .till-rad');
      expect(vad('länken Läs öppningen syns'), await lasOppningen.isVisible(), width < 900);
      if (await lasOppningen.isVisible()) {
        // Även med WCAG:s textavstånd (1.4.12). Utan övergångar: sajtens 0,01 ms ärvs nivå för nivå och ger annars det gamla måttet.
        for (const avstand of ['normal', '.12em']) {
          const stil = await d.addStyleTag({ content: `*{letter-spacing:${avstand}!important;transition:none!important}` });
          expect(vad(`länken: höjd, krockar med rubriken (${avstand})`), await lasOppningen.evaluate((/** @type {Element} */ a) => {
            const h = document.createRange(), r = a.getBoundingClientRect();
            h.selectNodeContents(/** @type {Element} */ (document.getElementById('situation-rubrik')));
            return `${r.height >= 44} ${h.getBoundingClientRect().right > r.left}`;
          }), 'true false');
          await stil.evaluate((/** @type {Element} */ s) => s.remove());
        }
        await knapp(2).scrollIntoViewIfNeeded();
        await lasOppningen.focus();
        await d.keyboard.press('Enter');
        await d.waitForTimeout(50);
        expect(vad('Läs öppningen: rubrik och öppning i fönstret'), await d.evaluate(() => {
          const topp = document.getElementById('din-oppning')?.getBoundingClientRect().top ?? -1, huvud = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
          return topp >= huvud && (document.getElementById('oppning-text')?.getBoundingClientRect().bottom ?? Infinity) <= innerHeight;
        }), true);
        await d.keyboard.press('Tab');
        expect(vad('Läs öppningen: nästa tabbstopp'), await d.evaluate(() => document.activeElement?.id), 'visa-stort');
        await d.goBack();
        expect(vad('bakåt från öppningen'), await lage(d), exemplet(2));
      }
      // Stora vyn och urklippet med tomma fält: valt läges exempel.
      await d.locator('#visa-stort').click();
      expect(vad('stora vyn'), await las(d, '#stor'), 'Exempel: ' + hel(s[2].exempel));
      await d.keyboard.press('Escape');
      await d.locator('#kopiera-oppning').click();
      await d.locator('#kopiera-oppning', { hasText: 'Kopierat' }).waitFor();
      expect(vad('urklippet'), await d.evaluate(() => navigator.clipboard.readText()), hel(s[2].exempel));
      // Egen text rörs inte, och ett tömt fält ger valt läges exempel tillbaka.
      const eget = `${o.falt[1].start} mötet blev inställt. ${o.fraga}`;
      await falt.nth(1).fill('mötet blev inställt');
      await knapp(4).click();
      expect(vad('egen text'), `${await lage(d)} ${await varden()}`, `${vantat(4, eget, eget)} /mötet blev inställt//`);
      await falt.nth(1).fill('');
      expect(vad('egen text bort'), await lage(d), exemplet(4));
      // Den hårda öppningen följer läget, utom det fält besökaren har ändrat.
      await d.locator('#prova-hard').click();
      expect(vad('hård öppning'), await lage(d), hard(4));
      for (const n of [5, 0, 1, 2, 3]) {
        await knapp(n).click();
        expect(vad(`hård öppning, ${s[n].knapp}`), `${await lage(d)} ${await varden()}`, `${hard(n)} ${s[n].hard.join('/')}`);
      }
      await falt.nth(1).fill('mötet blev inställt');
      await knapp(5).click();
      const blandat = s[5].hard.with(1, 'mötet blev inställt');
      expect(vad('hård öppning, ett fält ändrat'), `${await lage(d)} ${await varden()}`, `${vantat(5, 'Exempel: ' + hel(blandat), `Exempel: ${o.falt[3].start} ${blandat[3]}. ${o.fraga}`, 'etikett,-,motiv,-')} ${blandat.join('/')}`);
      await borjaOm();
      expect(vad('Börja om behåller läget'), `${await lage(d)} ${await varden()}`, `${exemplet(5)} ///`);
      expect(vad('sidrullning'), await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      expect(vad('anrop, adress och lagring'), `${anrop.join()} ${d.url()} ${await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)}`, ' http://localhost/konflikt/ 0');
      await d.reload();
      expect(vad('omladdning'), await lage(d), exemplet(0));
      await d.close();
    }
    const utan = await prov({ viewport: { width: 393, height: 852 }, javaScriptEnabled: false });
    expect('läget utan skript', await utan.locator('.valj-situation:visible, .situationer button:visible').count(), 0);
    await utan.close();
    const f = await prov({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' });
    expect('valt läge i tvingade färger', await f.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('.situationer button')].map((k) => getComputedStyle(k).backgroundColor);
      return a !== b;
    }), true);
    await f.close();
  }

  // Ordtipsen: ett ord som brukar låsa samtalet får en anmärkning under fältet. Öppningen själv ändras aldrig.
  if (!(await page.locator('#prova-hard').count())) errors.push('ordtipsen saknas på sidan');
  else {
    const o = ovn.oppning;
    /** Typ och citerat ord för varje fält, så som besökaren ser dem. */
    const tips = (/** @type {any} */ sida) => sida.locator('.ordtips').evaluateAll((/** @type {HTMLElement[]} */ l) =>
      l.map((x) => x.getClientRects().length && x.innerText.trim() ? `${x.dataset.visar?.split(' ')[0]}:${x.querySelector('.ord')?.textContent}` : '-').join(' | '));
    const ETT = ['-', '-', '-', '-'];
    const vantat = (/** @type {number} */ falt, /** @type {string} */ v) => ETT.map((x, i) => (i === falt - 1 ? v : x)).join(' | ');
    for (const width of [320, 393, 1280]) {
      const d = await prov({ viewport: { width, height: 852 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
      const vad = (/** @type {string} */ v) => `ordtips: ${v} vid ${width}px`;
      const falt = d.locator('#oppning textarea'), knapp = d.locator('#prova-hard');
      const anrop = /** @type {string[]} */ ([]);
      d.on('request', (/** @type {any} */ q) => anrop.push(q.url()));
      for (const [nr, skrivet, v] of /** @type {[number, string, string][]} */ ([
        [2, 'du aldrig lämnar rapporten i tid', 'generell:aldrig'], [2, 'ALDRIG', 'generell:ALDRIG'], [2, 'det är sent hela\n tiden', 'generell:hela tiden'], [3, 'jag jämt får vänta', 'generell:jämt'],
        [2, 'Du är alltid så slarvig', 'etikett:Du är alltid så slarvig'], [2, 'du alltid är slarvig', 'etikett:du alltid är slarvig'], [2, 'ni är\n lata', 'etikett:ni är lata'], [4, 'slutar säga att du är jättejobbig', 'etikett:du är jättejobbig'],
        [3, 'du inte bryr dig om oss andra', 'motiv:inte bryr dig'], [2, 'du struntar i mina mejl', 'motiv:du struntar i'], [2, 'du kom sent med flit, som alltid', 'motiv:med flit'],
        // Det som har hänt skrivs oftast i dåtid. Ett medgivet undantag släcker bara sitt eget ord.
        [2, 'du var otrevlig mot kunden', 'etikett:du var otrevlig'], [2, 'du har alltid varit så negativ', 'etikett:du har alltid varit så negativ'], [2, 'ni blev otrevliga', 'etikett:ni blev otrevliga'],
        [2, 'du inte alltid svarar och aldrig ringer', 'generell:aldrig'],
        [2, 'rapporten inte alltid kommer i tid', '-'], [2, 'du nästan aldrig svarar', '-'], [3, 'jag inte hela tiden kan vänta', '-'], [2, 'du inte gör det med flit', '-'], [2, 'det inte var med vilje', '-'],
        // Inkännande, önskan, känsla, någon annan och ord som bara liknar: inget tips.
        [1, 'du aldrig får lugn och ro', '-'], [4, 'alltid säger till i tid', '-'], [2, 'du är sen', '-'], [1, 'du är trött och ledsen', '-'], [3, 'situationen är jobbig', '-'],
        [1, 'du tycker att jag är dryg', '-'], [1, 'du tycker att han är jobbig', '-'], [2, 'du är latinlärare', '-'], [2, 'ojämt fördelat arbete', '-'], [2, 'du är inte slarvig', '-'], [3, 'jag struntar i lunchen', '-'], [2, ' \n ', '-'],
      ])) {
        await falt.nth(nr - 1).fill(skrivet);
        expect(vad(`fält ${nr} ${JSON.stringify(skrivet)}`), await tips(d), vantat(nr, v));
        await falt.nth(nr - 1).fill('');
      }
      for (const [i, f] of o.falt.entries()) await falt.nth(i).fill(f.exempel);
      expect(vad('sidans egna exempel'), await tips(d), ETT.join(' | '));

      // Skrivet tangent för tangent: tipset sätts en gång, försvinner med ordet, och inget flyttar sig när man går till nästa fält.
      await falt.nth(1).fill('');
      await d.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.byten = 0;
        new MutationObserver(() => { w.byten++; }).observe(/** @type {Element} */ (document.getElementById('tips-2')), { childList: true });
      });
      await falt.nth(1).pressSequentially('du aldrig svarar <img src=x onerror="window.elak=1">');
      expect(vad('antal uppdateringar medan man skriver'), await d.evaluate(() => /** @type {any} */ (window).byten), 1);
      const text = await d.locator('#tips-2').innerText(), g = o.ordtips[2];
      expect(vad('hela tipset'), text.replace(/\s+/g, ' ').trim(), `Du skrev ”aldrig”. ${g.text} Till exempel: ”${o.falt[1].start} ${g.exempel[2]}.” ${g.lank.text}`);
      expect(vad('källan öppnas i ny flik, uppmärkning körs inte'), `${await d.locator('#tips-2 a').getAttribute('target')} ${await d.evaluate(() => document.querySelectorAll('#oppning img').length + Number('elak' in window))}`, '_blank 0');
      const y3 = () => falt.nth(2).evaluate((/** @type {Element} */ t) => Math.round(t.getBoundingClientRect().top + scrollY));
      const fore = await y3();
      await falt.nth(2).focus();
      expect(vad('nästa fält ligger stilla vid fokusbyte'), await y3(), fore);
      await falt.nth(1).fill('du svarar sent');
      expect(vad('ordet borta'), await tips(d), ETT.join(' | '));
      await falt.nth(1).fill('å'.repeat(150) + ' aldrig');
      expect(vad('långt ord, sidrullning'), `${await tips(d)} ${await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth)}`, `${vantat(2, 'generell:aldrig')} true`);

      // Den hårda öppningen: bara när allt är tomt, tänder tips i fält 1 till 3 och är märkt som exempel tills allt är ändrat.
      const synlig = () => knapp.isVisible();
      expect(vad('knappen när något är skrivet'), await synlig(), false);
      await d.locator('#oppning').getByRole('button', { name: 'Börja om' }).click();
      await d.waitForTimeout(50);
      expect(vad('Börja om'), `${await synlig()} ${await tips(d)}`, `true ${ETT.join(' | ')}`);
      const y1 = () => falt.nth(0).evaluate((/** @type {Element} */ t) => Math.round(t.getBoundingClientRect().top + scrollY));
      const utan = await y1();
      await falt.nth(0).fill('d');
      await d.waitForTimeout(50);
      expect(vad('fältet ligger stilla när knappen döljs'), `${await synlig()} ${await y1()}`, `false ${utan}`);
      await falt.nth(0).fill('');
      await d.waitForTimeout(50);
      await knapp.focus();
      await d.keyboard.press('Enter');
      await d.waitForTimeout(50);
      const hard = 'etikett:du är slarvig | generell:aldrig | motiv:inte bryr dig | -';
      expect(vad('en hård öppning'), `${await synlig()} ${await d.evaluate(() => document.activeElement?.id)} ${await tips(d)}`, `false mening-1 ${hard}`);
      // "Se en ..." ska visa tipset, inte bara fylla fältet: första meningen och dess tips mellan sidhuvudet och fönstrets övre två tredjedelar (tangentbordet).
      const ruta = await d.evaluate(() => [document.querySelector('label[for=mening-1]'), document.getElementById('tips-1')].map((e) => /** @type {Element} */ (e).getBoundingClientRect()).map((r, i) => Math.round(i ? r.bottom : r.top)));
      expect(vad(`första tipset syns efter knappen (${ruta})`), ruta[0] >= 77 && ruta[1] <= 568, true);
      const harda = [...o.falt.map((/** @type {any} */ f) => `${f.start} ${f.hard}.`), o.fraga].join(' ');
      expect(vad('hård öppning märkt som exempel'), await las(d, '.forbered'), 'Exempel: ' + harda);
      await d.locator('#visa-stort').click();
      expect(vad('stora vyn utan tips'), `${await las(d, '#stor')} ${await d.locator('#stor .ordtips, #stor template').count()}`, `Exempel: ${harda} 0`);
      await d.keyboard.press('Escape');
      await d.locator('#kopiera-oppning').click();
      await d.locator('#kopiera-oppning', { hasText: 'Kopierat' }).waitFor();
      expect(vad('urklippet utan tips'), await d.evaluate(() => navigator.clipboard.readText()), harda);
      expect(vad('ytor under 44 px'), await d.locator('.ordtips a').evaluateAll((/** @type {Element[]} */ l) => l.filter((e) => e.getBoundingClientRect().height < 44).length), 0);
      expect(vad('sidrullning med tre tips'), await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      // Källraden i tabellen och tillbaka: texten är kvar.
      await d.locator('#tips-3 a').click();
      expect(vad('källraden'), await d.evaluate(() => document.querySelector('tr:target')?.id), 'kennedy-pronin-2008');
      await d.goBack();
      expect(vad('bakåt från källan'), await tips(d), hard);
      for (const [i, f] of o.falt.entries()) {
        await falt.nth(i).fill(f.exempel);
        expect(vad(`Exempel efter ${i + 1} ändrade`), (await las(d, '.forbered')).startsWith('Exempel: '), i < 3);
      }
      expect(vad('allt uppmjukat'), await tips(d), ETT.join(' | '));
      expect(vad('anrop och lagring'), `${anrop.join()} ${await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)}`, ' 0');
      await d.close();
    }
  }

  // Webbläsare utan :has() (Firefox före 121): knappen skriver annars över det besökaren har skrivit.
  {
    const gammal = await prov({ viewport: { width: 1280, height: 852 } });
    await gammal.evaluate(() => { for (const s of document.querySelectorAll('style')) s.textContent = (s.textContent ?? '').replaceAll(':has(', ':finns-inte('); });
    await gammal.locator('#mening-1').fill('du har haft det tungt');
    expect('knappen utan :has() när något är skrivet', await gammal.locator('#prova-hard').isVisible(), false);
    await gammal.close();
  }

  // "Öva på svaret": den andra reagerar på besökarens egen öppning. Tre reaktioner, tre svar i varje, inget märkt som rätt.
  if (!(await page.locator('#ova').count())) errors.push('öva på svaret saknas på sidan');
  else {
    const o = ovn.oppning, r = o.ova.reaktioner;
    /** Vad besökaren ser: vald knapp, den andras replik och antal öppna svar. */
    const lage = (/** @type {any} */ sida) => sida.evaluate(() => {
      const s = /** @type {Element} */ (document.getElementById('ova'));
      return [[...s.querySelectorAll('[aria-pressed=true]')].map((k) => k.textContent).join('+'),
        [...s.querySelectorAll('.reaktion')].filter((x) => x.getClientRects().length).map((x) => x.querySelector('.hander')?.textContent).join('+'), s.querySelectorAll('details[open]').length].join(' | ');
    });
    const vantat = (/** @type {number} */ i, /** @type {number} */ oppna) => `${r[i].knapp} | Den andra: ${r[i].hander} | ${oppna}`;
    /** Hela utfallet ska ligga i fönstret, under det klistrade sidhuvudet. */
    const syns = (/** @type {any} */ svar) => svar.evaluate((/** @type {Element} */ d) => {
      const q = /** @type {Element} */ (d.querySelector('.utfall')).getBoundingClientRect(), huvud = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      return q.top >= huvud && q.bottom <= innerHeight;
    });
    for (const width of [320, 393, 1280]) {
      const d = await prov({ viewport: { width, height: 852 }, reducedMotion: 'reduce' });
      const vad = (/** @type {string} */ v) => `öva: ${v} vid ${width}px`;
      const du = () => d.locator('.ova-du').innerText().then((/** @type {string} */ t) => t.replace(/\s+/g, ' ').trim());
      const knapp = (/** @type {number} */ i) => d.locator('#ova').getByRole('button', { name: r[i].knapp, exact: true });
      const svar = (/** @type {number} */ i, /** @type {number} */ j) => d.locator(`#reaktion-${r[i].id} details`).nth(j);
      await d.locator('.hopp a[href="#ova"]').click();
      expect(vad('rubriken syns efter hopplänken'), await d.locator('#ova h3').evaluate((/** @type {Element} */ h) => {
        const q = h.getBoundingClientRect();
        return q.top >= (document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0) && q.bottom <= innerHeight;
      }), true);
      const anrop = /** @type {string[]} */ ([]);
      d.on('request', (/** @type {any} */ q) => anrop.push(q.url()));
      const exempel = `Du: Exempel ”${o.falt[3].start} ${o.falt[3].exempel}. ${o.fraga}”`;
      expect(vad('exemplet'), await du(), exempel);
      expect(vad('från start'), await lage(d), vantat(0, 0));
      // Den sista egna meningen följer med, som text.
      const falt = d.locator('#oppning textarea');
      for (const [i, skrivet] of /** @type {[number, string][]} */ ([[0, 'du är trött'], [2, '<img src=x onerror="window.elak=1">'], [3, 'å'.repeat(150)]])) {
        await falt.nth(i).fill(skrivet);
        expect(vad(`egen mening ${i + 1}`), await du(), `Du: ”${o.falt[i].start} ${skrivet}. ${o.fraga}”`);
        expect(vad('sidrullning'), await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      expect(vad('uppmärkning körs inte'), await d.evaluate(() => document.querySelectorAll('#ova img').length + Number('elak' in window)), 0);
      await falt.nth(3).fill('  ');
      expect(vad('blanksteg i sista fältet'), await du(), `Du: ”${o.falt[2].start} <img src=x onerror="window.elak=1">. ${o.fraga}”`);
      // Alla nio svar: rätt text, ett öppet i taget, utfallet i fönstret, även när raden ligger längst ner.
      for (const i of [0, 1, 2]) {
        const y = () => knapp(i).evaluate((/** @type {Element} */ k) => Math.round(k.getBoundingClientRect().top));
        await knapp(i).scrollIntoViewIfNeeded();
        const fore = await y();
        await knapp(i).click();
        expect(vad(`${r[i].knapp}`), await lage(d), vantat(i, 0));
        expect(vad(`${r[i].knapp} ligger kvar under fingret`), await y(), fore);
        for (const j of [0, 1, 2]) {
          const s = r[i].svar[j];
          await svar(i, j).locator('summary').evaluate((/** @type {Element} */ e) => scrollBy({ top: e.getBoundingClientRect().bottom - innerHeight + 5, behavior: 'instant' }));
          await svar(i, j).locator('summary').click();
          await d.waitForTimeout(100);
          expect(vad(`${r[i].knapp}, svar ${j + 1}`), `${await svar(i, j).locator('.hander').innerText()} ${await svar(i, j).locator('.varfor').innerText()} ${await svar(i, j).locator('.kalla').getAttribute('href')}`, `${s.hander} ${s.varfor} #${s.kalla}`);
          expect(vad(`${r[i].knapp}, svar ${j + 1} öppet och synligt`), `${await lage(d)} ${await syns(svar(i, j))}`, `${vantat(i, 1)} true`);
        }
        expect(vad('ytor under 44 px'), await d.locator('#ova button, #ova summary:visible, #ova .kalla:visible').evaluateAll((/** @type {Element[]} */ l) => l.filter((e) => e.getBoundingClientRect().height < 44).length), 0);
        expect(vad('sidrullning med svar'), await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      // Bara tangentbord: Enter och mellanslag byter reaktion utan att fokus flyttar sig, Tab går vidare till svaren.
      await knapp(1).focus();
      await d.keyboard.press('Enter');
      expect(vad('Enter'), await lage(d), vantat(1, 0));
      await knapp(2).focus();
      await d.keyboard.press('Space');
      expect(vad('mellanslag'), `${await lage(d)} ${await d.evaluate(() => document.activeElement?.textContent)}`, `${vantat(2, 0)} ${r[2].knapp}`);
      await d.keyboard.press('Tab');
      await d.keyboard.press('Enter');
      expect(vad('Tab och Enter öppnar första svaret'), `${await lage(d)} ${await svar(2, 0).getAttribute('open')}`, `${vantat(2, 1)} `);
      expect(vad('anrop och lagring'), `${anrop.join()} ${await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)}`, ' 0');
      // Källan och tillbaka: samma reaktion och samma svar.
      await svar(2, 0).locator('.kalla').click();
      expect(vad('källraden'), await d.evaluate(() => document.querySelector('tr:target')?.id), r[2].svar[0].kalla);
      await d.goBack();
      expect(vad('bakåt från källan'), await lage(d), vantat(2, 1));
      await d.locator('#oppning').getByRole('button', { name: 'Börja om' }).click();
      await d.waitForTimeout(50);
      expect(vad('Börja om'), `${await lage(d)} ${await du()}`, `${vantat(0, 0)} ${exempel}`);
      await d.close();
    }
    // Pekskärm med mus eller styrplatta: hovringen gjorde en ovald knapp svart, så att två såg valda ut.
    const pek = await prov({ viewport: { width: 393, height: 852 }, hasTouch: true, reducedMotion: 'reduce' });
    await pek.locator('#ova button').nth(1).hover();
    await pek.waitForTimeout(100);
    expect('ovald reaktion under muspekaren på pekskärm', await pek.locator('#ova button').nth(1).evaluate((/** @type {Element} */ k) => getComputedStyle(k).backgroundColor), 'rgba(0, 0, 0, 0)');
    await pek.close();
    const utan = await prov({ viewport: { width: 393, height: 852 }, javaScriptEnabled: false });
    expect('öva utan skript: reaktioner, namn, svar, döda delar', (await Promise.all(['.reaktion', '.reaktion .namn', 'summary', 'button, #ova .ova-du'].map((v) => utan.locator('#ova ' + v).filter({ visible: true }).count()))).join(), '3,3,9,0');
    await utan.close();
    const f = await prov({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' });
    expect('vald reaktion i tvingade färger', await f.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('#ova button')].map((k) => getComputedStyle(k).backgroundColor);
      return a !== b;
    }), true);
    await f.close();
  }

  // "Var står din egen konflikt?": högsta krysset styr trappan, statusraden och rådet.
  if (!(await page.locator('#din-konflikt').count())) errors.push('din egen konflikt saknas på sidan');
  else {
    const egen = ovn.egen;
    const liknar = (/** @type {number} */ n) => `Det här liknar steg ${n} av 9${n === 6 ? ' eller längre' : ''}: ${egen[n - 1].namn}`;
    /** Vad besökaren ser: markerat steg, statusraden och synliga råd. */
    const lage = (/** @type {any} */ sida) => sida.evaluate(() => {
      const s = /** @type {Element} */ (document.querySelector('#din-konflikt'));
      return [[...s.querySelectorAll('[aria-current=step]')].map((l) => l.textContent).join('+') || '-', s.querySelector('.liknar')?.textContent,
        [...s.querySelectorAll('.rad')].filter((r) => r.getClientRects().length).map((r) => r.querySelector('.hander')?.textContent).join('+') || '-'].join(' | ');
    });
    const tomt = '- | Kryssa i det som har hänt. | -';
    const vid = (/** @type {number} */ n) => `${n} | ${liknar(n)} | ${egen[n - 1].rad}`;
    for (const width of [320, 393, 1280]) {
      const d = await prov({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
      const ruta = (/** @type {number} */ n) => d.locator('#din-konflikt label').nth(n - 1);
      const las = async (/** @type {string} */ vad, /** @type {string} */ vantat) => expect(`${vad} vid ${width}px`, await lage(d), vantat);
      await d.locator('.hopp a[href="#din-konflikt"]').click();
      await las('inget ikryssat', tomt);
      // Trappan, statusraden och ruta 1 ska rymmas i fönstret samtidigt, och raderna får inte hoppa när statusraden växer.
      const plats = () => d.evaluate(() => {
        const q = (/** @type {string} */ v) => /** @type {Element} */ (document.querySelector('#din-konflikt ' + v)).getBoundingClientRect();
        const huvud = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
        return { syns: q('.trappa').top >= huvud && q('label').bottom <= innerHeight, y: Math.round(q('label').top + scrollY), rullat: scrollY };
      });
      const fore = await plats();
      const anrop = /** @type {string[]} */ ([]);
      d.on('request', (/** @type {any} */ r) => anrop.push(r.url()));
      await ruta(1).click();
      await las('kryss 1', vid(1));
      const efter = await plats();
      expect(`trappan och ruta 1 syns ihop vid ${width}px`, efter.syns, true);
      await ruta(4).click();
      await las('kryss 1 och 4', vid(4));
      await ruta(2).click();
      await las('kryss 1, 2 och 4', vid(4));
      const sist = await plats();
      expect(`rutorna och rullningen står still vid ${width}px`, Math.abs(sist.y - fore.y) <= 1 && Math.abs(sist.rullat - fore.rullat) <= 1, true);
      await ruta(2).click();
      await ruta(4).click();
      await las('bort med 4', vid(1));
      await ruta(1).click();
      await las('allt urkryssat', tomt);
      const knappY = () => d.locator('#din-konflikt button').evaluate((/** @type {Element} */ b) => Math.round(b.getBoundingClientRect().top + scrollY));
      const knappTom = await knappY();
      await ruta(6).click();
      await las('bara kryss 6', vid(6));
      if (width >= 900) expect('Börja om flyttar sig när rådet visas', Math.abs(await knappY() - knappTom) <= 1, true);
      expect(`112 och länken vid ${width}px`, await d.locator('.rad:visible').evaluate((/** @type {Element} */ r) => `${r.textContent?.includes('ring 112')} ${r.querySelector('a[href^="https://www.sosalarm.se/"]') !== null}`), 'true true');
      expect(`rader under 44 px vid ${width}px`, await d.locator('#din-konflikt label, #din-konflikt button, #din-konflikt .kalla:visible').evaluateAll((/** @type {Element[]} */ l) => l.filter((x) => x.getBoundingClientRect().height < 44).length), 0);
      expect(`sidrullning med kryss vid ${width}px`, await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await d.locator('#din-konflikt button').click();
      await d.waitForTimeout(50);
      await las('Börja om', tomt);
      expect(`ikryssat efter Börja om vid ${width}px`, await d.locator('#din-konflikt input:checked').count(), 0);
      // Bara tangentbord: mellanslag kryssar, fokus står kvar, och Enter laddar inte om sidan.
      await d.locator('#din-konflikt input').nth(4).focus();
      await d.keyboard.press('Space');
      await las('mellanslag på ruta 5', vid(5));
      await d.keyboard.press('Enter');
      await d.waitForTimeout(100);
      await las('Enter i ruta 5', vid(5));
      expect(`fokus kvar vid ${width}px`, await d.evaluate(() => /** @type {any} */ (document.activeElement)?.value), '5');
      expect(`anrop, adress och lagring vid ${width}px`, `${anrop.join()} ${d.url()} ${await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)}`, ' http://localhost/konflikt/#din-konflikt 0');
      // Källänken efter sortering, och bakåt igen med kryssen kvar.
      await d.locator('thead').getByRole('button', { name: 'Citeringar', exact: true }).click();
      await d.evaluate(() => document.querySelector('.tabellram')?.scrollTo(0, 3000));
      await d.locator('.rad:visible .kalla').first().click();
      expect(`rådets källänk vid ${width}px`, await d.evaluate(() => {
        const c = /** @type {HTMLTableRowElement | null} */ (document.querySelector('tr:target'))?.cells[0], q = c?.getBoundingClientRect();
        return !!c && !!q && c.contains(document.elementFromPoint(q.left + q.width / 2, q.top + 6)) ? c.parentElement?.id : 'dold';
      }), egen[4].kalla);
      await d.goBack();
      await las('bakåt från källan', vid(5));
      await d.reload();
      await las('omladdning', tomt);
      expect(`ikryssat efter omladdning vid ${width}px`, await d.locator('#din-konflikt input:checked').count(), 0);
      // I en kolumn ligger rådet under alla kryss, utanför fönstret: länken under statusraden säger att det finns och går dit.
      const tillRad = d.locator('#din-konflikt .till-rad');
      expect(`länk till rådet utan kryss vid ${width}px`, await tillRad.isVisible(), false);
      await ruta(1).click();
      await d.waitForTimeout(100); // sajtens regel för reducerad rörelse ger även visibility en övergång på 0,01 ms
      expect(`länk till rådet med kryss vid ${width}px`, await tillRad.isVisible(), width < 900);
      if (await tillRad.isVisible()) {
        expect(`länken till rådet är 44 px vid ${width}px`, await tillRad.evaluate((/** @type {Element} */ a) => a.getBoundingClientRect().height >= 44), true);
        await tillRad.click();
        await d.waitForTimeout(100);
      }
      expect(`rådet syns vid ${width}px`, await d.locator('.rad:visible .hander').evaluate((/** @type {Element} */ r) => {
        const q = r.getBoundingClientRect(), huvud = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
        return q.top >= huvud && q.bottom <= innerHeight;
      }), true);
      await d.close();
    }
    const utan = await prov({ viewport: { width: 393, height: 800 }, javaScriptEnabled: false });
    expect('råd med stegnamn utan skript', await utan.locator('.rad .namn:visible').count(), 6);
    expect('döda delar utan skript', await utan.locator('#din-konflikt button:visible, #din-konflikt .liknar:visible, .till-rad:visible').count(), 0);
    await utan.close();
    const f = await prov({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' });
    await f.locator('#din-konflikt label').first().click();
    expect('markerat steg i tvingade färger', await f.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('#din-konflikt .trappa li')].map((l) => getComputedStyle(l).backgroundColor);
      return a !== b;
    }), true);
    await f.emulateMedia({ media: 'print' });
    expect('din egen konflikt i utskrift', await f.locator('#din-konflikt:visible').count(), 0);
    await f.close();
  }

  // Med sajtens typsnitt, 700 ms sena som på ett första besök: inga anrop till andra domäner (integritetspolicyn), och
  // kolumnerna får knappt flytta sig när typsnitten byts in (0,039 utan reservtypsnitten, 0,012 med).
  const sajt = path.dirname(FILES['/style.css'][0]);
  const typ = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const frammande = new Set();
  await typ.addInitScript(() => {
    const w = /** @type {any} */ (window);
    w.cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.cls += /** @type {any} */ (e).value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await typ.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'localhost') { frammande.add(url.hostname); return route.abort(); }
    const font = /^\/fonts\/[\w-]+\.(css|woff2)$/.exec(url.pathname);
    if (font?.[1] === 'woff2') await new Promise((r) => setTimeout(r, 700));
    const hit = font ? [path.join(sajt, url.pathname), font[1] === 'css' ? 'text/css' : 'font/woff2'] : FILES[url.pathname];
    return hit ? route.fulfill({ body: fs.readFileSync(hit[0]), contentType: hit[1] }) : route.abort();
  });
  await typ.goto('http://localhost/konflikt/');
  await typ.waitForTimeout(1500);
  expect('anrop till andra domäner', [...frammande].join(', '), '');
  expect('typsnitten laddade', await typ.evaluate(() => ['IBM Plex Sans', 'Newsreader', 'IBM Plex Mono'].filter((n) => ![...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded')).join(', ')), '');
  // Namnen ska stå hela: sajtens overflow-wrap:anywhere bröt "Konfliktkunskapens" och "Arbetsmiljöverket" mitt i ordet.
  const brutna = await typ.evaluate(() => [...document.querySelectorAll('.kallor td.text,.kallor td.kort')].flatMap((td) => {
    const ut = [], tw = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
    for (let n = /** @type {Text | null} */ (tw.nextNode()); n; n = /** @type {Text | null} */ (tw.nextNode())) {
      for (const m of n.data.matchAll(/\p{L}+/gu)) {
        const r = document.createRange();
        r.setStart(n, m.index);
        r.setEnd(n, m.index + m[0].length);
        if (new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size > 1) ut.push(m[0]);
      }
    }
    return ut;
  }).join(', '));
  expect('ord brutna mitt i namnkolumnerna', brutna, '');
  const cls = await typ.evaluate(() => /** @type {any} */ (window).cls);
  if (!(cls < 0.03)) errors.push(`CLS ${cls.toFixed(3)} vid 1440px när typsnitten byts in, taket är 0,03`);

  await browser.close();
  console.log(errors.length ? 'FAIL\n  ' + errors.join('\n  ') : 'PASS: öppning, val av läge, ordtips, öva på svaret, övning, egen konflikt, sortering, kopiering och mobilbredd');
  process.exit(errors.length ? 1 : 0);
})();
