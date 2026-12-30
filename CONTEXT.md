# CONTEXT

## Vad det här är

En olänkad arbetssida på https://orgutveckling.se/konflikt/ : en sorterbar tabell över de 42 källorna bakom ett föredrag om konflikter på jobbet (2026-09-21). Per källa: läsnivå, kortnamn, klickbar titel (länkar till DOI eller webbadress), år, citeringar, undersökt population, antal studier (för översikter och metaanalyser), APA 7-referens, hänvisning i löptext och inom parentes. Någon egen länkkolumn finns inte: länken sitter i titeln och sist i APA-referensen. Referenserna har en kopieringsknapp som tar med kursiven, och en knapp ovanför tabellen kopierar hela referenslistan i APA:s bokstavsordning. Under titeln står "Fri fulltext" där OpenAlex känner till en öppet läsbar kopia.

Varje rad har ett eget id, så att bildspel och mejl kan länka till en källa: `https://orgutveckling.se/konflikt/#jordan-2014`. Id:t är `cite` utan "m.fl.", med gemener, utan accenter och med bindestreck, plus året (`-ua` för u.å.): `yuan-2026`, `oneill-mclarnon-2018`, `agotnes-2018`, `jordan-ua`. `build.py` vägrar bygga om två rader får samma id.

Varje rad bär också en dold COinS-span (`span.Z3988`) med författare, titel, tidskrift och DOI, tänkt för Zotero-tillägget. Inte prövad i riktiga Zotero, se `BACKLOG.md`.

Överst på sidan ligger "Tio minuter före samtalet" (sedan 2026-12-29): chefen skriver klart fyra meningar och får en öppning att säga, som går att visa stort, kopiera eller börja om. Bara öppningen, aldrig ett helt manus: resten av samtalet går inte att skriva i förväg. Innan något är skrivet visas ett exempel, märkt "Exempel", och det blandas aldrig med besökarens egna meningar. Överst väljer man vad samtalet gäller (sedan 2026-12-30): sex lägen som byter exemplet, ledtexterna i fälten, repliken i "Öva på svaret" och den hårda öppningen, men aldrig det besökaren själv har skrivit. Under 900 px ligger öppningen nedanför fälten, och länken "Läs öppningen" går dit. Lägena är valda och skrivna av oss, ingen källa säger att de är de vanligaste. "Två i konflikt" är chefens samtal med den ena av de två, inte medling. Formen med fyra meningar är vår egen omsättning av Rogers m.fl. (2018), studien har inte prövat den. Texten kan gälla en namngiven medarbetare, därför sparas och skickas inget, och stavningskontrollen är avstängd i fälten (webbläsarens utökade variant kan skicka texten vidare).

Medan man skriver kan ett ordtips visas under fältet (sedan 2026-12-30): sidan citerar ett ord som brukar låsa samtalet och visar ett annat sätt att säga det. En fast ordlista, ingen AI. Tipset är ett råd, aldrig ett fel: inget blockeras, inget betyg, och öppningen ändras inte. Ett tips per fält, i ordningen etikett, motiv, generell. Ett medgivet undantag ("inte alltid", "nästan aldrig", "inte med flit") ger inget tips. Fält 1 och 4 reagerar inte på "alltid" och "aldrig", där är orden ofta inkännande eller en önskan. "Se en för hård öppning" fyller tomma fält med ett påhittat exempel, och märkningen "Exempel" står kvar tills alla fyra fälten är ändrade.

Råden för steg 1 till 4 i "Var står din egen konflikt?" länkar hit, steg 5 och 6 gör det med flit inte: där är rådet att ta hjälp.

Under öppningen ligger "Öva på svaret" (sedan 2026-12-29, `#ova`): besökaren ser sin egen sista mening, väljer om den andra säger emot, blir arg eller tystnar, och öppnar ett av tre svar för att se vad den andra säger då, varför, och källan. Allt är skrivet i förväg, ingen AI. Som i övningen märks inget svar som rätt eller fel, och det bästa svaret löser inte allt: den andra öppnar sig bara lite. "Om det hettar till" finns sedan dess bara i den stora vyn, som minneslapp.

