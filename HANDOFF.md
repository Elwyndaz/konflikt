---
schemaVersion: 1
status: active
currentGoal: Källtabellen ska stämma och vara användbar inför föredraget 2026-09-21.
nextAction: Patrik för över ändringarna i bildspelet till arbetsmappens v3 (P1 under Presentationen i BACKLOG.md).
blockers: []
reviewedAt: 2026-12-30
---

# HANDOFF

Bildspelet ligger sedan 2026-09-21 i repot som `konfliktkompetens.pptx`, med en nedladdningsruta på sidan. Filstorleken står i klartext i `template.html`: byts filen ut måste siffran följa med. Beslutet att publicera hela filen, talarstöd och allt, står i `CONTEXT.md`.

Sidan byggdes och publicerades 2026-09-18, och abstracten hämtades samma dag. Citeringarna hämtas om med `refresh.py`, som skriver datumet till `CHECKED` i `build.py` (senast 2026-12-03).

En oberoende omkörning av hela uppdraget (analys, läslista med 38 källor, 28 bilder, metod) ligger i arbetsmappens undermapp `claude\` sedan 2026-09-18 kl. 16:30. Den svarar på två av P1-punkterna, se `BACKLOG.md`. Inget därifrån är infört i v3 eller i `sources.json`.

Efter föredraget: sätt `status: done` när P1-punkterna är avgjorda. Repot stannar kvar som mall och minne: `AGENTS.md` är det som ska läsas först vid nästa liknande uppdrag.

## Mutationstest 2026-11-04, grenen `claude/mutation-2026-11-04`

Audit-kolumnen Mutation bedömd, inte körd: repot har ingen ren logik att mutera. `app.js` är 48 rader händelsehanterare mot DOM (sortering och kopiering) som `check_page.js` redan prövar i en riktig webbläsare, och `build.py` är en generator vars kontroller gäller datat i `sources.json`. Ett Stryker-varv mot UI-kod med `check_page.js` som enda test skulle ge en siffra utan värde. Raden under `## Audits` i `CONTEXT.md` säger `n/a` med motivering. Ingen kod ändrad.

## Automated audit batch, 2026-10-06

Cross-project run from elwyn-dash with aifabriken `tools/audit-suite.ts` (headers, npm audit, secrets, Actions, markup, axe at one mobile viewport; TLS and Lighthouse not run). Results are the `(automated)` lines under `## Audits` in CONTEXT.md, findings under `## Granskning 2026-10-06` in BACKLOG.md. axe fail (one contrast violation); markup 0 findings, 41 external links outside the suite's scope; headers fail because the orgutveckling.se CSP allows `script-src 'unsafe-inline'` (item in elwyndaz.github.io). No application code or deployment changed. `reviewedAt` was left alone: the goal and next action above were not reviewed.

## Källkontroll 2026-11-04, grenen `claude/kallor-2026-11-04` (PR #3, mergad i `main` 2026-11-05)

De fyra P1-punkterna om källor är avgjorda, med citat och sidor i `BACKLOG.md`. Ändringarna ligger i repots `konfliktkompetens.pptx`, `sources.json`, `og.png` och den byggda sidan. Arbetsmappens v3 är inte rörd, så den skiljer sig nu på fler ställen (ny P1-punkt under Presentationen).

- DeChurch m.fl. (2013) läst i fulltext: 13 % på s. 563, 2 % på s. 564. Bild 15 hänvisar direkt, utan O'Neill och McLarnon som mellanled.
- "En enstaka timme ger liten effekt utan övning" omformulerat på bild 22 och 26 med Lacerenza m.fl. (2017) som källa. Ny rad i `sources.json`, 42 texter, `og.png` omtagen.
- Bild 13: stödet för Glasls modell hos Scheppa-Lahyani och Zapf (2023) tillagt i manuset. Källraden på bildytan ("inte en statistiskt prövad modell") är inte ändrad, förslag i `BACKLOG.md`.
- Konfliktkunskapens ABC: 2006 bytt mot 2013 överallt (24 förekomster i bildspelet, år och APA-post i `sources.json`).
- de Wit m.fl. (2012): abstractet kontrollerat, siffrorna i manuset inte. Öppen kopia finns i Leidens arkiv men gick inte att hämta från sessionen.

