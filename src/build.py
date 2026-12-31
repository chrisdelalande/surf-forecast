# Assemble la page : head.html (HTML + CSS) et les fichiers JS, dans l'ordre -> ../index.html
from pathlib import Path

ORDER = ['spots.js', 'profil.js', 'live_loader.js', 'forecast.js', 'router.js', 'add.js', 'sessions.js', 'start.js']
src = Path(__file__).parent
js = '\n'.join((src / f).read_text(encoding='utf-8') for f in ORDER)
head = (src / 'head.html').read_text(encoding='utf-8')
# La vague d'ouverture passe avant tout le reste : elle démarre dès que l'écran s'affiche
MARK = '<!-- wave.js -->\n'
assert MARK in head
head = head.replace(MARK, '<script>\n' + (src / 'wave.js').read_text(encoding='utf-8') + '</script>\n')

# ?v=2 : à augmenter quand l'icône change, sinon les navigateurs gardent l'ancienne
CSP = "; ".join([
    "default-src 'none'",
    "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://data.geopf.fr",
    "connect-src 'self' https://marine-api.open-meteo.com https://api.open-meteo.com https://data.geopf.fr",
    "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
])
# Image affichée par iOS avant la page, une par taille d'écran (points x densité)
SCREENS = [(390, 844, 3), (393, 852, 3)]
startup = '\n'.join(
    f'<link rel="apple-touch-startup-image" href="img/ouverture-{w}x{h}.png" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: portrait)">'
    for w, h, d in SCREENS)
page = f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f4b04f">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Surf Check">
<link rel="icon" href="img/favicon.png?v=2" sizes="48x48" type="image/png">
<link rel="icon" href="img/icon.svg?v=2" sizes="any" type="image/svg+xml">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png?v=2">
{startup}
{head}<script>
{js}
</script>
</body>
</html>
'''
(src.parent / 'index.html').write_text(page, encoding='utf-8')
print('index.html généré')
