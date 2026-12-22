# Assemble head3.html + router.js + live_loader.js + script3.js -> app_live.html
js = open('script3.js').read()
head = open('head3.html').read()
loader = open('live_loader.js').read()
router = open('router.js').read()

# La première ligne reçoit les données ; le reste ne s'exécute qu'une fois les prévisions chargées.
first, rest = js.split('\n', 1)
assert first.startswith('const D = __DATA__')
live = first + '\n' + router + loader + '''
function __main() {
''' + rest + '''
}
liveLoad(D).then(ok => {
  if (!ok) {
    const retry = '<button class="retry" type="button">Réessayer</button>';
    document.getElementById('sum').innerHTML = '<h1 class="verdict long">Pas de données</h1><p class="why">Impossible de joindre Open\u2011Meteo pour le moment.</p>' + retry;
    document.getElementById('sea').innerHTML = 'Impossible de joindre Open\u2011Meteo pour le moment.<br>' + retry;
    document.querySelectorAll('.retry').forEach(b => { b.onclick = () => location.reload(); });
    return;
  }
  document.getElementById('main').hidden = false;
  __main();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - D.fetchedAt > 30 * 60000) location.reload(); });
});
'''

CSP = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; "
       "connect-src https://marine-api.open-meteo.com https://api.open-meteo.com; base-uri 'none'; form-action 'none'")
prefix = f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#22393d">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="img/favicon.png" sizes="48x48" type="image/png">
<link rel="icon" href="img/icon.svg" sizes="any" type="image/svg+xml">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
'''
open('app_live.html', 'w').write(prefix + head + '<script>\n' + live + '\n</script>\n</body>\n</html>\n')
