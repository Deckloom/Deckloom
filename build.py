"""Build the standalone Deckloom viewer."""
import argparse
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--standalone', type=Path, metavar='OUTPUT', help='Build a clean Deckloom HTML file without demo content')
args = parser.parse_args()

root = Path(__file__).resolve().parent
src = root / 'src'
html = (src / 'layout.html').read_text(encoding='utf-8')
for slot, content in {
    'GPL_TEXT': (root / 'LICENSE').read_text(encoding='utf-8'),
    'MARKED_LICENSE': (src / 'vendor' / 'marked-LICENSE.md').read_text(encoding='utf-8'),
    'BRAND_ICON': (src / 'brand' / 'woven-d.svg').read_text(encoding='utf-8').strip(),
    'THEME_CSS': (src / 'style.css').read_text(encoding='utf-8'),
    'PARSER': (src / 'vendor' / 'marked.js').read_text(encoding='utf-8'),
    'DEMO': '[]; const demoAssets = {}',
    'VIEWER': (src / 'viewer.js').read_text(encoding='utf-8'),
    'PLAYLISTS': (src / 'playlists.js').read_text(encoding='utf-8'),
    'LIBRARY': (src / 'library.js').read_text(encoding='utf-8'),
    'TALK_TOOLS': (src / 'talk-tools.js').read_text(encoding='utf-8'),
}.items():
    html = html.replace('/*' + slot + '*/', content)
(args.standalone or root / 'Deckloom.html').write_text(html, encoding='utf-8')