Varje ändring i bildspelet är ett strängbyte i XML-delen med krav på exakt träffantal, övriga zip-delar byte för byte orörda. Inte renderat i PowerPoint. `build.py`, `tsc --strict` och `check_page.js` PASS. Inget deployat.

## Nattbatch 2026-10-06, grenen `batch/2026-10-06`

Fyra commits, sammanfogade med `main` och live på Pages 2026-10-07 på Patriks order. Pages serverar `main`, så sidan och den nedladdade filen är nu de nya.

- Kontrasten i nedladdningsrutan rättad, `check_page.js` fäller under 4,5:1.
- `sources.json`: Hao m.fl. har 168 urval, Juncadella 14 studier kontrollerat i fulltext. De två uppgifterna hämtades 2026-10-06, sidfoten och `CHECKED` säger fortfarande 2026-09-18 eftersom citeringarna inte hämtades om.
- `konfliktkompetens.pptx`: källraden på bild 24 säger nu Jordan (2014). Filen skiljer sig därmed från arbetsmappens v3 på det stället, och sidan anger 277 kB.
- Källkontroll av Jordan (pyramiden, A-hörnet) antecknad i `BACKLOG.md`, tillsammans med ett nytt fynd: Konfliktkunskapens ABC är daterad 2013 i PDF:en.

Orörda eftersom de kräver Patrik eller arbetsmappen: de tre P1-punkterna om manuset, de Wit-PDF:en, punkterna under Presentationen och gruppfiltret (villkoret "används mer än som referens" är inte uppfyllt).

## Förbättringsrunda 2026-11-04, grenen `claude/forbattringar-2026-11-04` (PR #1, mergad i `main` 2026-11-04)

Bara tillgänglighet och buggar. `sources.json` och bildspelet är orörda.

- Tryckytor 44 px: kopieringsknapparna (36 px synligt, `::before` når ut till cellens hörn) och nedladdningslänken (utfyllnad med negativ marginal, rutan växer inte). Svarar på UX-raden 2026-10-30 (Fitts-mål).
- `app.js`: när urklippet inte går att nå kastades ett ohanterat fel och inget hände. Nu säger statusraden "Kunde inte kopiera. Markera texten och kopiera för hand." Statusraden töms före varje ny text, så att två likadana kopieringar i rad läses upp båda gångerna.
- `check_page.js` prövar båda: tryckytorna och sidan utan urklipp. Båda testerna fäller på den gamla koden.

Verifierat: `build.py` PASS (41 rader), `tsc --strict` PASS, `check_page.js` PASS, axe-core 0 fel vid 390 och 1280 px. `check_page.js` kördes mot en kopia av live-sajtens `/style.css`, syskonrepot fanns inte i sessionen. Inget deployat. P1-punkterna i `BACKLOG.md` är orörda, de kräver Patrik.

## Funktionsrunda 2026-11-24, grenen `feat/2026-11-24`

Ingen öppen punkt i `BACKLOG.md` var en funktion eller användarbugg som går att bygga utan Patrik: P1- och P2-punkterna under Presentationen gäller arbetsmappens v3 och PowerPoint, de Wit-kapitlet kräver en manuell nedladdning, och gruppfiltret (P3) har villkoret "används mer än som referens". Sidan prövad live vid 390 och 1440 px: inga JS-fel, inga misslyckade anrop, ingen sidrullning.

