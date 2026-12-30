"""build.py: sources.json + ovning.json -> index.html. Kör: uv run python build.py
Skriver en rad PASS eller kastar AssertionError med vad som är fel i datat.
Sidan ligger på orgutveckling.se/konflikt och lånar sajtens /style.css direkt.
"""
import hashlib, json, re, sys, unicodedata
from html import escape
from pathlib import Path
from urllib.parse import urlencode

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).parent
CHECKED = "2026-12-03"  # datum då citeringarna hämtades, skrivs av refresh.py
GROUPS = {"A": "Läs hela", "B": "Abstract plus ett ställe", "C": "Bara abstract", "D": "Hoppa över"}
COPY = ('<button type="button" class="kopiera" aria-label="Kopiera {label}" title="Kopiera">'
        '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="5" y="5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.4"/>'
        '<path d="M11 5V2H2v9h3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>')


def italics(s):
    parts = s.split("*")
    assert len(parts) % 2 == 1, f"udda antal * i: {s[:50]}"
    return "".join(f"<i>{escape(p)}</i>" if i % 2 else escape(p) for i, p in enumerate(parts))


def nbsp(s):
    return re.sub(r"(?<=\d) (?=\d{3}\b)", chr(0xA0), s)  # hårt blanksteg, så 4 040 inte bryts


