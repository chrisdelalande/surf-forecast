/* Chargement live : Open-Meteo (marine + prévisions), heure de Paris. Un appel par spot : si l'un échoue, les autres s'affichent. */
const SHORT_MONTHS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
/* Les jours passés servent à noter une session. Ce sont des calculs de modèle, pas des mesures */
const PAST = 7;
const LIVE_URLS = spot => {
  const q = `latitude=${spot.lat}&longitude=${spot.lon}&timezone=Europe%2FParis&forecast_days=8&past_days=${PAST}`;
  return {
    marine: `https://marine-api.open-meteo.com/v1/marine?${q}&hourly=wave_height,swell_wave_height,swell_wave_period,swell_wave_direction,sea_level_height_msl,sea_surface_temperature&daily=swell_wave_height_max,swell_wave_period_max,swell_wave_direction_dominant`,
    fc: `https://api.open-meteo.com/v1/forecast?${q}&wind_speed_unit=kmh&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m,precipitation,cloud_cover&daily=wind_speed_10m_max,wind_gusts_10m_max,precipitation_sum,temperature_2m_max`,
    cmp: `https://marine-api.open-meteo.com/v1/marine?${q}&hourly=wave_height&models=${RIVALS}`
  };
};
/* Deux autres modèles de vagues, pour repérer les plages abritées : au large tous se ressemblent, près d'une côte découpée ils divergent.
   Pour chaque jour : low et high, la part de notre houle que donnent le modèle le plus bas et le plus haut. Un rapport et pas une hauteur,
   car ECMWF ne donne que les vagues totales (houle et vent). Au-delà de DOUBT fois d'écart, la prévision est incertaine : on affiche low,
   et high sert de garde-fou (voir classify). 1,5 est un raisonnement : sur 61 jours, 59 dépassent à Saint-Brévin, 1 à Pornichet. */