- PR #1 till #4 är mergade i `main` (2026-11-04 och 2026-11-05) och live: `index.html` på orgutveckling.se/konflikt/ är byte för byte lika med `main`, och bildspelet har samma storlek (283 694 byte) live som i repot. Raderna ovan som sa "inte mergad" är rättade.
- `check_page.js` läste `/style.css` från `../elwyndaz.github.io`, som inte finns bredvid en worktree under `C:\dev\_wt`. Miljövariabeln `STYLE_CSS` pekar nu ut filen, se `AGENTS.md`.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS.

## Buggjakt 2026-11-24, grenen `hunt/2026-11-24`

Sidan genomgången som deltagare vid 390 och 1440 px: första besök, sortering med mus och tangentbord, omladdning, tabbning framåt och bakåt genom tabellen, nedladdningen (283 694 byte live, samma som repot). Inga JS-fel eller misslyckade anrop live. Två buggar rättade, båda med test i `check_page.js` som fäller på den gamla koden, se `BACKLOG.md`:

- Tabbat fokus doldes bakom den klistrade textkolumnen (1440 px) och utanför ramen (390 px). `app.js` rullar fram fokus vid `:focus-visible`.
- Datumet i överraden bröts vid bindestrecket i mobil.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS. Pushat till `main` (a090175), Pages-bygget gröna, live på https://orgutveckling.se/konflikt/: tabbning framåt och bakåt 0 dolda stopp vid 390 och 1440 px, datumet på en rad vid 390 px.

## Buggjakt 2 2026-11-24, grenen `hunt2/2026-11-24`

Det batch 6 inte gick: 404 under /konflikt/, alla länkar, Crossref-metadata mot tabellen, bildspelets siffror, sidan utan stilmall, skript eller typsnitt, andra besöket. Två fynd rättade, se `BACKLOG.md`: egen `404.html` (GitHubs engelska sida kom förut) och `og:description` plus sidfotens datum. Inga parkerade småbuggar från batch 5 eller 6 fanns kvar: öppna punkter kräver Patrik eller PowerPoint.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS. Pushat till `main` (e0861b7), Pages-bygget klart, live: https://orgutveckling.se/konflikt/bildspel svarar 404 med den svenska sidan, `og:description` och sidfoten nya, 390 och 1440 px utan fel.

## Fartrunda 2026-11-25, grenen `speed/2026-11-25`

Mätt live med headless Playwright vid 390 px (4x CPU, Slow 4G) och 1440 px, sidan och `404.html`. Siffrorna står i `BACKLOG.md` under Sidan och som Performance- och Metadata-rader i `CONTEXT.md`. Inget att vinna på bilder (sidan har inga) eller skript (`app.js` laddas sist i body). Typsnittsraden är samma som på resten av sajten och lämnad orörd. Rättat: `meta description` och canonical saknades. axe-core 0 fel vid båda bredderna.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla `index.html`.
Pushat till `main` (e905e3c), Pages-bygget klart 02:16. Live på https://orgutveckling.se/konflikt/: description och canonical på plats, efter: LCP 1 864 ms och CLS 0,001 vid 390 px, LCP 228 ms och CLS 0,034 vid 1440 px, 265 kB, axe 0 fel. LCP-skillnaden mot före är brus, ändringen rör bara metadata.

## Scenariojakt 2026-11-25, grenen `p3/2026-11-25`

Scenarier som headless Playwright-skript (upprepad användning, två flikar, flik öppen över en deploy, bredd ändrad mitt i tabbning, 420 rader, nätfel för `app.js`, utskrift). Ett fynd: utskriften klippte tabellen till 7 av 42 rader. Rättat med `@media print` i `template.html`, `check_page.js` fäller på den gamla koden. Övriga scenarier utan fynd, se `BACKLOG.md`. Inga öppna P3-funktioner att bygga: de Wit kräver en manuell nedladdning, presentationspunkterna gäller PowerPoint, CLS-punkten hör till sajtens `style.css` och gruppfiltret har ett villkor som inte är uppfyllt.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS. Pushat till `main` (f3d2f7a), Pages-bygget klart. Live på https://orgutveckling.se/konflikt/: utskriftsläget klipper 0 px, PDF:en har alla 42 texter på 5 A4-sidor, sorteringen fungerar, ingen sidrullning vid 390 px, inga JS-fel.