def anchor(cite, year):
    """Radens id, så att bildspel och mejl kan länka till en källa: Yuan m.fl. 2026 -> yuan-2026, u.å. -> -ua."""
    s = unicodedata.normalize("NFKD", cite.replace(" m.fl.", "").replace("'", "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") + "-" + (str(year) if year else "ua")


def coins(r, titel, year):
    """Dold COinS-span (Z39.88): Zotero-tillägget hittar alla rader och erbjuder att spara dem på en gång."""
    forf = r["apa"].split(f" ({year}).")[0]
    namn = re.findall(r"([^,&]+), ((?:[A-ZÅÄÖ]\. ?)+)(?:, |$)", forf)
    au = [f"{e.strip()}, {f.strip()}" for e, f in namn]
    # Kontroll att tolkningen är hel: namnen ihopsatta igen ska ge APA-postens författardel. Utan komma: en organisation.
    assert ", ".join(au[:-1] + ["& " * (len(au) > 1) + au[-1]]) == forf if "," in forf else not au, f"författarna gick inte att läsa: {forf!r}"
    tidskrift = re.search(r"\*([^*]+), (\d+)\*(?:\((\d+)\))?, (?:Artikel )?([^.]+)\.$", r["apa"])
    kv = [("ctx_ver", "Z39.88-2004"), ("rft.date", str(r["ar"] or ""))]
    kv += [("rft.au", a) for a in au] or [("rft.aucorp", forf.rstrip("."))]
    if tidskrift:
        kv += [("rft_val_fmt", "info:ofi/fmt:kev:mtx:journal"), ("rft.genre", "article"), ("rft.atitle", titel)]
        kv += [(k, v) for k, v in zip(("rft.jtitle", "rft.volume", "rft.issue", "rft.pages"), tidskrift.groups()) if v]
    else:
        kv += [("rft_val_fmt", "info:ofi/fmt:kev:mtx:book"), ("rft.genre", "book"), ("rft.btitle", titel)]
    doi = r["url"].partition("https://doi.org/")[2]
    kv.append(("rft_id", f"info:doi/{doi}" if doi else r["url"]))
    return f'<span class="Z3988" title="{escape(urlencode(kv))}"></span>'


def cell_copy(html, label, kalla):
    # Källan i namnet: 126 knappar med tre likadana namn gick inte att skilja åt med skärmläsare eller röststyrning.
    return f'<span class="ref">{html}</span>{COPY.format(label=escape(f"{label} för {kalla}"))}'


rows = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
out, ids = [], {}  # ids: radens id -> hänvisningen i löptext
for nr, r in enumerate(rows, 1):
    year = str(r["ar"]) if r["ar"] else "u.å."
    assert r["grupp"] in GROUPS, f"rad {nr}: okänd grupp"
    assert isinstance(r.get("n", 0), int), f"rad {nr}: n ska vara ett heltal"  # skrivs rakt in i data-sort
    assert r["url"].startswith("https://"), f"rad {nr}: länk utan https"
    assert f"({year})" in r["apa"], f"rad {nr}: året {year} saknas i APA-posten"
    assert chr(0x2014) not in json.dumps(r, ensure_ascii=False), f"rad {nr}: tankstreck"
    assert r["cite"].split()[0] in r["apa"], f"rad {nr}: cite matchar inte APA-posten"
    lopande = f'{r["cite"].replace(" & ", " och ")} ({year})'
    parentes = f'({r["cite"]}, {year})'
    apa = f'{italics(r["apa"])} <a href="{escape(r["url"])}">{escape(r["url"])}</a>'
    # Titeln står redan i APA-posten: kursiv direkt efter året (bok, rapport) eller rak text fram till tidskriften.
    # "titel" i sources.json går före, för poster där regeln inte räcker (bokkapitel).
    rest = r["apa"].split(f"({year}). ", 1)[1]
    titel = r.get("titel") or (rest.split("*")[1] if rest.startswith("*") else rest.split(" *")[0]).rstrip(".")
    assert 10 < len(titel) < 200 and "(Red.)" not in titel, f"rad {nr}: orimlig titel {titel[:60]!r}, sätt 'titel' i sources.json"
    # Sidan är på svenska: utan lang="en" läser skärmläsaren upp de engelska titlarna med svenskt uttal (WCAG 3.1.2).
    assert r.get("sprak", "sv") == "sv", f"rad {nr}: sprak är sv eller utelämnat (engelska)"
    assert "sprak" in r or not re.search("[åäöÅÄÖ]", titel), f"rad {nr}: svensk titel, sätt 'sprak': 'sv' i sources.json"
    lang = "" if "sprak" in r else ' lang="en"'
    if lang:
        assert apa.count(escape(titel)) == 1, f"rad {nr}: titeln står inte exakt en gång i APA-posten"
        apa = apa.replace(escape(titel), f"<span{lang}>{escape(titel)}</span>")
    rid = anchor(r["cite"], r["ar"])
    assert rid not in ids, f"rad {nr}: id {rid} finns redan (samma cite och år), länkar till raden blir tvetydiga"
    ids[rid] = lopande
    assert r.get("oa", "https://").startswith("https://"), f"rad {nr}: oa-länk utan https"
    fri = f'<a class="fri" href="{escape(r["oa"])}" rel="noopener">Fri fulltext</a>' if r.get("oa") else ""
    g, cit = r["grupp"], r["cit"]
    cit_sort = "" if cit is None else cit
    cit_text = "" if cit is None else nbsp(f"{cit:,}".replace(",", " "))
    out.append(
        f'<tr id="{rid}"><td class="num" data-sort="{nr}">{nr}</td>'
        f'<td data-sort="{g}"><span class="grupp grupp-{g.lower()}" title="{GROUPS[g]}">{g}</span></td>'
        f'<td class="text">{escape(r["kort"])}</td>'
        f'<td class="titel"><a href="{escape(r["url"])}" rel="noopener"{lang}>{escape(titel)}</a>{fri}{coins(r, titel, year)}</td>'
        f'<td class="num" data-sort="{r["ar"] or ""}">{year}</td>'
        f'<td class="num" data-sort="{cit_sort}">{cit_text}</td>'
        f'<td class="bred">{escape(nbsp(r["pop"]))}</td>'
        f'<td class="halvbred" data-sort="{r.get("n", "")}">{escape(nbsp(r["studier"] or ""))}</td>'
        f'<td class="apa">{cell_copy(apa, "APA-referensen", lopande)}</td>'
        f'<td class="kort">{cell_copy(escape(lopande), "hänvisningen i löptext", lopande)}</td>'
        f'<td class="kort">{cell_copy(escape(parentes), "hänvisningen inom parentes", lopande)}</td></tr>'
    )

HEAD = [("#", "num", "ascending"), ("Grupp", "", ""), ("Text", "", ""), ("Titel", "", ""), ("År", "num", ""),
        ("Citeringar", "num", ""), ("Undersökt population", "", ""), ("Antal studier", "num", ""),
        ("APA-referens", "", ""), ("I löptext", "", ""), ("Inom parentes", "", "")]
ths = "".join(
    f'<th data-type="{typ}"' + (f' aria-sort="{sort}"' if sort else "") + f'><button type="button">{name}</button></th>'
    for name, typ, sort in HEAD)
legend = "".join(f'<li><span class="grupp grupp-{k.lower()}">{k}</span> {v}</li>' for k, v in GROUPS.items())


def trappa_html(steg=None):
    """Glasls nio steg som stapelrad, med ett steg markerat eller inget."""
    return ('<ol class="trappa" aria-label="Glasls konflikttrappa">'
            + "".join(f'<li style="--steg:{s}"{" aria-current=" + chr(34) + "step" + chr(34) if s == steg else ""}>{s}</li>' for s in range(1, 10)) + "</ol>")


def rad_html(e):
    """Rådet för ett steg i "Var står din egen konflikt?". data-liknar är statusradens text: liknar, aldrig är."""
    langre = " eller längre" if e["steg"] == 6 else ""  # steg 7 till 9 har inga egna kryss
    lank = f'<a class="kalla" href="{escape(e["lank"]["url"])}" rel="noopener">{escape(e["lank"]["text"])}</a>' if "lank" in e else ""
    # Steg 5 och 6 får ingen länk till öppningen: där är rådet att ta hjälp, inte att prata själv.
    forbered = '<a class="till-oppning" href="#oppning">Förbered samtalet</a>' if e["steg"] <= 4 else ""
    return (f'<div class="utfall rad" data-steg="{e["steg"]}" data-liknar="Det här liknar steg {e["steg"]} av 9{langre}: {escape(e["namn"])}" hidden>'
            f'<h3>Råd när det liknar steg {e["steg"]}{langre}<span class="namn">: {escape(e["namn"])}</span></h3><p class="hander">{escape(e["rad"])}</p>'
            f'<p class="varfor">{escape(e["varfor"])}</p>{forbered}<a class="kalla" href="#{e["kalla"]}">Källa: {escape(ids[e["kalla"]])}</a>{lank}</div>')


def hettar_html(o):
    """"Om det hettar till": minneslappen i den stora vyn."""
    return ('<h3>Om det hettar till</h3><ul class="hettar">' + "".join(
        f'<li><p class="hander"><span class="nar">{escape(h["nar"])}:</span> {escape(h["replik"])}</p></li>'
        for h in o["hettar"]) + "</ul>")


def svar_html(grupp, svar):
    """Svaren är <details> med samma name: webbläsaren stänger det förra när nästa öppnas."""
    return '<div class="svar">' + "\n".join(
        f'<details name="{escape(grupp)}"><summary>{escape(s["svar"])}</summary><div class="utfall"><p class="hander">{escape(s["hander"])}</p>'
        f'<p class="varfor">{escape(s["varfor"])}</p><a class="kalla" href="#{s["kalla"]}">Källa: {escape(ids[s["kalla"]])}</a></div></details>'
        for s in svar) + "</div>"


def ova_html(o):
    """"Öva på svaret": den andras reaktion på besökarens egen öppning. Alla reaktioner ligger färdiga i HTML:en, app.js visar en i taget."""
    knappar = "".join(f'<button type="button" class="btn-outline" data-reaktion="reaktion-{escape(r["id"])}" aria-pressed="{"false" if i else "true"}">{escape(r["knapp"])}</button>'
                      for i, r in enumerate(o["ova"]["reaktioner"]))
    reaktioner = "\n".join(
        f'<div class="reaktion" id="reaktion-{escape(r["id"])}"{" hidden" if i else ""}><p class="namn">{escape(r["knapp"])}</p>'
        f'<p class="hander"><span class="nar">Den andra:</span> {escape(r["hander"])}</p><p class="fraga">Hur svarar du?</p>{svar_html("ova-" + r["id"], r["svar"])}</div>'
        for i, r in enumerate(o["ova"]["reaktioner"]))
    return (f'<div id="ova"><h3>Öva på svaret</h3><p class="varfor">{escape(o["ova"]["inledning"])}</p>'
            f'<p class="ova-du"><span class="nar">Du: <span class="exempel">Exempel</span></span>”<span id="ova-du">{escape(o["falt"][-1]["start"])} {escape(o["situationer"][0]["exempel"][-1])}. {escape(o["fraga"])}</span>”</p>'
            f'<div class="reaktioner" role="group" aria-label="Den andras reaktion">{knappar}</div>\n{reaktioner}'
            '<p class="varfor">Reaktionerna och replikerna är påhittade. Greppen kommer ur källorna.</p></div>')


def ordtips_html(o, nr):
    """Ordtipsen för ett fält, i den ordning de går före varandra. app.js klonar det första vars monster träffar och sätter in ordet."""
    ut = []
    for t in o["ordtips"]:
        if str(nr) not in t["exempel"]:
            continue
        # Ny flik: på väg tillbaka från en annan sida kan fälten vara tomma, och inget är sparat.
        kalla = (f'<a class="kalla" href="{escape(t["lank"]["url"])}" target="_blank" rel="noopener">{escape(t["lank"]["text"])}</a>' if "lank" in t
                 else f'<a class="kalla" href="#{t["kalla"]}">Källa: {escape(ids[t["kalla"]])}</a>')
        ut.append(f'<template data-tips="{escape(t["id"])}" data-monster="{escape(t["monster"])}" data-utom="{escape(t.get("utom", ""))}"><p>Du skrev ”<span class="ord"></span>”. {escape(t["text"])}</p>'
                  f'<p>Till exempel: ”{escape(o["falt"][nr - 1]["start"])} {escape(t["exempel"][str(nr)])}.”</p>{kalla}</template>')
    return "".join(ut)


def oppning_html(o):
    """"Tio minuter före samtalet". Första lägets exempel ligger färdigt i HTML:en, app.js byter ut det mot ett annat läges eller besökarens egna meningar."""
    forsta = o["situationer"][0]
    lista = lambda texter: escape(json.dumps(texter, ensure_ascii=False))
    knappar = "".join(f'<button type="button" class="btn-outline" aria-pressed="{"false" if i else "true"}" data-exempel="{lista(s["exempel"])}" data-hard="{lista(s["hard"])}">{escape(s["knapp"])}</button>'
                      for i, s in enumerate(o["situationer"]))
    falt = "\n".join(
        f'<div class="mening"><label for="mening-{i}">{escape(f["start"])} …</label><p id="hjalp-{i}">{escape(f["hjalp"])}</p>'
        # spellcheck av: webbläsarens utökade stavningskontroll kan skicka texten till en server, och den kan gälla en namngiven medarbetare.
        f'<textarea id="mening-{i}" rows="2" autocapitalize="none" autocomplete="off" spellcheck="false" aria-describedby="hjalp-{i} tips-{i}" '
        f'data-start="{escape(f["start"])}" data-hard="{escape(hard)}" placeholder="{escape(exempel)}"></textarea>'
        # Tom men aldrig dold: en statusrad som visas i samma stund som den fylls läses inte säkert upp.
        f'<div class="ordtips" id="tips-{i}" role="status"></div>{ordtips_html(o, i)}</div>'
        for i, (f, exempel, hard) in enumerate(zip(o["falt"], forsta["exempel"], forsta["hard"]), 1))
    text = "".join(f'<p>{escape(f["start"])} {escape(e)}.</p>' for f, e in zip(o["falt"], forsta["exempel"])) + f'<p>{escape(o["fraga"])}</p>'
    rubrik = 'Din öppning <span class="exempel">Exempel</span>'
    return (f'<div class="valj-situation"><h3 id="situation-rubrik">Vad gäller samtalet?</h3><div class="reaktioner situationer" role="group" aria-labelledby="situation-rubrik">{knappar}</div><a href="#din-oppning" class="till-rad">Läs öppningen</a></div>\n'
            f'<div class="forbered"><form id="oppning-form" autocomplete="off"><div class="skriv-rad"><h3>Du skriver</h3>'
            f'<button type="button" class="btn-outline" id="prova-hard">Se en för hård öppning</button></div>\n{falt}</form>\n'
            f'<div><h3 id="din-oppning" tabindex="-1">{rubrik}</h3><div class="oppning-text" id="oppning-text">{text}</div>'
            '<p class="hogt">Säg den högt en gång. Resten av samtalet går inte att skriva i förväg.</p>'
            '<p class="forbered-knappar"><button type="button" class="btn-primary" id="visa-stort">Visa stort</button>'
            '<button type="button" class="btn-outline" id="kopiera-oppning">Kopiera</button>'
            '<button type="reset" form="oppning-form" class="btn-outline">Börja om</button></p>'
            f'{ova_html(o)}'
            f'<h3>Varför så här?</h3><p class="varfor">{escape(o["varfor"])}</p>'
            f'<a class="kalla" href="#{o["kalla"]}">Källa: {escape(ids[o["kalla"]])}</a></div></div>\n'
            f'<dialog id="stor" aria-labelledby="stor-rubrik"><div class="stor-inne"><h3 id="stor-rubrik" tabindex="-1">{rubrik}</h3>'
            f'<div class="oppning-text">{text}</div>{hettar_html(o)}</div>'
            '<form method="dialog"><button class="btn-primary">Stäng</button></form></dialog>')


def lage_html(i, l):
    """Ett läge i övningen."""
    bakat = f'<button type="button" class="btn-outline" data-till="lage-{i - 1}">Föregående</button>' if i > 1 else ""
    framat = f'<button type="button" class="btn-primary" data-till="lage-{i + 1}">{"Nästa läge" if i < 4 else "Fyra saker att ta med"}</button>'
    return (f'<div class="lage" id="lage-{i}"{" hidden" if i > 1 else ""}><div><h3 tabindex="-1">Läge {i} av 4</h3>'
            f'{trappa_html(l["steg"])}'
            f'<p class="steg"><b>Steg {l["steg"]} av 9: {escape(l["namn"])}</b><br>Tröskeln till steg {l["steg"] + 1}: {escape(l["troskel"])}</p>'
            f'<p class="situation">{escape(l["situation"])}</p><p class="fraga">{escape(l["fraga"])}</p></div>'
            f'{svar_html(f"lage-{i}", l["svar"])}<p class="lage-nav">{bakat}{framat}</p></div>')


ovn = json.loads((ROOT / "ovning.json").read_text(encoding="utf-8"))
assert chr(0x2014) not in json.dumps(ovn, ensure_ascii=False), "ovning.json: tankstreck"
assert len(ovn["lagen"]) == 4 and all(len(l["svar"]) == 3 for l in ovn["lagen"]), "ovning.json: ska vara 4 lägen med 3 svar"
assert [e["steg"] for e in ovn["egen"]] == [1, 2, 3, 4, 5, 6], "ovning.json: egen ska ha steg 1 till 6 i ordning"
assert all(e["lank"]["url"].startswith("https://") for e in ovn["egen"] if "lank" in e), "ovning.json: länk utan https"
opp = ovn["oppning"]
assert len(opp["falt"]) == 4 and all(f[k].strip() for f in opp["falt"] for k in ("start", "hjalp")), "ovning.json: oppning ska ha 4 fält med start och hjalp"
situationer = opp["situationer"]
assert len({s["id"] for s in situationer}) == 6 == len(situationer) and all(s["knapp"].strip() for s in situationer), "ovning.json: situationer ska vara 6 med egna id och knapptext"
for s in situationer:
    assert all(len(s[k]) == 4 and all(t.strip() for t in s[k]) for k in ("exempel", "hard")), f"ovning.json: situationen {s['id']} ska ha 4 meningar i exempel och hard"
tips = opp["ordtips"]
assert len({t["id"] for t in tips}) == 3 == len(tips), "ovning.json: ordtips ska ha 3 typer med egna id"
assert all(t["exempel"] and set(t["exempel"]) <= set("1234") for t in tips), "ovning.json: ordtips har exempel för fält 1 till 4"
assert all(("kalla" in t) != ("lank" in t) and t.get("lank", {"url": "https://"})["url"].startswith("https://") for t in tips), "ovning.json: ordtips ska ha antingen kalla eller lank med https"


def tips_for(nr, text):
    """Samma val som i app.js: första typen som träffar i fältet. "utom" prövas bara i app.js, sidans egna exempel använder det inte."""
    return next((t["id"] for t in tips if str(nr) in t["exempel"] and re.search(rf"(?<!\w)(?:{t['monster']})(?!\w)", text, re.I)), None)


for s in situationer:
    assert [tips_for(i, h) for i, h in enumerate(s["hard"], 1)] == ["etikett", "generell", "motiv", None], f"ovning.json: det hårda exemplet i {s['id']} ska tända etikett, generell, motiv och inget"
egna_ord = [(i, e) for s in situationer for i, e in enumerate(s["exempel"], 1)] + [(int(i), e) for t in tips for i, e in t["exempel"].items()]
fel = [e for i, e in egna_ord if tips_for(i, e)]
assert not fel, f"ovning.json: ett exempel på hur man säger det i stället ger självt ett ordtips: {fel}"
reaktioner = opp["ova"]["reaktioner"]
assert len({r["id"] for r in reaktioner}) == 3 == len(reaktioner) and all(len(r["svar"]) == 3 for r in reaktioner), "ovning.json: ova ska ha 3 reaktioner med egna id och 3 svar"
okand = {s["kalla"] for l in ovn["lagen"] + reaktioner for s in l["svar"]} | {e["kalla"] for e in ovn["egen"] + opp["hettar"] + [opp] + [t for t in tips if "kalla" in t]}
okand -= ids.keys()
assert not okand, f"ovning.json: källan finns inte i tabellen: {okand}"
ovning = "\n".join(lage_html(i, l) for i, l in enumerate(ovn["lagen"], 1)) + (
    '\n<div class="lage slut" id="lage-5" hidden><div><h3 tabindex="-1">Fyra saker att ta med</h3><ul class="ta-med">'
    + "".join(f"<li>{escape(p)}</li>" for p in ovn["slut"])
    + '</ul><p class="karta">Trappan är en karta, inte en diagnos. <a href="#din-konflikt" class="inline-link">Var står din egen konflikt?</a> <a href="#bildspel" class="inline-link">Hämta bildspelet</a></p></div>'
    '<p class="lage-nav"><button type="button" class="btn-outline" data-till="lage-4">Föregående</button>'
    '<button type="button" class="btn-primary" data-till="lage-1" data-borja-om>Börja om</button></p></div>')

kryss = "\n".join(f'<label><input type="checkbox" value="{e["steg"]}"> <span>{escape(e["tecken"])}</span></label>' for e in ovn["egen"])
rad = "\n".join(rad_html(e) for e in ovn["egen"])

page = (ROOT / "template.html").read_text(encoding="utf-8")
for key, val in {"{{ths}}": ths, "{{rows}}": "\n".join(out), "{{legend}}": legend, "{{oppning}}": oppning_html(opp), "{{ovning}}": ovning, "{{trappa}}": trappa_html(), "{{kryss}}": kryss, "{{rad}}": rad, "{{n}}": str(len(rows)), "{{checked}}": f'<span class="datum">{CHECKED}</span>',
                 # Cloudflare framför Pages cachar app.js i 4 timmar: innehållshash i adressen, så en ändring når fram direkt.
                 "{{appv}}": hashlib.sha256((ROOT / "app.js").read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]}.items():
    assert key in page, f"mallen saknar {key}"
    page = page.replace(key, val)
assert "{{" not in page, "oersatt platshållare i mallen"
(ROOT / "index.html").write_text(page, encoding="utf-8", newline="\n")
print(f"PASS: {len(rows)} rader skrivna till index.html")
