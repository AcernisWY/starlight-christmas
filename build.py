"""Build the standalone web and full-resolution editions with Python 3."""
import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent

def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')

def asset(rel, full):
    if not full and rel.endswith('.webp'):
        return ROOT / 'assets' / 'compact' / Path(rel).name
    return ROOT / rel

def url(rel, full):
    mime = 'font/woff2' if rel.endswith('.woff2') else 'image/webp'
    return 'data:' + mime + ';base64,' + base64.b64encode(asset(rel, full).read_bytes()).decode('ascii')

def dimensions(path):
    raw = path.read_bytes()[:32]
    assert raw[:4] == b'RIFF' and raw[8:12] == b'WEBP'
    le = lambda i, n: int.from_bytes(raw[i:i+n], 'little')
    if raw[12:16] == b'VP8 ':
        return le(26, 2) & 16383, le(28, 2) & 16383
    if raw[12:16] == b'VP8X':
        return le(24, 3)+1, le(27, 3)+1
    if raw[12:16] == b'VP8L':
        return (le(21, 4)&16383)+1, ((le(21, 4)>>14)&16383)+1
    raise ValueError(path)

def script(rel):
    text = read(rel)
    if '</script' in text.lower():
        raise ValueError('Use escaped closing tags in ' + rel)
    return '<script>\n' + text + '\n</script>'

def inline_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

def build(full=False):
    license_text = read('LICENSE') + '\n' + '\n\n'.join(read(f) for f in ('NOTICE','assets/Pinyon-OFL.txt','assets/Montserrat-OFL.txt'))
    notice = '<!--\n' + license_text.replace('--', '–') + '\n-->\n'
    viewer = read('viewer/template.html').replace('<link rel="stylesheet" href="style.css">', '<style>\n'+read('viewer/style.css')+'\n</style>')
    viewer = re.sub(r'<script src="([a-z]+\.js)"></script>', lambda m:script('viewer/'+m[1]), viewer)
    viewer = re.sub(r'"(assets/[a-z]+\.(?:woff2|webp))"',lambda m:'"'+url(m[1],full)+'"',viewer)
    viewer = viewer.replace('</html>', notice + '</html>')
    assert viewer.count('__STAR_PROJECT__') == 1
    assert 'src="assets/' not in viewer and '<script src' not in viewer
    demo = []
    for i in range(1,9):
        path = 'demo/%02d.webp' % i
        w,h = dimensions(asset(path, full))
        demo.append(dict(w=w,h=h,large=url(path, full)))
    # The editor can start while the browser is still receiving the viewer.
    resources = inline_json(dict(viewer=viewer,license=license_text))
    editor = read('editor/shell.html').replace('/*__CSS__*/',read('editor/style.css')).replace('<!--__ICONS__-->',read('editor/icons.svg'))
    code = '\n'.join(script('editor/'+mod+'.js') for mod in ('media','zip','project','studio'))
    editor = editor.replace('<!--__CODE__-->', code).replace('__STAR_DEMO__',inline_json(demo))
    editor = editor.replace('__STAR_RESOURCES__',resources).replace('</html>',notice+'</html>')
    output = ROOT / ('starlight-studio.html' if full else 'index.html')
    data = editor.encode('utf-8')
    output.write_bytes(data)
    print('%s: controls by %d bytes, total %d bytes' % (output.name, data.index(b'id="resources"'), len(data)))

if __name__=='__main__':
    build()
    build(full=True)
