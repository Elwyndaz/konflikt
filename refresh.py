"""refresh.py: frågar Crossref om varje DOI i sources.json. Körs för hand före nästa föredrag:

    uv run python refresh.py      # sedan build.py och check_page.js, och läs git diff före commit

FAIL (exit 1, inget skrivs) om Crossref anger att en källa är indragen. Annars skrivs färska citeringar
och OpenAlex länk till fri fulltext ("oa") till sources.json och dagens datum till CHECKED i build.py. Ingen e-postadress skickas (AGENTS.md).
Crossref ser bara artikeln själv och täcker inte allt: ett PASS är inget intyg om att källan håller.
"""
import json, re, sys, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).parent
INDRAGEN = {"retraction", "withdrawal", "removal"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "refresh.py/1.0"})
    with urllib.request.urlopen(req, timeout=30) as svar:
        return json.load(svar)


def updates(work):
    """(indragningar, övriga uppdateringar) ur Crossrefs updated-by, en text per notis."""
    notiser = {(u.get("type", ""), u.get("DOI", "")) for u in work.get("updated-by", [])}
    text = lambda typ, doi: f"{typ} https://doi.org/{doi}"
    return (sorted(text(*n) for n in notiser if n[0] in INDRAGEN),
            sorted(text(*n) for n in notiser if n[0] not in INDRAGEN))


def line(r):
    """En post så som den står i sources.json: en rad per post. Tomraderna mellan grupperna rörs inte."""
    return json.dumps(r, ensure_ascii=False)


# Självkontroll på Crossrefs verkliga form (10.1177/0956797615575277, indragen 2023, två notiser om samma indragning).
_prov = {"updated-by": [{"DOI": "10.1/x", "type": "retraction", "source": "retraction-watch"},
                        {"DOI": "10.1/x", "type": "retraction", "source": "publisher"},
                        {"DOI": "10.1/y", "type": "correction"}]}
assert updates(_prov) == (["retraction https://doi.org/10.1/x"], ["correction https://doi.org/10.1/y"]), updates(_prov)
assert updates({}) == ([], [])

if __name__ == "__main__":
    src = ROOT / "sources.json"
    text = src.read_text(encoding="utf-8")
    rows = json.loads(text)
    indragna, obs, andrade, doier, fria = [], [], 0, 0, 0
    for nr, r in enumerate(rows, 1):
        doi = r["url"].partition("https://doi.org/")[2]
        if not doi:
            continue
        doier += 1
        gammal = line(r)
        assert text.count(gammal) == 1, f"rad {nr}: posten står inte på en egen rad i sources.json"
        work = get("https://api.crossref.org/works/" + urllib.parse.quote(doi))["message"]
        vem = f'rad {nr} {r["kort"]}'
        ut, ovrigt = updates(work)
        indragna += [f"{vem}: {u}" for u in ut]
        obs += [f"{vem}: {u}" for u in ovrigt]
        cit = work["is-referenced-by-count"]
        andrade += cit != r["cit"]
        r["cit"] = cit
        # Fri fulltext enligt OpenAlex: bara länken sparas, aldrig filen (upphovsrätten, se CONTEXT.md).
        oa = get("https://api.openalex.org/works/doi:" + urllib.parse.quote(doi) + "?select=open_access")["open_access"]
        r.pop("oa", None)
        if oa["is_oa"] and oa["oa_url"]:
            r["oa"] = oa["oa_url"].replace("http://", "https://", 1)  # hdl.handle.net anges med http, build.py kräver https
            fria += 1
        text = text.replace(gammal, line(r))

    if indragna:
        print("FAIL: indragen källa, inget skrivet\n  " + "\n  ".join(indragna))
        sys.exit(1)
    idag = date.today().isoformat()
    bygg = ROOT / "build.py"
    kod, n = re.subn(r'CHECKED = "\d{4}-\d\d-\d\d"', f'CHECKED = "{idag}"', bygg.read_text(encoding="utf-8"))
    assert n == 1, "CHECKED hittades inte i build.py"
    src.write_text(text, encoding="utf-8", newline="\n")
    bygg.write_text(kod, encoding="utf-8", newline="\n")
    print(f"PASS: {doier} DOI utan indragning, {andrade} citeringstal ändrade, {fria} med fri fulltext, CHECKED = {idag}"
          + ("\n  OBS, andra uppdateringar hos Crossref:\n  " + "\n  ".join(obs) if obs else ""))
