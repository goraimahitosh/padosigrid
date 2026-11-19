/* Network map: India → Andhra Pradesh → Pendurthi F-07 feeder, drawn from GeoJSON (no tile server needed) */
'use strict';
const ROLLOUT = [
  { city: 'Visakhapatnam', lat: 17.81, lon: 83.21, discom: 'APEPDCL', hubs: 10, status: 'live', note: 'Pilot · Pendurthi F-07 · 1,591 homes' },
  { city: 'Vijayawada', lat: 16.51, lon: 80.65, discom: 'APCPDCL', hubs: 120, status: 'planned' },
  { city: 'Tirupati', lat: 13.63, lon: 79.42, discom: 'APSPDCL', hubs: 120, status: 'planned' },
  { city: 'Patna', lat: 25.59, lon: 85.14, discom: 'SBPDCL', hubs: 150, status: 'planned' },
  { city: 'Lucknow', lat: 26.85, lon: 80.95, discom: 'MVVNL', hubs: 200, status: 'planned' },
  { city: 'Jaipur', lat: 26.91, lon: 75.79, discom: 'JVVNL', hubs: 180, status: 'planned' },
  { city: 'Ranchi', lat: 23.34, lon: 85.31, discom: 'JBVNL', hubs: 100, status: 'planned' },
  { city: 'Bhopal', lat: 23.26, lon: 77.41, discom: 'MPMKVVCL', hubs: 130, status: 'planned' }
];
const PARENT = { 0: 'ss', 1: 0, 2: 1, 9: 2, 3: 1, 8: 3, 4: 3, 5: 4, 6: 5, 7: 6 };
function stateColor(s, c) { return ({ normal: c.ok, outage: c.crit, lifeline: c.life, island: c.island, support: c.info, 'peak-shave': c.info, charging: c.charge, maintenance: c.ink3 })[s] || c.ink3; }