## Webbläsarrunda 2026-11-25, grenen `xb/2026-11-25`

Sidan prövad i WebKit (Playwright, playwright-core 1.64.1, webkit-2370, iPhone 13-profil) och Firefox (firefox-1555, 1440 px) mot Chromium: live för läsning, lokalt med `check_page.js` omkörd i varje motor. Ett fynd rättat: tabbat fokus i översta raden doldes under sidhuvudet i WebKit och Firefox, se `BACKLOG.md`. Utskriftsbredden i WebKit och Firefox lämnad som P3. Ingen riktig iPhone prövad. Livekontrollen visade att Cloudflare cachar `app.js` i 4 timmar, så `build.py` versionerar nu adressen med filens hash.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla `app.js`, fokuskontrollen 0 dolda i WebKit, Firefox och Chromium.
Pushat till `main` (3d1a11d, 0934522), Pages-bygget klart. Live på https://orgutveckling.se/konflikt/ med `app.js?v=0e6246c1`: översta raden plus 30 tabbstopp 0 dolda vid 390 och 1440 px i WebKit (Playwright), Firefox och Chromium; i WebKit med iPhone 13-profil ger tryck på Citeringar sortering och tryck på kopieringsknappen kvittot, ingen sidrullning.

## Preferensrunda 2026-11-25, grenen `prefs/2026-11-25`

Svensk text genomläst och sidan prövad i headless Chromium med mörkt läge, reducerad rörelse, 200 % zoom vid 1280 och 390 px och tvingade färger, se `BACKLOG.md`. Tre fynd rättade: kopieringskvittot syntes inte i tvingade färger (test i `check_page.js`), `404.html` rullade i sidled vid 200 % zoom i mobil, och sidfotens "och" och "&" är kursiverade så att de läses som exempel. Mörkt läge finns inte på sajten och lades inte till.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla `index.html`.
Pushat till `main` (d2d1781), Pages-bygget klart. Live på https://orgutveckling.se/konflikt/ och 404-sidan: samma preferenskontroll PASS (mörkt läge, reducerad rörelse, 200 % zoom vid 1280 och 390 px utan sidrullning, fokusringar i tvingade färger), och kopieringskvittot får systemfärgen Highlight i tvingade färger.

## Funktionsrunda 2026-12-02, grenen `feat/2026-12-02`

Ingen produktkod ändrad. De tio förslagen för repot i elwyn-dash `docs/proposals.json` saknar alla svar (inget `ja`), så inget av dem byggdes. Öppna punkter i `BACKLOG.md` kräver Patrik, PowerPoint, en manuell nedladdning eller ett annat repo, och gruppfiltret har kvar sitt villkor. Den enda punkten som gick att pröva ensam, utskriftsbredden i WebKit och Firefox (P3), gick inte att återskapa: 0 px överskott i alla tre motorerna, se `BACKLOG.md`.

## Godkända förslag 2026-12-03, grenen `ja/2026-12-03`

De sex förslag Patrik godkände 2026-12-02 är byggda, ett per commit med förslagets id i meddelandet. Bevis och siffror står i `BACKLOG.md` under Sidan.

- `ab98247db4fe9a3d`: eget id per rad (`#jordan-2014`), raden märks ut via `:target`.
- `eb10e7327c323c38`: knapp som kopierar hela referenslistan i APA-ordning.
- `df0059022be0eb74`: dold COinS-span per rad för Zotero. Inte prövad i riktiga Zotero, öppen punkt i `BACKLOG.md`.
- `4dfa9eeb54a43842`: `refresh.py`, larm om indragna källor och färska citeringar. Kört: ingen indragen, 33 tal ändrade, `CHECKED` 2026-12-03.
- `6c99c26b3b5e3ab3`: "Fri fulltext" under titeln för 11 av 36 DOI, länkar ur OpenAlex.
- `7fad821742ca0bf9`: APA-posterna jämförda med Crossref i `refresh.py`, utan Citation.js. En avvikelse (Jäppinen).