const RIVALS = 'ewam,ecmwf_wam', DOUBT = 1.5, AGREE = { low: 1, high: 1, doubt: false };
function spread(marine, cmp, idx) {
  const at = {}; cmp.hourly.time.forEach((t, i) => { at[t] = i; });
  const ours = marine.hourly.wave_height || [], list = [];
  RIVALS.split(',').forEach(m => {
    const v = cmp.hourly[`wave_height_${m}`] || [];
    const both = idx.map(i => [ours[i], v[at[marine.hourly.time[i]]]]).filter(x => x[0] != null && x[1] != null);
    const sum = k => both.reduce((a, x) => a + x[k], 0);
    if (both.length >= 20 && sum(0) > 0) list.push(sum(1) / sum(0));
  });
  if (!list.length) return null;
  const low = Math.min(1, ...list), high = Math.max(1, ...list);
  return high > DOUBT * low ? { low, high, doubt: true } : AGREE;
}
function parisNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
async function getJSON(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
function mergeLive(D, marine, fc, asof, cmp) {
  const mh = marine.hourly, fh = fc.hourly, md = marine.daily, fd = fc.daily;
  if (!mh || !fh || !md || !fd || !mh.time || mh.time.length < 24) throw new Error('format');
  const days = [...new Set(mh.time.map(t => t.slice(0, 10)))];
  const num = (a, i) => (a && a[i] != null ? a[i] : null);
  const today = asof.slice(0, 10), last = addDays(today, 4);   // au-delà, seulement la tendance du jour
  days.forEach(iso => {
    const idx = mh.time.map((t, i) => t.startsWith(iso) ? i : -1).filter(i => i >= 0);
    const di = md.time.indexOf(iso);
    const sp = cmp && cmp.hourly && cmp.hourly.time ? spread(marine, cmp, idx) : null, k = sp || AGREE;
    let dl = { sh: num(md.swell_wave_height_max, di), sp: num(md.swell_wave_period_max, di), wd: num(md.swell_wave_direction_dominant, di), wm: num(fd.wind_speed_10m_max, di), gm: num(fd.wind_gusts_10m_max, di), pr: num(fd.precipitation_sum, di), tx: num(fd.temperature_2m_max, di) };
    if (iso <= last && idx.length === 24) {
      const pick = (src, key, fill = 0) => idx.map(i => { const v = src[key] ? src[key][i] : null; return v == null ? fill : v; });
      const h = { sh: pick(mh, 'swell_wave_height'), sp: pick(mh, 'swell_wave_period', 10), sd: pick(mh, 'swell_wave_direction', 258), t: pick(mh, 'sea_level_height_msl'), sst: pick(mh, 'sea_surface_temperature', 13), w: pick(fh, 'wind_speed_10m'), wd: pick(fh, 'wind_direction_10m'), g: pick(fh, 'wind_gusts_10m'), tmp: pick(fh, 'temperature_2m'), pr: pick(fh, 'precipitation'), cl: pick(fh, 'cloud_cover') };
      const okSwell = idx.every(i => mh.swell_wave_height && mh.swell_wave_height[i] != null);
      const okWind = iso >= today || idx.every(i => fh.wind_speed_10m && fh.wind_speed_10m[i] != null);   // un vent manquant compterait comme nul dans une note
      if (okSwell && okWind) {
        D.hourly[iso] = h;
        const im = h.sh.indexOf(Math.max(...h.sh));
        dl = { sh: Math.max(...h.sh), sp: h.sp[im], wd: h.sd[im], wm: Math.max(...h.w), gm: Math.max(...h.g), pr: Math.round(h.pr.reduce((a, b) => a + b, 0) * 10) / 10, tx: Math.max(...h.tmp) };
      }
    }
    if (dl.sh != null) {
      const top = dl.sh * k.high;
      if (k.doubt && top >= .3) D.doubt[iso] = true;   // sous 30 cm pour tous les modèles, l'écart ne change rien
      if (!sp) D.solo[iso] = true;
      dl = { ...dl, hi: k.doubt ? top : dl.sh, sh: dl.sh * k.low };
      const h = D.hourly[iso];
      if (h) { h.hi = h.sh.map(v => k.doubt ? v * k.high : v); h.sh = h.sh.map(v => v * k.low); }
    }
    if (dl.sh != null) D.daily[iso] = Object.fromEntries(Object.entries(dl).map(([a, b]) => [a, b == null ? 0 : b]));
  });
  const sst = (mh.sea_surface_temperature || []).filter((v, i) => v != null && mh.time[i] >= today);
  D.sstWeek = sst.length ? Math.round(sst.reduce((a, b) => a + b, 0) / sst.length * 10) / 10 : 13;
  D.asof = asof; D.firstDay = days.find(d => d >= today);
}
/* Remplit spot.data. Renvoie faux s'il n'y a ni réponse ni copie de moins de 24 h, ou aucune houle prévue à cet endroit. */
async function liveLoad(spot) {
  const KEY = `surf-cache-${spot.id}`, u = LIVE_URLS(spot);
  const fill = (marine, fc, asof, cmp) => {
    const D = { hourly: {}, daily: {}, doubt: {}, solo: {}, stale: false };
    mergeLive(D, marine, fc, asof, cmp);
    if (!D.daily[asof.slice(0, 10)] && !D.daily[D.firstDay]) throw new Error('pas de houle');
    return D;
  };
  try {
    /* La comparaison peut manquer sans bloquer la prévision : on reprend alors la dernière connue, si elle couvre ces jours */
    const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)).cmp || null; } catch (_) { return null; } };
    const [marine, fc, cmp] = await Promise.all([getJSON(u.marine), getJSON(u.fc), getJSON(u.cmp).catch(kept)]);
    const asof = parisNow();
    spot.data = fill(marine, fc, asof, cmp);
    try { localStorage.setItem(KEY, JSON.stringify({ marine, fc, asof, cmp })); } catch (_) {}
    return true;
  } catch (err) {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && c.asof && Date.now() - new Date(c.asof + ':00').getTime() < 24 * 3600 * 1000) { spot.data = fill(c.marine, c.fc, c.asof, c.cmp); spot.data.stale = true; return true; }
    } catch (_) {}
    spot.data = null;   // sinon une vieille prévision resterait affichée comme à jour
    return false;
  }
}
