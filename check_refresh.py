"""check_refresh.py: provkör refresh.py i en tillfällig kopia med påhittade svar från Crossref och OpenAlex.
Kör: uv run python check_refresh.py   Ger: en rad PASS eller AssertionError. Inget nätanrop, repots filer rörs inte.
"""
import contextlib, io, json, runpy, shutil, sys, tempfile, urllib.error, urllib.request
from datetime import date
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).parent
CIT = 4321


def kor(indragen=None, natfel=None):
    """Kör refresh.py. indragen och natfel: vilket DOI i ordningen som är indraget eller inte går att nå.
    Ger (utskrift, felet eller None, sources.json före, efter, build.py före, efter)."""
    nr = 0

    def svar(req, timeout):
        nonlocal nr
        if "api.openalex.org" in req.full_url:  # vartannat DOI har fri fulltext, med http som hdl.handle.net
            fri = nr % 2 == 1
            data = {"open_access": {"is_oa": fri, "oa_url": f"http://exempel.se/{nr}" if fri else None}}
        else:
            nr += 1
            if nr == natfel:
                raise urllib.error.URLError("inget nät")
            data = {"message": {"is-referenced-by-count": CIT, "updated-by": [{"type": "retraction", "DOI": "10.1/x"}] if nr == indragen else []}}
        return io.BytesIO(json.dumps(data).encode())

    with tempfile.TemporaryDirectory() as mapp:
        filer = [Path(mapp) / f for f in ("sources.json", "build.py")]
        for f in ("sources.json", "build.py", "refresh.py"):
            shutil.copy(ROOT / f, mapp)
        fore = [f.read_text(encoding="utf-8") for f in filer]
        riktig, urllib.request.urlopen, ut, fel = urllib.request.urlopen, svar, io.StringIO(), None
        ut.reconfigure = lambda **_: None  # refresh.py ställer om stdout
        try:
            with contextlib.redirect_stdout(ut):
                runpy.run_path(str(Path(mapp) / "refresh.py"), run_name="__main__")
        except (SystemExit, urllib.error.URLError) as e:
            fel = e
        finally:
            urllib.request.urlopen = riktig
        efter = [f.read_text(encoding="utf-8") for f in filer]
    return ut.getvalue(), fel, fore[0], efter[0], fore[1], efter[1]


ut, fel, src, src2, bygg, bygg2 = kor()
assert fel is None and ut.startswith("PASS"), (fel, ut)
fore, efter = json.loads(src), json.loads(src2)
med = [i for i, r in enumerate(fore) if r["url"].startswith("https://doi.org/")]
assert med and all(efter[i]["cit"] == CIT for i in med), "citeringarna skrevs inte för varje DOI"
assert [efter[i].get("oa") for i in med] == [f"https://exempel.se/{n}" if n % 2 else None for n in range(1, len(med) + 1)], "oa ska skrivas, bytas till https och tas bort"
assert [r for i, r in enumerate(efter) if i not in med] == [r for i, r in enumerate(fore) if i not in med], "en källa utan DOI ändrades"
utan = lambda rader: [{k: v for k, v in r.items() if k not in ("cit", "oa")} for r in rader]
assert utan(efter) == utan(fore), "ett annat fält än cit och oa ändrades"
assert src2.count("\n") == src.count("\n"), "radindelningen i sources.json ändrades"
assert f'CHECKED = "{date.today().isoformat()}"' in bygg2, "CHECKED fick inte dagens datum"

# En indragen källa eller ett avbrott på sista DOI:t får inte lämna halvskrivna filer.
ut, fel, src, src2, bygg, bygg2 = kor(indragen=len(med))
assert isinstance(fel, SystemExit) and fel.code == 1 and "indragen källa" in ut, (fel, ut)
assert (src, bygg) == (src2, bygg2), "filer ändrades fast en källa är indragen"
ut, fel, src, src2, bygg, bygg2 = kor(natfel=len(med))
assert isinstance(fel, urllib.error.URLError) and (src, bygg) == (src2, bygg2), "filer ändrades fast nätet föll"
print(f"PASS: refresh.py med {len(med)} DOI, indragen källa och nätfel")
