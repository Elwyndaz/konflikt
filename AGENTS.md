# AGENTS

Det som kostade tid 2026-09-18, skrivet så att nästa föredrag eller litteraturuppdrag går fortare. Vad repot är står i `CONTEXT.md`, öppna punkter i `BACKLOG.md`.

## Verifiera i det här repot

```
uv run python build.py        # PASS eller AssertionError som säger vilken rad
npx -y -p typescript tsc --allowJs --checkJs --strict --noEmit --target es2022 --lib es2022,dom,dom.iterable app.js
node check_page.js            # PASS eller FAIL med det som skilde
STYLE_CSS=C:/dev/elwyndaz.github.io/style.css node check_page.js   # i en worktree under C:\dev\_wt
```

Ändras `refresh.py`: `uv run python check_refresh.py` provkör det i en tillfällig kopia med påhittade svar, utan nät.

Ändra data i `sources.json`, aldrig i `index.html`. Bygg, kör alla tre, committa båda filerna.

Före ett nytt föredrag: `uv run python refresh.py`, sedan de tre ovan. Det frågar Crossref och OpenAlex om varje DOI (72 anrop, utan nyckel och utan e-postadress), stannar med FAIL om en källa är indragen, och skriver annars citeringar, `oa`-länkar och `CHECKED`. Läs `git diff` före commit: skriptet ändrar `sources.json` och `build.py`. Raderna under OBS och APA är larm att läsa, inte fel.

## Källarbete

- **Filnamn ljuger.** Två nedladdade PDF:er var byte för byte samma fil som en annan artikel. Kör `cmp` mot syskonfilerna eller sök på förstaförfattarens namn i texten innan filnamnet litas på.
- **Tre nivåer av kontroll, antecknade per påstående:** fulltext, abstract, andrahand. En siffra som står på en bild ska vara kontrollerad minst i artikelns eget abstract. Skriv nivån i läslistan när påståendet skrivs, inte efteråt.
- **Läs abstractet även för källor som bara citeras i förbifarten.** Det hittade två saker: en siffra som bara var belagd i andra hand stod ordagrant i originalets abstract, och ett påstående i manuset var snedare än källan (artikeln gav stöd åt modellen, manuset nämnde bara förbehållet).
- **Öppna API:er, i den här ordningen:** Crossref (`api.crossref.org/works/<doi>`) för författare, full titel, volym, sidor och `is-referenced-by-count`. OpenAlex (`api.openalex.org/works/doi:<doi>`, fältet `abstract_inverted_index`) för abstract. Saknas det (vanligt för Elsevier och Springer): Semantic Scholar (`/graph/v1/paper/DOI:<doi>?fields=abstract`), sedan PubMed E-utilities (`esearch` på `<doi>[doi]`, `efetch` med `rettype=abstract`). Förlagens egna sidor svarar med inloggning eller kakruta, men Springer (link.springer.com) har hela abstractet i metataggen `dc.description` i den råa HTML:en.
- **OpenAlex utan nyckel räcker för uppslag per DOI** (prövat 2026-12-03): svarshuvudet `X-RateLimit-Limit` säger 1000 per dag, och ett uppslag på `works/doi:<doi>` kostar 0 (`X-RateLimit-Credits-Used: 0`, 1000 kvar efter drygt 70 anrop). Uppgiften om 100 credits per dag gick inte att bekräfta. Sökningar och listor är inte prövade.
- **Crossref visar indragningar i `updated-by`** (`type: retraction`, ofta två notiser för samma indragning: `source: publisher` och `retraction-watch`). Rättelser står i samma fält med `type: correction`.
- **Skicka aldrig en e-postadress till ett API.** Crossref och OpenAlex svarar utan `mailto=`. Säg det uttryckligen i varje agentprompt som får webbverktyg.
- **Crossref-citeringar är lägre än Google Scholar** (bara verk med DOI räknas). Jämför inom listan, inte mot Scholar. Lågt tal betyder oftast ny artikel.
- **Databasernas år är ofta nätåret.** APA vill ha tryckåret: ta volym, häfte och år ur Crossref `published-print`.
- **PDF utan textlager går inte att ordsöka.** Säg det och flagga påståendet som okontrollerat i stället för att tillskriva ur minnet.
- **Textlager kan vara trasigt i stället för saknat.** Jordans PDF:er på gu.se (utskrivna ur Firefox) ger teckensallad i både pypdf och pymupdf. Rendera sidorna (`page.get_pixmap(dpi=75).save(...)` i pymupdf) och läs bilderna: 15 sidor går fort.
- **pypdf skriver hundratals kB varningar på stderr.** Kör med `2>/dev/null` och låt skriptet skriva egna korta träffrader.
- **Påstå inte mer än källan bär.** "Konflikt är nyttigt" ströks ur föredraget eftersom metaanalysen visar negativa samband för alla fyra konflikttyper. Samband är inte orsak: skriv "hänger ihop med".

## APA 7 på svenska

- Tre eller fler författare: `m.fl.` från första hänvisningen. Två: `och` i löptext, `&` inom parentes. Komma före årtalet inom parentes.
- Andrahandskälla: `(DeChurch m.fl., 2013, refererad i O'Neill & McLarnon, 2018)`, och bara den lästa källan i referenslistan.
- Utan år: `u.å.`. Artikel utan sidnummer: `Artikel 890`. Titlar i meningsversal, versal efter kolon. Upp till 20 författare skrivs ut.

## PowerPoint med python-pptx

