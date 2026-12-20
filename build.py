"""Kokoaa pelin yhdeksi tiedostoksi: python3 build.py  ->  index.html (GitHub Pages)
Lisävalinta: python3 build.py --artifact  ->  _artifact.html (yksinpeliversio Claude-esikatseluun)"""
import re, sys, pathlib, hashlib
root = pathlib.Path(__file__).parent
src = root / 'src'
html = (src / 'index.html').read_text(encoding='utf-8')
game = '\n'.join((src / f).read_text(encoding='utf-8').replace("if (typeof module !== 'undefined')", "if (false)") for f in ['sim.js', 'units.js', 'draw.js', 'music.js', 'main.js'])
# versiotunniste = pelikoodin tiiviste: moninpelissä verrataan, onko kaikilla sama versio
game = "const GAME_VER = '" + hashlib.sha1(game.encode()).hexdigest()[:6] + "';\n" + game
if '--artifact' in sys.argv:
    out = html.replace('<!--HEADLINKS-->', '').replace('/*PEERJS*/', 'window.ARTIFACT_BUILD=1;', 1).replace('/*GAME*/', game, 1)
    (root / '_artifact.html').write_text(out, encoding='utf-8')
else:
    peer = (root / 'vendor' / 'peerjs.min.js').read_text(encoding='utf-8')
    peer = re.sub(r'//# sourceMappingURL=.*', '', peer).replace('</script', '<\\/script')
    links = ('<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon-192.png">\n'
             '<link rel="apple-touch-icon" href="icons/icon-180.png">')
    out = html.replace('<!--HEADLINKS-->', links).replace('/*PEERJS*/', peer, 1).replace('/*GAME*/', game, 1)
    (root / 'index.html').write_text(out, encoding='utf-8')
print('ok')