Nytt att ta ställning till: två rättelser hos Crossref (Behfar m.fl., Itzchakov m.fl.), se `BACKLOG.md`. `sources.json` fick en formändring: rad 31 hade ett blanksteg för lite, och varje post måste nu stå på en egen rad som `json.dumps` skriver den.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS, `refresh.py` PASS.
Pushat till `main` (cf3d362), Pages-bygget klart. Live på https://orgutveckling.se/konflikt/ med `app.js?v=a732b259`: `index.html` byte för byte lika med `main`, `/konflikt/#jordan-2014` visar och märker raden, 11 länkar Fri fulltext, 42 COinS-spans, knappen ger 42 referenser i urklipp (Almost först, Ågotnes sist), citeringsdatum 2026-12-03, inga JS-fel. De tre fria länkarna hos Wiley och PeerJ svarar 403 även i headless Chromium, så de är inte bekräftade.

## Nattrunda 2026-12-08, grenen `natt3/2026-12-08`

Inga öppna punkter i `BACKLOG.md` gick att bygga ensam: presentationspunkterna gäller PowerPoint och arbetsmappen, de Wit och Zotero kräver en vanlig webbläsare, CLS hör till sajtens `style.css` och gruppfiltret har kvar sitt villkor. Sidan genomgången i stället, ett fynd rättat: de 126 kopieringsknapparna hade tre namn, nu säger varje namn källan ("Kopiera APA-referensen för Yuan m.fl. (2026)"), se `BACKLOG.md`. Rättelserna till Behfar och Itzchakov delvis utredda: DOI:erna i punkten är notiserna, texten går inte att nå från skript.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla `index.html` (3 unika knappnamn mot 126).

## Session 2026-12-12, instruktionsstädning (main, klar)

Bara `AGENTS.md`: WCAG-kontrollen av bildspelet körs en gång på det färdiga bildspelet i stället för efter varje ändring, och regeln om att en kontroll ger en dom är borttagen (den står i `C:\dev\CLAUDE.md`).

## 2026-12-22: gammal gren sammanslagen

Grenen `natt6/2026-12-08` är sammanslagen: en länk till en enskild källa landar direkt under tabellhuvudet, även vid första besöket. `build.py` och `check_page.js` PASS.

## Kvotbatch 2026-12-23, grenen `kvot/2026-12-23` (klar)

Fem fel rättade på sidan, detaljer i `BACKLOG.md` under Sidan: kolumnhoppet när typsnitten byts in, typsnitt från Google i strid med integritetspolicyn, namn brutna mitt i ordet, utskriften, och `app.js`-hashen som berodde på radslut. Roboto Condensed-punkten avbockad som inaktuell. `check_page.js` läser nu även `fonts/` bredvid den `style.css` som `STYLE_CSS` pekar på.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan. Pushat till `main` (8397dfb), live: `index.html` lika med `main`, 0 anrop till Google, inga konsolfel, ingen sidrullning vid 393, 1280 och 1440 px. Inte prövat: riktig Safari, riktig skrivare. Övriga öppna punkter kräver Patrik, PowerPoint eller en vanlig webbläsare.

## Kvotbatch 2026-12-23, omgång 2, grenen `kvot2/2026-12-23` (klar)