- **Har användaren sparat filen i PowerPoint: redigera på plats, bygg inte om från generatorn.** Ombyggnad kastar handgjorda ändringar. Notera generatorns eftersläpning i `BACKLOG.md`.
- **Före varje skrivning:** finns en `~$`-låsfil är filen öppen, avbryt. Kopiera originalet till en tillfällig mapp. Skriv till en kopia, kontrollera, kopiera sedan över.
- **Byt text med `run.text`, inte genom att skapa nya stycken.** Typsnitt, storlek och färg sitter på run-nivå och ärvs då gratis.
- **Patchskript ska kunna misslyckas högt:** `assert text.count(old) == 1` per ersättning, och en vakt som vägrar köra två gånger.
- **En enstaka textändring: byt strängen i bildens XML-del och skriv om zip-filen med övriga delar orörda** (`zipfile`, `writestr(info, data)` i samma ordning). Då går det att kräva att exakt en del skiljer i bytes. python-pptx serialiserar om alla 159 delar för samma ändring. Kräv att strängen finns i exakt en del, exakt en gång.
- **Jämför innebörd, inte bytes.** En pptx är en zip med XML som serialiseras om vid varje sparning, så en byte-jämförelse larmar på allt. Jämför form, position, text och dold-flagga per bild.
- **Talarmanus:** pptxgenjs lägger hela manuset i ett stycke med råa radmatningar. Dela upp det i riktiga stycken. Länk sätts med `run.hyperlink.address`. PowerPoints `NotesPage.Hyperlinks` ger 0 ändå: räkna `Run.ActionSettings(1).Hyperlink.Address` per textkörning över COM.
- **Rendera med PowerPoint över COM** (`Presentations.Open(path, $true, $false, $false)`, `Slide.Export(png, "PNG", 1600, 900)`). Det är exakt den bild användaren själv ser. Rendera till en ny tom mapp.
- **Kontrast:** kör en WCAG-kontroll över alla textkörningar en gång när bildspelet är färdigt, inte bara på de bilder som rördes.

## Sidan

- **Projektrepo på samma domän ärver sajtens `/style.css`.** Ingen kopia av designsystemet behövs. I testet besvaras `/style.css` från syskonrepot.
- **`tsc --checkJs --strict` på ren JS hittade ett riktigt fel:** `const status` på toppnivå krockar med `window.status`. Döp inte toppnivåvariabler efter globala namn (`status`, `name`, `top`, `event`).
- **Utskrift prövas från nedrullat läge och i en riktig PDF.** Klistrade element trycks där de står, och Chromium upprepar ett tabellhuvud tomt om knappen i `th` har en egen ruta (`display:contents` löser det). Rendera sidan 2, inte bara sidan 1.
- **Urklipp kräver säker kontext.** I testet: `http://localhost/...`, inte ett påhittat värdnamn, annars är `navigator.clipboard` odefinierat. Skrivningen är asynkron: vänta på kvittoklassen innan urklippet läses.
- **`ClipboardItem` med både `text/plain` och `text/html`** gör att kursiven följer med till Word.
- **Cloudflare cachar `app.js` i 4 timmar, HTML:en inte.** `build.py` sätter `?v=<hash>` på skriptet; verifiera live med `curl -sI .../app.js` (`cf-cache-status`), inte med en egen frågesträng, som går förbi cachen.
- **Pröva i WebKit och Firefox, inte bara Chromium.** De rullar fönstret annorlunda vid tabbning (ramen hamnade under det klistrade sidhuvudet). `playwright-core` i `C:\dev\elwyn-dash\fabrik` har webkit och firefox; byt `chromium` mot `pw[B]` i en kopia av `check_page.js` och hoppa över urklippsläsningen, som bara går i Chromium.
- **Pilar i `::after` hamnar i knappens tillgängliga namn.** Skriv `content:"\2195" / ""`, riktningen kommer ändå från `aria-sort`.
- **Klistrade celler kräver `border-collapse:separate`.** Med `collapse` följer kantlinjerna inte med och innehåll lyser igenom. En klistrad kolumn i mobil åt 70 % av bredden: slå bara på den från 760 px.
- **Pröva bredare än den egna testskärmen.** Första versionen testades vid 1440 och 375 px och rullade i sidled på en bred skärm fast allt hade rymts: sajtens `.wrap` är låst till 1440 px och tabellen hade `width:max-content` med fasta kolumnbredder. Nu: `.wrap{max-width:none}` på den här sidan, `width:100%` på tabellen och bara `min-width` på textkolumnerna. `check_page.js` kräver noll sidrullning vid 1920 och 2560 px.
- **Tomma värden sorteras sist åt båda hållen,** annars fyller de toppen vid fallande sortering.
- **Rad-id och `:target`:** raden hamnar under de två klistrade huvudena utan `scroll-margin-top` på `tr:target`. I testet: mät märkningen på något bara den utpekade raden har (kantstrecket), inte på bakgrunden, som en rad under muspekaren delar.
- **`sed` med bakstreck i Git Bash på Windows felar** ("Invalid back reference"). Använd redigeringsverktyget för CSS med `\2195` och liknande.

## Arbetssätt

- **Fråga tidigt var resultatet ska läsas.** Samma lista levererades fyra gånger (punktlista, med länkar, flera tabeller, en tabell) innan det stod klart att den skulle vara sorterbar i en webbläsare. En referenstabell med fler än fem kolumner hör hemma på en sida, inte i en chatt.
- **Tvetydig instruktion, liten och ångerbar ändring:** gör den rimligaste tolkningen, säkerhetskopiera först, säg vilken tolkning som valdes och hur man backar.
- **Hittar du något som motsäger materialet, rätta inte tyst.** Säg vad källan säger, vad materialet säger, och föreslå en formulering.
