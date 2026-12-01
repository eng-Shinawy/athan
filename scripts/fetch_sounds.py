"""ينزل أصوات الأذان من ويكيميديا كومنز بعد التأكد إنها CC0 أو ملكية عامة."""
import json, os, time, urllib.parse, urllib.request

FILES = {'adhan_full': 'File:Beautiful adhan.ogg', 'adhan_short': 'File:Adhan.ogg'}
OUT = 'modules/adhan-alarm/android/src/main/res/raw'
AGENT = {'User-Agent': 'athan-app-build/1.0 (https://github.com/eng-Shinawy/athan)'}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60).read()

os.makedirs(OUT, exist_ok=True)
for name, title in FILES.items():
    query = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': title,
                                    'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size'})
    page = next(iter(json.loads(get('https://commons.wikimedia.org/w/api.php?' + query))['query']['pages'].values()))
    info = page['imageinfo'][0]
    meta = info['extmetadata']
    licence = meta.get('LicenseShortName', {}).get('value', '')
    print('SOUND', name, '|', title, '|', licence, '|', info.get('duration'), '|', meta.get('Artist', {}).get('value'))
    if not (licence.startswith('CC0') or licence.lower().startswith('public domain')):
        raise SystemExit(f'{title}: unexpected licence {licence!r}')
    with open(f'{OUT}/{name}.ogg', 'wb') as f:
        f.write(get(info['url']))
    time.sleep(2)