De sex godkända förslagen var redan byggda. Mätt: Markup, Lighthouse, TLS, internet.nl, Git history, WCAG och UX, se `## Audits` i `CONTEXT.md`. Två fel rättade: engelska titlar saknade språkmärkning, och "Fri fulltext" hade 19 px tryckyta, se `BACKLOG.md`.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan. Ingen sidrullning vid 393 px i Chromium, WebKit och Firefox eller vid 1280 px i Chromium. Kvar för Patrik: Zotero-provet, e-postadressen i historiken, Cloudflare-inställningarna och inloggningen till Search Console.

## Kvotbatch 2026-12-23, omgång 3, grenen `kvot3/2026-12-23` (klar)

Hela repot läst, även bildspelets text och anteckningar. Tre fel rättade, detaljer i `BACKLOG.md` under Sidan: länk till en källa landade under tabellhuvudet vid första besöket, kolumnrubriker doldes vid tabbning, och `n` skrevs oescapat. Bildspelets referenser är ordagrant lika med tabellens, utom Glasl (1982) som bara står i tabellen och fyra poddavsnitt som bara står i bildspelet. Ny fråga till Patrik: ändringsloggen i pptx-filen.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla koden. Den fristående granskningen av diffen gjordes inte, sessionen kunde inte starta en egen agent. `refresh.py` är läst men inte körd.

## Kvotbatch 2026-12-23, omgång 5 (round 5 review), grenen `kvot5/2026-12-23` (klar)

Fristående granskning av alla kodändringar från 2026-12-22 och 2026-12-23. Inget fel hittat, ingen kod ändrad, inget återställt. Bevisen står i `BACKLOG.md` under Sidan. Detta är den granskning som saknades i omgång 3.

Granskat: `app.js`, `build.py`, `template.html`, `404.html`, `check_page.js`, `sources.json`. Inte granskat: bildspelet (oförändrat i dag), riktig Safari, riktig skrivare, inklistring i Word. `build.py`, `tsc --strict` och `check_page.js` PASS mot sajtens nuvarande `style.css`. Live är `index.html`, `app.js` och `404.html` lika med `main`, utan konsolfel i Chromium, Firefox och WebKit vid 393 och 1280 px.

## Kvotbatch 2026-12-23, omgång 4, grenen `kvot4/2026-12-23` (klar)

Körd efter omgång 5. Sidan använd som deltagare i tre webbläsarmotorer. Ett fel rättat: misslyckad kopiering syns nu för alla, inte bara skärmläsare. Nytt test: `check_refresh.py`. Detaljer i `BACKLOG.md` under Sidan, med en ny fråga till Patrik om rullningen vid sortering.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS. Ingen fristående granskning av diffen: sessionen kunde inte starta en egen agent. `refresh.py` är inte kört mot riktiga Crossref, det hade ändrat citeringarna. Inte prövat: riktig iPhone, riktig skärmläsare.

## Övningen "Vad gör du?" 2026-12-29, grenen `forska/2026-12-29` (klar)

Ny övning överst på sidan, se `CONTEXT.md` och `BACKLOG.md` under Övningen. `sources.json` och bildspelet är orörda. Val som gjordes: läsanvisningen om sortering och kopiering flyttades från ingressen till en egen rubrik, Källorna, ovanför tabellen, eftersom övningen nu ligger emellan. Bokstavsförklaringen A till D flyttades med. `og.png` är omtagen.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS. Inte prövat: riktig iPhone, riktig skärmläsare. Öppet för Patrik: ton och placering.

## Prövning av övningen 2026-12-29, grenen `forska-prov/2026-12-29` (klar)

reviewedAt: 2026-12-29. Övningen använd som besökare och diffen läst av en annan agent än den som byggde. Två fel rättade: utfallet kunde hamna utanför fönstret, och ett påstående saknade stöd i den angivna källan. Detaljer i `BACKLOG.md` under Övningen.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla koden, `check_refresh.py` PASS. Inte prövat: riktig iPhone, riktig skärmläsare. Artiklarna bakom Yeomans, Galinsky, Dijkstra och de andra forskningskällorna är inte lästa om, bara jämförda med bildspelet.

