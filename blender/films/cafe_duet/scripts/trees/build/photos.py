"""fetches the CC0 bark scans (Poly Haven) into photos/<name>_<map>.jpg at 2K"""
import json, os, sys, urllib.request as U
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "photos"); os.makedirs(D, exist_ok=True); H = {"User-Agent": "asset-fetch/1.0"}
def get(u): return U.urlopen(U.Request(u, headers=H), timeout=90).read()
if sys.argv[1] == "list":
    a = json.loads(get("https://api.polyhaven.com/assets?t=textures")); print(len(a)); [print(k, v.get("categories"), v.get("dimensions")) for k, v in a.items() if any(q in k or q in " ".join(v.get("tags", []) + v.get("categories", [])) for q in sys.argv[2:])]
else:
    R = sys.argv[1]
    for n in sys.argv[2:]:
        f = json.loads(get("https://api.polyhaven.com/files/" + n)); i = json.loads(get("https://api.polyhaven.com/info/" + n)); o = []
        for k, w in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("Displacement", "disp"), ("AO", "ao")):
            p = os.path.join(D, f"{n}_{w}.jpg")
            if k in f and not os.path.exists(p): d = get(f[k][R]["jpg"]["url"]); open(p, "wb").write(d)
            o.append(w if k in f else "-" + w)
        json.dump(i.get("dimensions") or [2000, 2000], open(os.path.join(D, n + ".json"), "w")); print(n, i.get("dimensions"), o, flush=True)
