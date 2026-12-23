"""study photographs: Wikimedia Commons, public domain / CC0 only, one request at a time with pauses, refs/SOURCES.txt
   python -I get_refs.py list "search words"      titles and licences only
   python -I get_refs.py get <tag> "File:Name.jpg" ["File:Other.jpg" ...]"""
import gzip, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
REFS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'refs')
UA = {'User-Agent': 'film-prop-study-fetcher/1.0 (a small script, a few files, one request at a time)'}
OK = re.compile(r'public domain|cc0|pd|no restrictions', re.I)
API = 'https://commons.wikimedia.org/w/api.php?'
def get(url, api=False):
    h = dict(UA)
    if api: h['Accept-Encoding'] = 'gzip'
    for k in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60); b = r.read(); time.sleep(8.0)
            return gzip.decompress(b) if r.headers.get('Content-Encoding') == 'gzip' else b
        except urllib.error.HTTPError as e:
            wait = e.headers.get('Retry-After'); print('  HTTP', e.code, 'Retry-After', wait, flush=True)
            if e.code != 429 or k == 3: raise
            time.sleep(int(wait) + 5 if wait and wait.isdigit() else 60)       # the server says when
def info(params):
    d = json.loads(get(API + urllib.parse.urlencode({'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1280, 'format': 'json', **params}), api=True)); out = []
    for p in sorted(d.get('query', {}).get('pages', {}).values(), key=lambda p: p.get('index', 0)):
        ii = p.get('imageinfo', [{}])[0]; lic = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')
        out.append((p['title'], lic, ii.get('width', 0), ii.get('height', 0), ii.get('thumburl') or ii.get('url'), ii.get('descriptionurl')))
    return out
if __name__ == '__main__':
    if sys.argv[1] == 'list':
        for q in sys.argv[2:]:
            print('==', q)
            for t, lic, w, h, u, page in info({'generator': 'search', 'gsrsearch': q + ' filetype:bitmap haswbstatement:P275=Q6938433|P6216=Q19652', 'gsrnamespace': 6, 'gsrlimit': 50}):
                if OK.search(lic): print('  ', lic, f'{w}x{h}', t)
    else:
        tag = sys.argv[2]; k = len([f for f in os.listdir(REFS) if f.startswith(tag + '_')])
        for t, lic, w, h, u, page in info({'titles': '|'.join(sys.argv[3:])}):
            if not OK.search(lic): print('NOT FREE', t, lic); continue
            fn = f'{tag}_{k}.jpg'; k += 1; open(os.path.join(REFS, fn), 'wb').write(get(u)); open(os.path.join(REFS, 'SOURCES.txt'), 'a', encoding='utf-8').write(f'{fn}\t{lic}\t{page}\n'); print(fn, lic, t)
