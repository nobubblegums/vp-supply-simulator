from pathlib import Path
root=Path(__file__).resolve().parent
src=root/'src'
html=(src/'template.html').read_text()
html=html.replace('/* CSS */',(src/'style.css').read_text()).replace('/* JS */','\n'.join((src/f).read_text() for f in ('rules.js','supply.js','players.js','scenarios.js','compare.js','app.js')))
(root/'index.html').write_text(html,encoding='utf-8')
