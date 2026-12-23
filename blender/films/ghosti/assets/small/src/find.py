import sys, json, urllib.parse
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import get_refs as G
for q in sys.argv[1:]:
    raw = json.loads(G.get(G.API + urllib.parse.urlencode({'action': 'query', 'generator': 'search', 'gsrsearch': q, 'gsrnamespace': 6, 'gsrlimit': 50, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiextmetadatafilter': 'LicenseShortName', 'format': 'json'}), api=True))
    P = raw.get('query', {}).get('pages', {}); print('==', q, len(P), {k: v for k, v in raw.items() if k in ('error', 'warnings')} or '')
    for p in sorted(P.values(), key=lambda p: p.get('index', 0)):
        ii = p.get('imageinfo', [{}])[0]; l = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')
        if G.OK.search(l): print('  ', l, f"{ii.get('width')}x{ii.get('height')}", p['title'].encode('ascii', 'replace').decode())