## Var står din egen konflikt? 2026-12-29, grenen `forska4/2026-12-29` (klar)

reviewedAt: 2026-12-29. Ny del efter övningen, se `CONTEXT.md` och `BACKLOG.md` under samma rubrik. `sources.json`, bildspelet och övningens repliker är orörda. `og.png` är omtagen. Val som gjordes: råden för steg 5 och 6 nämner även högre chef, eftersom den närmaste chefen kan vara motparten, och en rad säger att tecknen är omskrivna efter Jordan (u.å.).

Verifierat: `build.py` PASS (42 rader) och AssertionError vid okänd källa, `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS, WebKit och Firefox PASS, axe-core 0 fel. Skärmdumpar sedda vid 393 och 1280 px. Inte prövat: riktig iPhone, riktig skärmläsare. Öppet för Patrik: placering och ton.

## Prövning av "Var står din egen konflikt?" 2026-12-29, grenen `forska4-prov/2026-12-29` (klar)

reviewedAt: 2026-12-29. Delen använd som besökare och diffen läst av en annan agent än den som byggde. Ett fel rättat: i mobil syntes inte att det fanns ett råd, nu finns länken "Läs rådet". Detaljer i `BACKLOG.md` under samma rubrik.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan. Inte prövat: riktig iPhone, riktig skärmläsare.

## Tio minuter före samtalet 2026-12-29, grenen `forska7/2026-12-29` (klar)

reviewedAt: 2026-12-29. Ny del först på sidan, se `CONTEXT.md` och `BACKLOG.md` under samma rubrik. Bildspelet är orört, `og.png` är omtagen. Val som gjordes: slutdatumet för abstracten i sidfoten är oförändrat, eftersom uppgiften om Rogers kommer ur fulltexten och fick ett eget datum. Stavningskontrollen är avstängd i fälten, så att löftet "Inget sparas eller skickas" håller. Hopplänkarna får hela bredden, annars bröts den fjärde ner på en egen rad.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, WebKit och Firefox PASS, axe-core 0 fel. Skärmdumpar sedda vid 393 och 1280 px, sektionen och stora vyn, och i tvingade färger. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare. Öppet för Patrik: sidans titel och tonen.

## Prövning av "Tio minuter före samtalet" 2026-12-29, grenen `forska7-prov/2026-12-29` (klar)

reviewedAt: 2026-12-29. Delen använd som besökare och diffen läst av en annan agent än den som byggde. Fem fel rättade: "Ta hjälp först" ledde till ett tomt formulär, långa meningar klipptes, tidigt skriven text tappades, och två fel i hur meningarna fogas ihop. Detaljer i `BACKLOG.md` under Tio minuter före samtalet. `og.png` är omtagen.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, rättningarna även prövade i WebKit och Firefox vid 320, 393 och 1280 px. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare.

## Öva på svaret 2026-12-29, grenen `forska10/2026-12-29` (klar)

reviewedAt: 2026-12-29. Ny del under öppningen, se `CONTEXT.md` och `BACKLOG.md` under Tio minuter före samtalet. `sources.json` och bildspelet är orörda, `og.png` är omtagen. Val som gjordes: den andras replik har märkningen "Den andra:" och svaren frågan "Hur svarar du?", annars syntes inte vem som sa vad. Svarsraderna i övningen och här byggs av samma funktion, `svar_html` i `build.py`.

Verifierat: `build.py` PASS (42 rader) och AssertionError vid okänd källa, `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, den nya delen PASS i WebKit och Firefox, axe-core 0 fel. Skärmdumpar sedda vid 393 och 1280 px och i tvingade färger. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare. Öppet för Patrik: tonen i replikerna, och om "Om det hettar till" ska tillbaka på sidan.

## Prövning av "Öva på svaret" 2026-12-29, grenen `forska10-prov/2026-12-29` (klar)