Sedan kommer övningen "Vad gör du?" (sedan 2026-12-29): en påhittad konflikt i fyra lägen, ett per tidig tröskel i Glasls trappa (bild 14), med tre svar i varje. Ett svar visar vad som händer, varför, och länkar till källans rad i tabellen. Inget svar märks som rätt eller fel, och inget sparas eller skickas.

Efter övningen kommer "Var står din egen konflikt?" (sedan 2026-12-29), om besökarens eget fall: sex kryssrutor, en per steg 1 till 6 i Glasls trappa. Det högsta krysset avgör vilket steg som markeras och vilket råd som visas, med källa. Texten säger alltid "liknar", aldrig "är": trappan är en karta, inte en diagnos. Steg 7 till 9 har inga egna kryss, därför säger steg 6 "eller längre". Under 900 px ligger rådet nedanför kryssen, och länken "Läs rådet" går dit. Inget sparas, skickas eller läggs i adressen.

Sedan följer en nedladdningsruta: deltagarna hämtar bildspelet därifrån.

Repot är också minnet inför nästa liknande uppdrag: arbetssättet står i `AGENTS.md`.

## Vad som INTE ligger här, och varför

GitHub Pages på gratisnivån kräver ett publikt repo. Därför ligger bara sådant som tål att vara offentligt här. Talarmanuset, läslistan och alla PDF:er (upphovsrättsskyddade) ligger i en arbetsmapp utanför `C:\dev`. Sökvägen står i valvets dagsnot 2026-09-18.

Bildspelet låg tidigare bara i arbetsmappen. Patrik beslöt 2026-09-21 att publicera det här, i sin helhet, så att deltagarna kan ladda ner det. Det betyder att talarstödet i anteckningsfältet är offentligt, inklusive de egna förbehållen om enskilda studier. Vill man ta bort dem behövs en separat deltagarversion utan anteckningar.

## Filer

| Fil | Roll |
|---|---|
| `sources.json` | Enda källan till datat. En post per text, i läsordning. |
| `ovning.json` | Övningens text: fyra lägen (`lagen`) och de fyra slutpunkterna (`slut`), och `egen`: tecken, råd, varför och källa för steg 1 till 6 i "Var står din egen konflikt?" (`lank` är en valfri extra länk), och `oppning`: de fyra fälten (`falt`), `situationer` (de sex lägena i "Vad gäller samtalet?", med fyra meningar i fältordning i `exempel` och i `hard`, den för hårda varianten; det första läget är valt från start), `ordtips` (`monster` är regex-text utan ordgränser, `utom` är ord som gör träffen mjuk när de står direkt före, nycklarna i `exempel` är de fält där tipset gäller, och `kalla` eller `lank`), slutfrågan, de två replikerna i den stora vyn, varför-texten och `ova` (reaktionerna med tre svar var i "Öva på svaret") i "Tio minuter före samtalet". `kalla` är ett rad-id i tabellen. |
| `template.html` | Sidan med platshållare (`{{rows}}` med flera) och tabellens CSS. |
| `build.py` | `sources.json` + `ovning.json` + `template.html` -> `index.html`. Validerar datat med `assert`. |
| `index.html` | Byggd fil, incheckad eftersom Pages serverar repot rakt av. Redigera aldrig för hand. |
| `app.js` | Sortering, kopiering, öppningen, valet av läge, ordtipsen och reaktionerna i "Tio minuter före samtalet", byte av läge i övningen och kryssen i "Var står din egen konflikt?", ren JS med `// @ts-check`. |
| `check_page.js` | Prövar den byggda sidan i Chromium: öppningen, valet av läge, ordtipsen, öva på svaret, övningen, din egen konflikt, sortering, kopiering, mobilbredd. |
| `refresh.py` | Körs för hand. Frågar Crossref och OpenAlex om varje DOI: FAIL vid indragen källa, annars nya citeringar, `oa`-länkar och `CHECKED`. Skriver ut var APA-posterna skiljer sig från Crossref. |
| `check_refresh.py` | Provkör `refresh.py` utan nät i en tillfällig kopia: rätt fält skrivs, och inget skrivs vid indragen källa eller nätfel. |
| `konfliktkompetens.pptx` | Bildspelet som deltagarna laddar ner. Kopia av arbetsmappens `Konfliktkompetens_f_r_ABF_Sverige_v3.pptx`, byt ut den filen här när den ändras. Sedan 2026-10-06 skiljer den sig från v3: årtalet i källraden på bild 24 (2014, v3 har 2006), och sedan källkontrollen 2026-11-04 bild 4 till 10, 13, 15, 22, 26, 28, 31 och 35 (se `BACKLOG.md`). |
| `.nojekyll` | Stänger av Jekyll på Pages, så filerna serveras som de är. |