function buildNetworkMap(el, opts = {}) {
  if (!window.L) { el.innerHTML = '<div class="empty">Map library did not load. Check the network connection and reload.</div>'; return { update() { }, map: null }; }
  const c = C();
  const map = L.map(el, { zoomControl: true, attributionControl: false, minZoom: 4, maxZoom: 17, zoomSnap: 0.5, worldCopyJump: false, maxBounds: [[2, 60], [40, 102]] });
  APP.maps.push(map);
  const psp = APP.data.psp || {};
  const metric = opts.metric || 'short';
  const shortScale = v => v == null ? c.surface2 : v > 2 ? alpha(c.crit, .55) : v > 0.5 ? alpha(c.warn, .5) : v > 0.1 ? alpha(c.life, .35) : alpha(c.ok, .28);
  const fillFor = name => {
    const p = psp[name];
    if (metric === 'rollout') { const r = ROLLOUT.filter(x => stateOf(x) === name); return r.some(x => x.status === 'live') ? alpha(c.brand, .55) : r.length ? alpha(c.info, .35) : cssv('--map-land'); }
    if (metric === 'peak') { if (!p || !p.peakMW) return cssv('--map-land'); const t = Math.min(1, p.peakMW / 27000); return alpha(c.info, 0.12 + t * 0.6); }
    return p ? shortScale(p.shortPct) : cssv('--map-land');
  };
  const states = L.geoJSON(APP.data.india, {
    style: f => ({ color: cssv('--map-line'), weight: 0.9, fillColor: fillFor(f.properties.name), fillOpacity: 1 }),
    onEachFeature: (f, layer) => {
      const n = f.properties.name, p = psp[n];
      layer.bindTooltip(`<b>${esc(n)}</b><br>${p ? `Peak demand met FY23: <b>${p.peakMW ? fmt(p.peakMW) + ' MW' : 'n/a'}</b><br>Energy not supplied: <b>${fmt(p.shortMU, 1)} MU</b> (${p.shortPct.toFixed(2)}%)` : 'No complete record in the dataset'}`, { className: 'pg-tip', sticky: true });
      layer.on('click', () => opts.onState && opts.onState(n, p));
    }
  }).addTo(map);
  function stateOf(x) { return x.city === 'Visakhapatnam' || x.city === 'Vijayawada' || x.city === 'Tirupati' ? 'Andhra Pradesh' : x.city === 'Patna' ? 'Bihar' : x.city === 'Lucknow' ? 'Uttar Pradesh' : x.city === 'Jaipur' ? 'Rajasthan' : x.city === 'Ranchi' ? 'Jharkhand' : 'Madhya Pradesh'; }
  const districts = L.geoJSON(APP.data.ap, { style: f => ({ color: c.ink3, weight: 0.6, dashArray: '2 3', fill: f.properties.name === 'Visakhapatnam', fillColor: alpha(c.brand, .12), fillOpacity: 1 }),
    onEachFeature: (f, l) => l.bindTooltip(esc(f.properties.name) + ' district', { className: 'pg-tip', sticky: true }) });
  // rollout markers
  map.createPane('cities'); const cpane = map.getPane('cities'); cpane.style.zIndex = 450;
  map.on('zoomstart', () => { cpane.style.opacity = 0; }); map.on('zoomend', () => { cpane.style.opacity = 1; });
  const cities = L.layerGroup().addTo(map);
  ROLLOUT.forEach(x => {
    const live = x.status === 'live';
    const m = L.circleMarker([x.lat, x.lon], { pane: 'cities', radius: live ? 8 : 6, color: live ? c.brand : c.info, weight: 2, fillColor: live ? c.brand : '#fff', fillOpacity: live ? 0.9 : 1 });
    m.bindTooltip(`<b>${x.city}</b> · ${x.discom}<br>${live ? x.note : 'Phase 2 plan · ' + x.hubs + ' hubs'}`, { className: 'pg-tip', direction: 'top' });
    if (live) m.on('click', () => focusFeeder()); cities.addLayer(m);
    if (live) cities.addLayer(L.circleMarker([x.lat, x.lon], { pane: 'cities', radius: 10, color: c.brand, weight: 2, fill: false, className: 'pulse-marker', interactive: false }));
  });
  // feeder network
  const F = SIM.feeder, ssPos = [F.substation.lat, F.substation.lon];
  const feederLayer = L.layerGroup();
  const ward = L.polygon([[17.8255, 83.2035], [17.8250, 83.2215], [17.8058, 83.2222], [17.8050, 83.2040]], { color: c.ink3, weight: 1, dashArray: '4 4', fillColor: c.surface2, fillOpacity: 0.55, interactive: false });
  feederLayer.addLayer(ward);
  const areas = [], segs = [], dtMarks = [], hubMarks = [];
  F.dts.forEach((d, i) => { const a = L.circle([d.lat, d.lon], { radius: 105, weight: 1, color: c.ok, fillColor: c.ok, fillOpacity: 0.14 }); areas.push(a); feederLayer.addLayer(a); });
  F.dts.forEach((d, i) => {
    const p = PARENT[i]; const from = p === 'ss' ? ssPos : [F.dts[p].lat, F.dts[p].lon];
    const s = L.polyline([from, [d.lat, d.lon]], { color: c.brand, weight: 3.5, opacity: 0.9, className: 'flow' }); segs.push(s); feederLayer.addLayer(s);
  });
  F.dts.forEach((d, i) => {
    const m = L.circleMarker([d.lat, d.lon], { radius: 9, color: '#fff', weight: 2, fillColor: c.ok, fillOpacity: 1 });
    m.on('click', () => opts.onDt && opts.onDt(i)); dtMarks.push(m); feederLayer.addLayer(m);
    m.bindTooltip('', { className: 'pg-tip', direction: 'top', offset: [0, -8] });
    const hb = L.marker([d.lat - 0.0009, d.lon + 0.0011], { icon: L.divIcon({ className: '', html: `<div style="width:16px;height:10px;border-radius:2px;background:${c.ink};border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,.3)"></div>`, iconSize: [16, 10], iconAnchor: [8, 5] }), interactive: false });
    hubMarks.push(hb); feederLayer.addLayer(hb);
    feederLayer.addLayer(L.marker([d.lat, d.lon], { opacity: 0, interactive: false, icon: L.divIcon({ className: '', html: '', iconSize: [0, 0] }) }).bindTooltip(`${d.id}`, { permanent: true, direction: 'right', offset: [10, 0], className: 'pg-label' }));
  });
  const ss = L.marker(ssPos, { icon: L.divIcon({ className: '', html: `<div style="width:20px;height:20px;border-radius:4px;background:${c.brand};border:2px solid #fff;display:grid;place-items:center;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35)">${icon('bolt', 12)}</div>`, iconSize: [20, 20], iconAnchor: [10, 10] }) });
  ss.bindTooltip(`<b>${esc(F.substation.name)}</b><br>11 kV feeder ${esc(F.id)}`, { className: 'pg-tip', direction: 'top' });
  feederLayer.addLayer(ss);
  // legend
  const legend = L.control({ position: 'bottomleft' });
  legend.onAdd = () => { const d = L.DomUtil.create('div', 'map-legend'); d.id = 'map-legend-' + Math.random().toString(36).slice(2, 6); return d; };
  legend.addTo(map);
  function drawLegend() {
    const z = map.getZoom(), d = legend.getContainer(); if (!d) return;
    if (z >= 12.5) d.innerHTML = '<b>Transformer state</b><br>' + [['normal', 'Normal'], ['lifeline', 'Lifeline Band'], ['island', 'Island on hub'], ['support', 'Hub support / peak shave'], ['charging', 'Hub charging'], ['outage', 'Dark']].map(([k, l]) => `<i style="background:${stateColor(k, c)}"></i>${l}`).join('<br>') + '<br><i class="sq" style="background:' + c.ink + '"></i>Padosi Hub';
    else if (metric === 'rollout') d.innerHTML = `<b>Rollout</b><br><i style="background:${c.brand}"></i>Live pilot<br><i style="background:#fff;border:2px solid ${c.info}"></i>Phase 2 city`;
    else if (metric === 'peak') d.innerHTML = `<b>Peak demand met, FY2022-23</b><br><i class="sq" style="background:${alpha(c.info, .2)}"></i>low <i class="sq" style="background:${alpha(c.info, .7)};margin-left:8px"></i>high (27 GW)<br><i style="background:${c.brand}"></i>Pilot <i style="background:#fff;border:2px solid ${c.info};margin-left:8px"></i>Planned`;
    else d.innerHTML = `<b>Energy not supplied, FY2022-23</b><br><i class="sq" style="background:${alpha(c.crit, .55)}"></i>&gt; 2%<br><i class="sq" style="background:${alpha(c.warn, .5)}"></i>0.5–2%<br><i class="sq" style="background:${alpha(c.life, .35)}"></i>0.1–0.5%<br><i class="sq" style="background:${alpha(c.ok, .28)}"></i>&lt; 0.1%<br><i style="background:${c.brand}"></i>Pilot <i style="background:#fff;border:2px solid ${c.info};margin-left:8px"></i>Planned`;
  }
  function onZoom() {
    const z = map.getZoom();
    if (z >= 6 && !map.hasLayer(districts)) districts.addTo(map); if (z < 6 && map.hasLayer(districts)) map.removeLayer(districts);
    states.setStyle({ fillOpacity: z >= 12.5 ? 0.18 : 1 }); districts.setStyle({ fillOpacity: z >= 12.5 ? 0 : 1 });
    if (z >= 12.5 && !map.hasLayer(feederLayer)) { feederLayer.addTo(map); update(); }
    if (z < 12.5 && map.hasLayer(feederLayer)) map.removeLayer(feederLayer);
    if (z >= 12.5 && map.hasLayer(cities)) map.removeLayer(cities); if (z < 12.5 && !map.hasLayer(cities)) cities.addTo(map);
    drawLegend(); opts.onLevel && opts.onLevel(z < 6 ? 'india' : z < 12.5 ? 'state' : 'feeder');
  }
  map.on('zoomend', onZoom);
  function update() {
    const E = SIM.eng.st; if (!map.hasLayer(feederLayer)) return;
    const fo = E.feeder && E.feeder.feederOut;
    F.dts.forEach((d, i) => {
      const s = E.dts[i]; const col = stateColor(s.state, c);
      dtMarks[i].setStyle({ fillColor: col, radius: opts.sel === i ? 12 : 9, color: opts.sel === i ? c.ink : '#fff' });
      areas[i].setStyle({ color: col, fillColor: col, fillOpacity: s.state === 'outage' ? 0.28 : 0.16 });
      dtMarks[i].setTooltipContent(`<b>${d.id} ${esc(d.name)}</b><br>${stateLabel(s.state)} · ${fmt(s.D, 1)} kW<br>Hub ${fmt(s.soc / d.hubKWh * 100)}% · ${d.hh} homes`);
      const el = segs[i].getElement && segs[i].getElement();
      if (el) {
        const dead = fo || s.state === 'outage' || s.state === 'maintenance' || s.state === 'island';
        el.classList.toggle('stop', dead); el.classList.toggle('rev', !dead && s.batt > 0.5 && s.grid < 0.5);
        el.setAttribute('stroke', dead ? c.crit : c.brand); el.setAttribute('stroke-opacity', dead ? 0.45 : 0.9);
      }
    });
  }
  function focusFeeder() { map.flyToBounds([[17.805, 83.200], [17.8255, 83.222]], { duration: 1.2 }); }
  function focusIndia() { map.flyToBounds([[7, 68], [36, 97.5]], { duration: 0.9 }); }
  function focusAP() { map.flyToBounds([[12.6, 76.7], [19.3, 84.8]], { duration: 1 }); }
  map.fitBounds(opts.start === 'feeder' ? [[17.805, 83.200], [17.8255, 83.222]] : [[7, 68], [36, 97.5]]);
  setTimeout(() => { map.invalidateSize(); onZoom(); }, 60);
  const ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(el); APP.cleanups.push(() => ro.disconnect());
  return { map, update, focusFeeder, focusIndia, focusAP, setSel(i) { opts.sel = i; update(); } };
}
