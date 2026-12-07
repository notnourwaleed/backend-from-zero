"""Rebuild the "Jump to" search index inside assets/app.js.

Run it from the repo folder after adding or renaming sections:
    python tools/build-index.py
It lists every <h2 id="..."> on every page, its <h3> titles as extra search words,
and the ids of the code / SQL exercises in that section (for the progress on the home page).
"""
import glob, html, json, os, re

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
index = {}
for path in sorted(glob.glob(os.path.join(root, '*.html'))):
    name = os.path.basename(path)
    if name.startswith('zz-'):
        continue
    text = open(path, encoding='utf-8').read()
    text = re.sub(r'<script type="text/plain".*?</script>', '', text, flags=re.S)
    parts = re.split(r'(<h2 id="[^"]+"[^>]*>.*?</h2>)', text, flags=re.S)
    sections = []
    for i in range(1, len(parts), 2):
        m = re.match(r'<h2 id="([^"]+)"[^>]*>(.*?)</h2>', parts[i], re.S)
        title = html.unescape(re.sub(r'<[^>]+>', '', m.group(2))).strip()
        body = parts[i + 1] if i + 1 < len(parts) else ''
        extra = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<h3[^>]*>(.*?)</h3>', body, re.S)]
        extra += re.findall(r'<span class="ex-tag[^"]*">(.*?)</span>', body)
        ex_ids = re.findall(r'<div class="(?:runner|sqlbox)" id="([^"]+)"', body)
        sections.append([m.group(1), title, ' '.join(extra), ex_ids])
    if sections:
        index[name] = sections

app = os.path.join(root, 'assets', 'app.js')
src = open(app, encoding='utf-8').read()
new = re.sub(r'/\*SECTIONS\*/.*?/\*END\*/', lambda m: '/*SECTIONS*/' + json.dumps(index, ensure_ascii=False) + '/*END*/', src, count=1, flags=re.S)
open(app, 'w', encoding='utf-8').write(new)
print('indexed', sum(len(v) for v in index.values()), 'sections on', len(index), 'pages')