## Datamodell (`sources.json`)

`grupp` (A läs hela, B abstract plus ett ställe, C bara abstract, D hoppa över), `kort` (visningsnamn), `cite` (författardelen i en hänvisning, med `&`), `ar` (heltal eller `null` för u.å.), `cit` (Crossref-citeringar eller `null`), `pop`, `studier` (visad text eller `null`), `n` (tal att sortera antal studier på, valfritt), `apa` (referensen utan länk, `*kursiv*`), `url`, `oa` (länk till fri fulltext enligt OpenAlex, valfritt, skrivs av `refresh.py`), `sprak` (`sv` för svenska texter, utelämnat för engelska: då märks titeln med `lang="en"`).

Bara länkar till fri fulltext sparas, aldrig filerna: beslutet om upphovsrätt nedan står kvar. En post ska stå på en egen rad i filen, i den form `json.dumps` ger: `refresh.py` byter hela raden och vägrar annars.

Löptext och parentes räknas fram i `build.py` ur `cite` och `ar`: `&` blir `och` i löptext. Titeln läses ur `apa` (kursiven direkt efter året, annars texten fram till tidskriften). Fältet `titel` går före och behövs bara där regeln inte räcker, i dag bokkapitlet av Glasl. Radnumret är postens plats i filen, alltså läsordningen.

## Design

Sidan länkar `/style.css` från orgutveckling.se (repot `elwyndaz.github.io`) och ärver färger, typsnitt, sidhuvud och `.page-head`. Typsnitten kommer från sajtens `/fonts/fonts.css`, aldrig från Google Fonts: integritetspolicyn lovar det. Bara öppningen, övningen, din egen konflikt, tabellen och reservtypsnitten (`size-adjust`, mot kolumnhopp) stilas lokalt, i `template.html`. Ändras sajtens tokens följer sidan med av sig själv. Sorteringsmönstret (`aria-sort` på `th`, knapp i rubriken) kommer från `CellarTable` i repot `flaskor`.

## Hosting och synlighet

Projektrepo under `Elwyndaz`, Pages från `main` och roten. Eftersom `elwyndaz.github.io` har domänen orgutveckling.se hamnar repot på `/konflikt/` utan egen DNS. Sidan har `noindex, nofollow` och är inte länkad från sajten eller sitemap. Den får inte spärras i `robots.txt`: då läser Google aldrig `noindex`.

## Architecture

Byggs lokalt, den byggda `index.html` checkas in och Pages serverar repot rakt av.

```mermaid
graph LR
  subgraph LOCAL["Lokalt"]
    SRC[sources.json]
    OVN[ovning.json]
    TPL[template.html]
    BUILD[build.py]
    CHECK[check_page.js i Chromium]
  end

  INDEX[index.html incheckad]
  PAGES[GitHub Pages orgutveckling.se/konflikt]
  USER[Webbläsare]
  STYLE[orgutveckling.se /style.css]
  PPTX[konfliktkompetens.pptx]

  SRC --> BUILD
  OVN --> BUILD
  TPL --> BUILD
  BUILD --> INDEX
  INDEX --> CHECK
  INDEX -->|git push till main| PAGES
  USER --> PAGES
  PAGES --> STYLE
  PAGES --> PPTX
```

## Stack

- Frontend: statisk HTML och `app.js` (vanilla JS med `// @ts-check`) för sortering och kopiering
- Bygge: `build.py` (Python) gör `index.html` ur `sources.json` och `template.html`
- Stil: lånar `/style.css` från orgutveckling.se, bara tabellen stilas lokalt
- Data: `sources.json`, ingen backend
- Tester: `assert` i `build.py` och `refresh.py`, `check_refresh.py`, och `node check_page.js` med Playwright
- Hosting: GitHub Pages, orgutveckling.se/konflikt, olistad med noindex