reviewedAt: 2026-12-29. Delen använd som besökare och diffen läst av en annan agent än den som byggde. Ett fel rättat: på pekskärm med mus kunde två reaktioner se valda ut. Detaljer i `BACKLOG.md` under Tio minuter före samtalet.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS. Skärmdumpar sedda vid 393 och 1280 px. Inte prövat: riktig telefon, riktig skärmläsare. Artiklarna bakom Yeomans, Dijkstra och Kluger är inte lästa om.

## Ordtips medan man skriver 2026-12-30, grenen `forska13/2026-12-30` (klar)

reviewedAt: 2026-12-30. Ny funktion i "Tio minuter före samtalet", se `CONTEXT.md` och `BACKLOG.md` under samma rubrik. `sources.json` och bildspelet är orörda, `og.png` är omtagen. Punkten togs i förtid, skälet står i `BACKLOG.md`. Val som gjordes: varje tips har en egen exempelmening per fält, så att den går att läsa efter fältets start. Bara "du" och "ni" räknas som etikett, eftersom "du tycker att han är jobbig" är inkännande. Knappen delar rad med den nya rubriken "Du skriver" och behåller sin plats när den döljs, annars hoppar fältet man skriver i. Rosenberg-länken öppnas i ny flik, eftersom inget är sparat.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS, WebKit och Firefox utan fel, axe-core 0 fel. Skärmdumpar sedda vid 393 och 1280 px och i tvingade färger. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare. Öppet för Patrik: tonen, ordlistan och om boken ska in i tabellen.

## Prövning av ordtipsen 2026-12-30, grenen `forska13-prov/2026-12-30` (klar)

reviewedAt: 2026-12-30. Funktionen använd som besökare och diffen läst av en annan agent än den som byggde. Fyra fel rättade: tipsen syntes inte efter "Se en för hård öppning", mjuka uttryck fick tips, dåtid missades, och knappen kunde skriva över text i äldre webbläsare. Detaljer i `BACKLOG.md` under Tio minuter före samtalet.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS. Skärmdumpar sedda vid 393 och 1280 px. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare, en riktig äldre Firefox (bara sidan med `:has()` bortplockat).

## Vad gäller samtalet? 2026-12-30, grenen `forska16/2026-12-30` (klar)

reviewedAt: 2026-12-30. Ny funktion överst i "Tio minuter före samtalet", se `CONTEXT.md` och `BACKLOG.md` under samma rubrik. `sources.json`, bildspelet och ordtipsens regler är orörda, `og.png` är omtagen. Val som gjordes: `exempel` och `hard` flyttade från fälten till lägena, så att varje text står på ett ställe. Ingressen nämner inte längre "Öva på svaret" och ordtipsen: vid 320 px fick första fältet annars inte plats i fönstret, hopplänken finns kvar och tipset förklarar sig självt.

Verifierat: `build.py` PASS (42 rader) och AssertionError vid fem inlagda datafel, `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, WebKit och Firefox PASS, axe-core 0 fel. Skärmdumpar sedda vid 393 och 1280 px med första och sista läget valt. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare. Öppet för Patrik: tonen i de sex lägena och knappnamnen.

## Prövning av "Vad gäller samtalet?" 2026-12-30, grenen `forska16-prov/2026-12-30` (klar)

reviewedAt: 2026-12-30. Funktionen använd som besökare och diffen läst av en annan agent än den som byggde. Ett fel rättat: i mobil syntes inte att valet ger en hel öppning, nu finns länken "Läs öppningen". Detaljer i `BACKLOG.md` under Tio minuter före samtalet. `og.png` är orörd, länken syns inte i den bredden.

Verifierat: `build.py` PASS (42 rader), `tsc --strict` PASS, `check_page.js` PASS och FAIL mot den gamla sidan, `check_refresh.py` PASS. Skärmdumpar sedda vid 320, 393 och 1280 px. Inte prövat: riktig telefon med tangentbord, riktig skärmläsare.