## Audits
- Headers (automated): 2026-10-27, pass, 6 of 6 on orgutveckling.se/konflikt, Observatory B+ on orgutveckling.se
- npm audit (automated): 2026-10-06, n/a, No package.json in repository; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a/konflikt.json
- Secrets (automated): 2026-12-23, pass, gitleaks 0 findings in all 75 commits on all branches and in the working tree
- Actions (automated): 2026-10-06, n/a, no GitHub Actions workflows; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a/konflikt.json
- Markup (automated): 2026-12-23, pass, html-validate 0 findings and 0 broken links on orgutveckling.se/konflikt/ (aifabriken audit-suite); 51 external links not checked
- WCAG 2.2 AA (automated): 2026-12-23, needs-review, axe-core 4.14.0 0 violations and 0 incomplete at 390 px; by script: English titles marked lang=en (3.1.2), skip link, keyboard focus never hidden (check_page.js), 320 px and text spacing (1.4.12) without clipping; no screen-reader pass
- OG image: 2026-10-27, pass, 1200x630 PNG, https://orgutveckling.se/konflikt/og.png, screenshot of the top of the page, checked live and by eye
- Database: 2026-10-25, none, static site
- OWASP Top 10: 2026-12-23, pass, all source files read in full. Injection: script payload tried in every text and link field of sources.json, escaped or rejected (n was unescaped, now must be an integer); javascript: links rejected. Misconfiguration: live CSP without inline scripts, HSTS, nosniff, frame DENY, http redirects to https. Integrity: no third-party script in the repo's pages, no dependencies. Access control, authentication, SSRF and logging: n/a, static site without login, server or storage
- ZAP baseline: 2026-10-27, n/a, static site on GitHub Pages with no server, cookies or forms; headers, TLS and markup are covered by their own columns, so a passive ZAP scan would repeat them
- Dependabot: 2026-10-29, pass, 0 open alerts
- UX (automated): 2026-12-23, warn, 5 of 6 script checks pass on the local build (no --interact); what is left of Fitts targets: the site wordmark 24 px (style.css in elwyndaz.github.io), and the copy buttons, which measure 36 px but have a 44 px hit area through ::before (tested in check_page.js); no findings in the table view at 393 and 1280 px, full law-by-law review not done
- Performance: 2026-11-25, pass, live at 390 px (4x CPU, Slow 4G) LCP 2068 ms, CLS 0.001, 265 kB; 1440 px LCP 388 ms, CLS 0.034; no images. 2026-12-23: CLS 0.008 live at 1440 px after fallback fonts, fonts now served from orgutveckling.se (cached 4 hours), LCP not remeasured
- Metadata: 2026-11-25, pass, title, description, canonical, lang sv, og:image 1200x630, favicon; no manifest (not a PWA)
- Mutation: 2026-11-04, n/a, no pure logic to mutate: app.js is 48 lines of DOM handlers (sort and copy, already driven by check_page.js in a browser), build.py is a one-shot generator whose asserts check the data, and its two helpers (italics, nbsp) are a few lines each; no unit tests exist, so a Stryker run would only measure check_page.js against UI code
- Lighthouse: 2026-12-23, pass, live, median of 3: mobile performance 98, desktop 100, a11y 100, best practices 100 (mobile LCP 1.8 s, CLS 0); SEO 66 only because of the deliberate noindex
- TLS: 2026-12-23, pass, SSL Labs A+ on all four addresses of orgutveckling.se, TLS 1.2 and 1.3, HSTS 180 days
- internet.nl: 2026-12-23, warn, 75 % on orgutveckling.se: DNSSEC missing, HSTS and cipher/hash choices fail, CAA and CSP recommended; all of it is Cloudflare zone settings, see BACKLOG.md
- Git history: 2026-12-23, warn, public repo, all 75 commits on all branches searched: 0 secrets, no phone or personal ID numbers, but 12 commits carry a private e-mail address as author, see BACKLOG.md
