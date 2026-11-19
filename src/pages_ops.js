/* DISCOM control centre — operations pages: overview, network map, live feeder, forecast & DR */
'use strict';

function feederProfileChart(canvas) {
  const c = C(), S = SIM.series;
  return mkChart(canvas, {
    type: 'line',
    data: { labels: XT, datasets: [
      { label: 'Demand (kW)', data: S.D.slice(), borderColor: c.ink2, borderWidth: 1.6, pointRadius: 0, tension: .25 },
      { label: 'Grid supply cap (kW)', data: S.cap.slice(), borderColor: c.crit, borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, stepped: true },
      { label: 'Grid draw (kW)', data: S.grid.slice(), borderColor: c.brand, backgroundColor: alpha(c.brand, .12), fill: true, borderWidth: 2, pointRadius: 0, tension: .25 },
      { label: 'Hub output (kW, − = charging)', data: S.hub.slice(), borderColor: c.life, borderWidth: 1.8, pointRadius: 0, tension: .25 }
    ] },
    options: { interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: { x: axisTime(), y: { title: { display: true, text: 'kW' } } } }
  });
}
function refreshFeederChart(ch) {
  if (!ch) return; const S = SIM.series; const ds = ch.data.datasets;
  ds[0].data = S.D.slice(); ds[1].data = S.cap.slice(); ds[2].data = S.grid.slice(); ds[3].data = S.hub.slice(); ch.update('none');
}
function darkHomesChart(canvas) {
  const c = C(), S = SIM.series;
  return mkChart(canvas, {
    type: 'line',
    data: { labels: XT, datasets: [
      { label: 'Without PadosiGrid (rotational shedding)', data: S.darkBase.slice(), borderColor: c.crit, backgroundColor: alpha(c.crit, .14), fill: true, stepped: true, pointRadius: 0, borderWidth: 1.6 },
      { label: 'With PadosiGrid — dark', data: S.darkPG.slice(), borderColor: c.ink, backgroundColor: alpha(c.ink, .2), fill: true, stepped: true, pointRadius: 0, borderWidth: 1.6 },
      { label: 'With PadosiGrid — on Lifeline', data: S.life.slice(), borderColor: c.life, borderDash: [4, 3], pointRadius: 0, borderWidth: 1.6, stepped: true }
    ] },
    options: { interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: { x: axisTime(), y: { min: 0, title: { display: true, text: 'homes' } } } }
  });
}
function refreshDark(ch) { if (!ch) return; const S = SIM.series; ch.data.datasets[0].data = S.darkBase.slice(); ch.data.datasets[1].data = S.darkPG.slice(); ch.data.datasets[2].data = S.life.slice(); ch.update('none'); }

function statusBanner() {
  const k = liveKpis(), E = SIM.eng.st, ctl = SIM.ctl();
  if (!ctl.service) return `<div class="banner crit">${icon('zap_off')}<span><b>PadosiGrid service is switched off.</b> The feeder is running on status-quo rotational load-shedding.</span><a class="btn sm" href="#controls" style="margin-left:auto">Open control panel</a></div>`;
  if (k.feederOut) return `<div class="banner crit">${icon('alert')}<span><b>Feeder supply lost.</b> Hubs permitted to island are carrying ${fmt(k.life)} homes on a 150 W survival band; ${fmt(k.dark)} homes dark.</span></div>`;
  if (k.delta > 0) return `<div class="banner warn">${icon('alert')}<span><b>Supply shortfall ${pct(k.delta)} on F-07</b> (exchange price ₹${k.price.toFixed(2)}/kWh). Hubs discharging ${fmt(Math.max(0, k.hub), 1)} kW; ${fmt(k.life)} homes on Lifeline, ${fmt(k.dark)} dark. Without PadosiGrid: <b>${fmt(k.darkB)} homes dark</b>.</span></div>`;
  if (SIM.drEvent && SIM.drEvent.status === 'recommended') return `<div class="banner info">${icon('forecast')}<span><b>Gap forecast ${hhmm(SIM.drEvent.from * 60)}–${hhmm(SIM.drEvent.to * 60)}.</b> A demand-response event is waiting for approval.</span><a class="btn sm primary" href="#forecast" style="margin-left:auto">Review</a></div>`;
  return `<div class="banner ok">${icon('check')}<span><b>Normal operation.</b> ${E.feeder && E.feeder.solar > 0.2 ? 'Hubs are charging on midday solar.' : 'All transformers inside limits.'}${SIM.drEvent ? ` Gap expected ${hhmm(SIM.drEvent.from * 60)}–${hhmm(SIM.drEvent.to * 60)} (DR ${SIM.drEvent.status}).` : ''}</span></div>`;
}
function kpiRow() {
  const k = liveKpis();
  return `<div class="grid g-kpi">
    <div class="kpi ok"><span class="l">Homes on full power</span><span class="v">${fmt(k.full)}<small> / ${fmt(k.homes)}</small></span><span class="s">${pct(k.full / k.homes)} of pilot homes</span></div>
    <div class="kpi life"><span class="l">Homes on Lifeline Band</span><span class="v">${fmt(k.life)}</span><span class="s">lights, fans, phones, fridges on</span></div>
    <div class="kpi ${k.dark > 0.5 ? 'crit' : ''}"><span class="l">Homes dark now</span><span class="v">${fmt(k.dark)}</span><span class="s">without PadosiGrid: <b>${fmt(k.darkB)}</b></span></div>
    <div class="kpi"><span class="l">Feeder load / supply cap</span><span class="v">${fmt(k.load)}<small> / ${k.feederOut ? '0' : fmt(k.cap)} kW</small></span><span class="s">grid draw ${fmt(k.grid)} kW</span></div>
    <div class="kpi"><span class="l">Hub fleet charge</span><span class="v">${pct(k.soc)}</span><span class="s">${k.hub > 0.5 ? 'discharging ' + fmt(k.hub, 1) + ' kW' : k.hub < -0.5 ? 'charging ' + fmt(-k.hub, 1) + ' kW' : 'idle'} · 1,000 kWh fleet</span></div>
    <div class="kpi ${k.price >= 8 ? 'warn' : ''}"><span class="l">Exchange price (IEX RTM)</span><span class="v">₹${k.price.toFixed(2)}<small>/kWh</small></span><span class="s">historical replay, this hour</span></div>
  </div>`;
}
function dtMiniTable() {
  const E = SIM.eng.st, F = SIM.feeder.dts;
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>DT</th><th>State</th><th class="num">Load kW</th><th>Hub charge</th></tr></thead><tbody>
    ${F.map((d, i) => { const s = E.dts[i]; return `<tr class="click" data-dt="${i}"><td><b>${d.id}</b> <span class="muted">${esc(d.name)}</span></td><td>${statePill(s.state)}</td><td class="num">${fmt(s.D, 1)}</td><td><div class="bar" title="${pct(s.soc / d.hubKWh)}"><i style="width:${(s.soc / d.hubKWh * 100).toFixed(0)}%;background:${s.soc / d.hubKWh < .2 ? 'var(--crit)' : 'var(--brand)'}"></i></div></td></tr>`; }).join('')}
  </tbody></table></div>`;
}

PAGES.overview = {
  role: 'discom', title: 'Operations overview', sub: 'Pendurthi 11 kV feeder F-07 · APEPDCL pilot · live replay',
  render(el) {
    el.innerHTML = `<div id="ov-banner"></div><div id="ov-kpi"></div>
      <div class="grid g-main">
        <section class="card"><div class="card-h"><h3>Network: India → Andhra Pradesh → pilot feeder</h3><div class="r"><button class="btn sm" id="ov-in">${icon('map', 14)} India</button><button class="btn sm primary" id="ov-fd">${icon('bolt', 14)} Pilot feeder</button></div></div>
          <div class="map" id="ov-map" style="height:430px"></div>
          <div class="src">State shading: energy not supplied, Grid-India daily power-supply-position reports FY2022-23 (open dataset). Boundaries: India district map, dissolved to states. Feeder layout is a sample.</div></section>
        <section class="card"><div class="card-h"><h3>Transformers</h3><span class="sub">tap a row for detail</span></div><div id="ov-dts"></div>
          <div class="card-h"><h3>Active alarms</h3><a class="r" href="#events" style="font-size:12px">All alarms</a></div><div class="list" id="ov-al" style="max-height:170px"></div></section>
      </div>
      <div class="grid g-2">
        <section class="card"><div class="card-h"><h3>Feeder power today</h3><span class="sub">15-minute steps</span></div><div class="chart-box h-260"><canvas id="ov-c1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Homes without power: with vs without PadosiGrid</h3></div><div class="chart-box h-260"><canvas id="ov-c2"></canvas></div></section>
      </div>`;
    const m = buildNetworkMap($('#ov-map'), { start: 'india', onDt: i => { APP.selDt = i; go('feeder'); } });
    this.m = m;
    $('#ov-in').onclick = () => m.focusIndia && m.focusIndia(); $('#ov-fd').onclick = () => m.focusFeeder && m.focusFeeder();
    setTimeout(() => m.focusFeeder && m.focusFeeder(), 900);
    this.c1 = feederProfileChart($('#ov-c1')); this.c2 = darkHomesChart($('#ov-c2'));
    this.tick();
  },
  tick() {
    $('#ov-banner').innerHTML = statusBanner(); $('#ov-kpi').innerHTML = kpiRow();
    $('#ov-dts').innerHTML = dtMiniTable();
    $$('#ov-dts tr[data-dt]').forEach(r => r.onclick = () => { APP.selDt = +r.dataset.dt; go('feeder'); });
    const al = SIM.eng.st.alarms;
    $('#ov-al').innerHTML = al.length ? al.slice(0, 6).map(a => `<div class="item"><span class="pill sev-${a.sev}">${a.code}</span><span>${esc(a.msg)}</span><span class="t">${hhmm(SIM.eng.st.t)}</span></div>`).join('') : '<div class="empty">No active alarms</div>';
    this.m && this.m.update(); refreshFeederChart(this.c1); refreshDark(this.c2);
  }
};

PAGES.network = {
  role: 'discom', title: 'Network map', sub: 'Live network from national view down to each transformer',
  render(el) {
    APP.mapMetric = APP.mapMetric || 'short';
    el.innerHTML = `<div class="grid g-main">
      <section class="card"><div class="card-h"><div class="crumbs" id="nm-crumbs"></div>
        <div class="r"><label class="muted" for="nm-metric" style="font-size:12px">State layer</label><select class="sel" id="nm-metric"><option value="short">Energy not supplied</option><option value="peak">Peak demand met</option><option value="rollout">PadosiGrid rollout</option></select></div></div>
        <div class="map" id="nm-map" style="height:calc(100vh - 230px);min-height:460px"></div></section>
      <section class="card" id="nm-side"></section></div>`;
    $('#nm-metric').value = APP.mapMetric;
    $('#nm-metric').onchange = e => { APP.mapMetric = e.target.value; route(); };
    const self = this; this.sel = APP.selDt != null ? APP.selDt : null; this.level = 'india'; this.stateSel = null;
    this.m = buildNetworkMap($('#nm-map'), { metric: APP.mapMetric, start: 'india', sel: this.sel,
      onDt: i => { self.sel = i; self.m.setSel(i); self.side(); },
      onState: (n, p) => { self.stateSel = { n, p }; self.side(); },
      onLevel: lv => { self.level = lv; self.crumbs(); self.side(); } });
    this.crumbs(); this.side();
  },
  crumbs() {
    const lv = this.level; const el = $('#nm-crumbs'); if (!el) return;
    el.innerHTML = `<button data-l="india">India</button>${lv !== 'india' ? '<span>›</span><button data-l="ap">Andhra Pradesh</button>' : ''}${lv === 'feeder' ? '<span>›</span><b>Pendurthi F-07</b>' : ''}${lv !== 'feeder' ? '<span>›</span><button data-l="feeder">Go to pilot feeder</button>' : ''}`;
    $$('button', el).forEach(b => b.onclick = () => { const l = b.dataset.l; l === 'india' ? this.m.focusIndia() : l === 'ap' ? this.m.focusAP() : this.m.focusFeeder(); });
  },
  side() {
    const el = $('#nm-side'); if (!el) return;
    if (this.level === 'feeder' && this.sel != null) { el.innerHTML = dtDetailHtml(this.sel, true); bindDtControls(el, this.sel, () => this.side()); return; }
    if (this.level === 'feeder') {
      el.innerHTML = `<div class="card-h"><h3>Pendurthi F-07</h3><span class="sub">tap a transformer on the map</span></div>${dtMiniTable()}`;
      $$('tr[data-dt]', el).forEach(r => r.onclick = () => { this.sel = +r.dataset.dt; this.m.setSel(this.sel); this.side(); }); return;
    }
    const P = APP.data.psp; const top = Object.entries(P).filter(([, v]) => v.shortMU > 0).sort((a, b) => b[1].shortMU - a[1].shortMU).slice(0, 8);
    const s = this.stateSel;
    el.innerHTML = `${s ? `<div class="card-h"><h3>${esc(s.n)}</h3></div>${s.p ? `<dl class="kv"><dt>Peak demand met</dt><dd>${s.p.peakMW ? fmt(s.p.peakMW) + ' MW' : 'n/a'}</dd><dt>Energy met</dt><dd>${fmt(s.p.energyMU)} MU</dd><dt>Energy not supplied</dt><dd>${fmt(s.p.shortMU, 1)} MU</dd><dt>Share not supplied</dt><dd>${s.p.shortPct.toFixed(2)}%</dd><dt>Worst shortage</dt><dd>${fmt(s.p.maxShortMW)} MW</dd><dt>Days on record</dt><dd>${s.p.days}</dd></dl>` : '<p class="muted">No complete record for this state in the dataset.</p>'}
      <div class="note">${ROLLOUT.filter(r => r.status === 'planned').some(r => (s.n === 'Andhra Pradesh' && ['Vijayawada', 'Tirupati'].includes(r.city)) || (s.n === 'Bihar' && r.city === 'Patna') || (s.n === 'Uttar Pradesh' && r.city === 'Lucknow') || (s.n === 'Rajasthan' && r.city === 'Jaipur') || (s.n === 'Jharkhand' && r.city === 'Ranchi') || (s.n === 'Madhya Pradesh' && r.city === 'Bhopal')) ? 'Phase 2 city planned in this state.' : ''}</div><hr style="border:0;border-top:1px solid var(--line);width:100%">` : ''}
      <div class="card-h"><h3>Where shortfalls hit hardest</h3><span class="sub">FY2022-23</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>State</th><th class="num">Not supplied (MU)</th><th class="num">%</th></tr></thead><tbody>${top.map(([n, v]) => `<tr><td>${esc(n)}</td><td class="num">${fmt(v.shortMU, 1)}</td><td class="num">${v.shortPct.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card-h"><h3>Rollout plan</h3><span class="sub">Phase 2, years 2–3</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>City</th><th>DISCOM</th><th class="num">Hubs</th><th>Status</th></tr></thead><tbody>${ROLLOUT.map(r => `<tr><td>${r.city}</td><td>${r.discom}</td><td class="num">${r.hubs}</td><td>${r.status === 'live' ? '<span class="pill st-normal">Live</span>' : '<span class="pill plain">Planned</span>'}</td></tr>`).join('')}</tbody></table></div>
      <div class="src">Grid-India daily power-supply-position reports, FY2022-23, as parsed in an open GitHub dataset; states with incomplete records are left blank.</div>`;
  },
  tick() { this.m && this.m.update(); if (this.level === 'feeder') { const a = document.activeElement; if (!a || !$('#nm-side').contains(a) || a.tagName === 'BUTTON') this.side(); } }
};

// ----- transformer detail (shared by network map and live feeder) -----
function dtDetailHtml(i, compact) {
  const d = SIM.feeder.dts[i], s = SIM.eng.st.dts[i], ctl = SIM.eng.st.dtCtl[i], b = SIM.base.st.dts[i];
  const homesDark = s.outFrac * d.hh, homesLife = s.lifeFrac * d.hh;
  const ph = d.phase.map(p => p * s.D / 3 / 0.23 / (d.phase.reduce((a, x) => a + x, 0) / 3));
  return `<div class="card-h"><h3>${d.id} · ${esc(d.name)}</h3>${statePill(s.state)}<span class="r muted" style="font-size:12px">${d.kva} kVA · hub ${d.hubKWh} kWh / ${d.hubKW} kW</span></div>
    <div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
      <div class="kpi"><span class="l">Demand</span><span class="v" style="font-size:19px">${fmt(s.D, 1)}<small> kW</small></span></div>
      <div class="kpi"><span class="l">Grid draw</span><span class="v" style="font-size:19px">${fmt(s.grid, 1)}<small> kW</small></span></div>
      <div class="kpi"><span class="l">Hub</span><span class="v" style="font-size:19px">${s.batt > 0.05 ? '+' : ''}${fmt(s.batt, 1)}<small> kW</small></span></div>
    </div>
    <dl class="kv">
      <dt>Hub state of charge</dt><dd>${fmt(s.soc, 1)} kWh (${pct(s.soc / d.hubKWh)})</dd>
      <dt>Battery health / temperature</dt><dd>${pct(s.soh, 1)} · ${s.temp.toFixed(1)} °C</dd>
      <dt>Transformer loading</dt><dd>${pct(s.loading)}</dd>
      <dt>LT voltage (est.)</dt><dd>${s.volt > 0 ? (s.volt * 230).toFixed(0) + ' V' : 'off'}</dd>
      <dt>Phase currents R/Y/B (est.)</dt><dd>${ph.map(x => fmt(x)).join(' / ')} A</dd>
      <dt>Homes full / Lifeline / dark</dt><dd>${fmt(d.hh - homesDark - homesLife)} / ${fmt(homesLife)} / ${fmt(homesDark)}</dd>
      <dt>Without PadosiGrid now</dt><dd>${b.outFrac > 0 ? fmt(b.outFrac * d.hh) + ' homes dark' : 'powered'}</dd>
      <dt>Shops · e-rickshaws · critical load</dt><dd>${d.shops} · ${d.er} · ${d.crit.toFixed(1)} kW</dd>
      <dt>Lifeline cap in force</dt><dd>${s.cap ? s.cap + ' W' : '—'}</dd>
    </dl>
    <div class="card-h"><h3>Controls for this transformer</h3></div>
    <div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
      <div class="field"><label for="dc-mode-${i}">Hub mode</label><select class="sel" id="dc-mode-${i}"><option value="auto">Automatic (optimiser)</option><option value="hold">Hold charge for events</option><option value="charge">Charge only</option><option value="discharge">Discharge only</option><option value="offline">Offline (maintenance)</option></select></div>
      <div class="field"><label for="dc-cap-${i}">Lifeline cap</label><select class="sel" id="dc-cap-${i}"><option value="">Feeder default (${SIM.ctl().lifelineW} W)</option><option value="150">150 W</option><option value="300">300 W</option><option value="500">500 W</option></select></div>
    </div>
    <div class="row"><label class="row" style="gap:8px;font-size:13px"><span class="tog"><input type="checkbox" id="dc-isl-${i}" ${ctl.islandPermit ? 'checked' : ''}><span></span></span>Island permit during grid loss</label>
      <button class="btn sm ${ctl.isolated ? 'primary' : ''}" id="dc-iso-${i}" style="margin-left:auto">${icon('power', 14)} ${ctl.isolated ? 'Restore supply' : 'Isolate for maintenance'}</button></div>`;
}
function bindDtControls(el, i, after) {
  const ctl = SIM.eng.st.dtCtl[i], d = SIM.feeder.dts[i];
  const mode = $(`#dc-mode-${i}`, el), cap = $(`#dc-cap-${i}`, el), isl = $(`#dc-isl-${i}`, el), iso = $(`#dc-iso-${i}`, el);
  if (!mode) return;
  mode.value = ctl.hubMode; cap.value = ctl.capOverride ? String(ctl.capOverride) : '';
  mode.onchange = () => { ctl.hubMode = mode.value; SIM.addAudit(APP.user.name, `${d.id} hub mode set to ${mode.options[mode.selectedIndex].text}`, mode.value === 'offline' ? 'warn' : 'info'); toast(`${d.id} hub: ${mode.options[mode.selectedIndex].text}`); after && after(); };
  cap.onchange = () => { ctl.capOverride = cap.value ? +cap.value : null; SIM.addAudit(APP.user.name, `${d.id} Lifeline cap ${cap.value ? 'set to ' + cap.value + ' W' : 'reset to feeder default'}`); toast(`${d.id} Lifeline cap updated`); after && after(); };
  isl.onchange = () => { ctl.islandPermit = isl.checked; SIM.addAudit(APP.user.name, `${d.id} island permit ${isl.checked ? 'granted' : 'withdrawn'}`, isl.checked ? 'info' : 'warn'); toast(`${d.id} island permit ${isl.checked ? 'granted' : 'withdrawn'}`); };
  iso.onclick = async () => {
    if (!ctl.isolated) {
      const r = await confirmBox({ title: `Isolate ${d.id} ${d.name}?`, body: `All ${d.hh} homes and ${d.shops} shops on this transformer lose supply until you restore it. Use this for line work or safety.`, okText: 'Isolate', danger: true, requireReason: true });
      if (!r) return; ctl.isolated = true; SIM.addAudit(APP.user.name, `${d.id} isolated — ${r.reason}`, 'crit'); toast(`${d.id} isolated`);
    } else { ctl.isolated = false; SIM.addAudit(APP.user.name, `${d.id} supply restored`, 'ok'); toast(`${d.id} restored`); }
    after && after();
  };
}

// ----- live feeder: single-line diagram + table + strips -----
PAGES.feeder = {
  role: 'discom', title: 'Live feeder', sub: 'Single-line view, transformer table and today’s supply timeline',
  render(el) {
    this.sel = APP.selDt != null ? APP.selDt : 3;
    el.innerHTML = `<div id="lf-banner"></div>
      <section class="card"><div class="card-h"><h3>Single-line view · ${esc(SIM.feeder.name)}</h3><div class="r legend-row">${['normal', 'lifeline', 'island', 'support', 'charging', 'outage'].map(k => `<span><i style="background:${stateColor(k, C())}"></i>${stateLabel(k)}</span>`).join('')}</div></div><div class="sld" id="lf-sld"></div></section>
      <div class="grid g-main">
        <section class="card"><div class="card-h"><h3>Transformers</h3><span class="sub">live, 15-minute resolution</span></div><div id="lf-tbl"></div></section>
        <section class="card" id="lf-det"></section>
      </div>
      <div class="grid g-2">
        <section class="card"><div class="card-h"><h3 id="lf-ct">Selected transformer today</h3></div><div class="chart-box h-260"><canvas id="lf-c1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Supply timeline today</h3><span class="sub">top: with PadosiGrid · bottom: without (rotational shedding)</span></div><div id="lf-strip" style="overflow-x:auto"></div>
          <div class="legend-row"><span><i style="background:var(--ok)"></i>Powered</span><span><i style="background:var(--life)"></i>Lifeline</span><span><i style="background:var(--island)"></i>Island</span><span><i style="background:var(--crit)"></i>Dark</span><span><i style="background:var(--surface-2)"></i>Not yet</span></div></section>
      </div>`;
    this.buildSld(); this.chart(); this.tick();
  },
  buildSld() {
    const F = SIM.feeder.dts, W = 1100, Hh = 300, x0 = 120, step = (W - x0 - 40) / F.length;
    let s = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Single-line diagram of feeder F-07">
      <rect x="10" y="40" width="88" height="70" rx="8" fill="var(--surface-2)" stroke="var(--line-2)"/>
      <text x="54" y="66" text-anchor="middle" class="lbl-b">33/11 kV</text><text x="54" y="82" text-anchor="middle" class="lbl">Pendurthi SS</text><text x="54" y="98" text-anchor="middle" class="mono" id="sld-ss">— kW</text>
      <line x1="98" y1="75" x2="${W - 30}" y2="75" stroke="var(--brand)" stroke-width="4" id="sld-bus" class="flow"/>
      <text x="${W - 30}" y="66" text-anchor="end" class="lbl">11 kV feeder F-07</text>`;
    F.forEach((d, i) => {
      const x = x0 + step * i + step / 2;
      s += `<g class="dt" data-dt="${i}" tabindex="0" role="button" aria-label="${d.id} ${esc(d.name)}">
        <line x1="${x}" y1="75" x2="${x}" y2="118" stroke="var(--brand)" stroke-width="2.5" id="sld-l${i}" class="flow"/>
        <circle cx="${x - 7}" cy="128" r="10" fill="var(--surface)" stroke="var(--ink-2)" stroke-width="1.6"/><circle cx="${x + 7}" cy="128" r="10" fill="none" stroke="var(--ink-2)" stroke-width="1.6"/>
        <line x1="${x}" y1="138" x2="${x}" y2="160" stroke="var(--ink-3)" stroke-width="2"/>
        <rect class="box" x="${x - step / 2 + 6}" y="160" width="${step - 12}" height="118" rx="8" fill="var(--surface)" stroke="var(--line-2)" id="sld-b${i}"/>
        <text x="${x}" y="178" text-anchor="middle" class="lbl-b">${d.id}</text>
        <text x="${x}" y="192" text-anchor="middle" class="lbl" id="sld-st${i}">—</text>
        <rect x="${x - step / 2 + 14}" y="200" width="${step - 28}" height="8" rx="4" fill="var(--surface-2)"/><rect x="${x - step / 2 + 14}" y="200" width="0" height="8" rx="4" fill="var(--ok)" id="sld-h${i}"/>
        <text x="${x}" y="224" text-anchor="middle" class="mono" id="sld-kw${i}">—</text>
        <rect x="${x - 16}" y="234" width="28" height="14" rx="3" fill="none" stroke="var(--ink-2)" stroke-width="1.4"/><rect x="${x + 12}" y="238" width="3" height="6" fill="var(--ink-2)"/><rect x="${x - 14}" y="236" width="0" height="10" rx="1.5" fill="var(--brand)" id="sld-soc${i}"/>
        <text x="${x}" y="266" text-anchor="middle" class="mono" id="sld-socT${i}">—</text></g>`;
    });
    s += '</svg>'; $('#lf-sld').innerHTML = s;
    $$('#lf-sld .dt').forEach(g => { const f = () => { this.sel = +g.dataset.dt; APP.selDt = this.sel; this.detail(); this.chart(); this.tick(); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  },
  chart() {
    const c = C(); const i = this.sel; const d = SIM.feeder.dts[i];
    if (this.c1) { this.c1.destroy(); APP.charts = APP.charts.filter(x => x !== this.c1); }
    $('#lf-ct').textContent = `${d.id} ${d.name} today`;
    this.c1 = mkChart($('#lf-c1'), { type: 'line', data: { labels: XT, datasets: [
      { label: 'Homes powered (share)', data: [], borderColor: c.ok, backgroundColor: alpha(c.ok, .12), fill: true, pointRadius: 0, stepped: true, yAxisID: 'y' },
      { label: 'Homes on Lifeline (share)', data: [], borderColor: c.life, pointRadius: 0, stepped: true, yAxisID: 'y' },
      { label: 'Hub charge (%)', data: [], borderColor: c.ink2, borderDash: [4, 3], pointRadius: 0, yAxisID: 'y' }] },
      options: { interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: { x: axisTime(), y: { min: 0, max: 100, ticks: { callback: v => v + '%' } } } } });
    this.socHist = this.socHist || {};
  },
  detail() { const el = $('#lf-det'); el.innerHTML = dtDetailHtml(this.sel); bindDtControls(el, this.sel, () => this.detail()); },
  tick() {
    const c = C(), E = SIM.eng.st, F = SIM.feeder.dts, S = SIM.series;
    $('#lf-banner').innerHTML = statusBanner();
    $('#sld-ss').textContent = `${fmt(E.feeder.grid)} kW`;
    const busDead = E.feeder.feederOut; const bus = $('#sld-bus'); bus.classList.toggle('stop', busDead); bus.setAttribute('stroke', busDead ? c.crit : c.brand);
    F.forEach((d, i) => {
      const s = E.dts[i], col = stateColor(s.state, c);
      const line = $('#sld-l' + i); const dead = busDead || ['outage', 'maintenance', 'island'].includes(s.state);
      line.classList.toggle('stop', dead); line.setAttribute('stroke', dead ? c.crit : c.brand);
      $('#sld-b' + i).setAttribute('stroke', i === this.sel ? c.ink : col); $('#sld-b' + i).setAttribute('stroke-width', i === this.sel ? 2.4 : 1.6);
      const st = $('#sld-st' + i); st.textContent = stateLabel(s.state); st.setAttribute('fill', col);
      const powered = 1 - s.outFrac; const w = (($('#lf-sld svg').viewBox.baseVal.width - 160) / F.length - 28) * powered;
      $('#sld-h' + i).setAttribute('width', Math.max(0, w)); $('#sld-h' + i).setAttribute('fill', s.lifeFrac > 0 ? c.life : s.outFrac > 0 ? c.crit : c.ok);
      $('#sld-kw' + i).textContent = `${fmt(s.D, 1)} kW`;
      const soc = s.soc / d.hubKWh; $('#sld-soc' + i).setAttribute('width', 24 * soc); $('#sld-soc' + i).setAttribute('fill', soc < .2 ? c.crit : s.batt > 0.3 ? c.life : s.batt < -0.3 ? c.charge : c.brand);
      $('#sld-socT' + i).textContent = `${Math.round(soc * 100)}% ${s.batt > 0.3 ? '▼' : s.batt < -0.3 ? '▲' : ''}`;
    });
    $('#lf-tbl').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>DT</th><th>State</th><th class="num">Demand kW</th><th class="num">Grid kW</th><th class="num">Hub kW</th><th class="num">Charge</th><th class="num">Temp °C</th><th class="num">Voltage</th><th class="num">Loading</th><th class="num">Dark</th><th class="num">Lifeline</th></tr></thead><tbody>
      ${F.map((d, i) => { const s = E.dts[i]; return `<tr class="click ${i === this.sel ? 'sel' : ''}" data-dt="${i}"><td><b>${d.id}</b> <span class="muted">${esc(d.name)}</span></td><td>${statePill(s.state)}</td><td class="num">${fmt(s.D, 1)}</td><td class="num">${fmt(s.grid, 1)}</td><td class="num">${fmt(s.batt, 1)}</td><td class="num">${pct(s.soc / d.hubKWh)}</td><td class="num">${s.temp.toFixed(1)}</td><td class="num" style="color:${s.volt > 0 && s.volt < .94 ? 'var(--warn)' : 'inherit'}">${s.volt > 0 ? (s.volt * 230).toFixed(0) + ' V' : '—'}</td><td class="num">${pct(s.loading)}</td><td class="num">${fmt(s.outFrac * d.hh)}</td><td class="num">${fmt(s.lifeFrac * d.hh)}</td></tr>`; }).join('')}</tbody></table></div>`;
    $$('#lf-tbl tr[data-dt]').forEach(r => r.onclick = () => { this.sel = +r.dataset.dt; APP.selDt = this.sel; this.detail(); this.chart(); this.tick(); });
    const act = document.activeElement; if (!act || !$('#lf-det').contains(act) || act.tagName === 'BUTTON' || !$('#lf-det').innerHTML) this.detail();
    // selected chart
    if (this.c1) {
      const i = this.sel; const ds = this.c1.data.datasets;
      ds[0].data = S.dt.map(x => (1 - x[i].o) * 100); ds[1].data = S.dt.map(x => x[i].l * 100);
      if (!this.socTrack || this.socTrack.day !== SIM.day || this.socTrack.dt !== i) this.socTrack = { day: SIM.day, dt: i, v: [] };
      this.socTrack.v[S.dt.length - 1] = E.dts[i].soc / F[i].hubKWh * 100; ds[2].data = this.socTrack.v.slice();
      this.c1.update('none');
    }
    // strips
    const cell = (st, o) => st === 'outage' || o >= .999 ? c.crit : st === 'lifeline' ? c.life : st === 'island' ? c.island : c.ok;
    let h = `<svg viewBox="0 0 ${96 * 7 + 70} ${F.length * 26 + 20}" style="min-width:560px;width:100%;display:block">`;
    F.forEach((d, i) => {
      const y = 14 + i * 26; h += `<text x="0" y="${y + 9}" style="font:600 10.5px var(--f-sans);fill:var(--ink-2)">${d.id}</text>`;
      for (let k = 0; k < 96; k++) {
        const p = S.dt[k]; const b = S.baseDt[k];
        h += `<rect x="${60 + k * 7}" y="${y}" width="6" height="9" rx="1" fill="${p ? cell(p[i].st, p[i].o) : c.surface2}"/><rect x="${60 + k * 7}" y="${y + 10}" width="6" height="9" rx="1" fill="${b ? (b[i] >= .999 ? c.crit : alpha(c.ok, .55)) : c.surface2}"/>`;
      }
    });
    [0, 6, 12, 18].forEach(hr => { h += `<text x="${60 + hr * 28}" y="9" style="font:10px var(--f-mono);fill:var(--ink-3)">${String(hr).padStart(2, '0')}:00</text>`; });
    $('#lf-strip').innerHTML = h + '</svg>';
  }
};

// ----- forecast & demand response -----
PAGES.forecast = {
  role: 'discom', title: 'Forecast & demand response', sub: 'Day-ahead gap alert, recommended action and flexibility available',
  render(el) {
    el.innerHTML = `<div class="grid g-main-r"><section class="card" id="fc-dr"></section>
      <section class="card"><div class="card-h"><h3>Feeder demand forecast vs expected supply</h3><span class="sub">P10–P90 band · actual overlaid</span></div><div class="chart-box h-300"><canvas id="fc-c1"></canvas></div>
      <div class="src">Supply cap forecast derived from the day’s IEX real-time market prices (historical replay): when prices sit near the ₹10 cap outside solar hours, the DISCOM is expected to ration. Demand model: quantile gradient boosting in production; this prototype uses the engine’s load model with ±6–11% bands.</div></section></div>
      <div class="grid g-2"><section class="card"><div class="card-h"><h3>Flexibility available by transformer</h3><span class="sub">for the forecast gap window</span></div><div id="fc-flex"></div></section>
      <section class="card"><div class="card-h"><h3>Message preview</h3><span class="sub">sent to ${fmt(APP.k.homes)} homes when the event is approved</span></div><div id="fc-msg"></div></section></div>`;
    this.chart(); this.tick();
  },
  chart() {
    const c = C(), ctx = SIM.ctx, F = SIM.feeder.dts, r = PG.rng(SIM.replay * 13 + 1);
    const p50 = [], p10 = [], p90 = [], cap = [];
    for (let k = 0; k < 96; k++) {
      const h = Math.floor(k / 4); let D = 0;
      F.forEach(d => { D += d.hh * PG.HH_SHAPE[h] * PG.SEASON[ctx.month] * ctx.heat + d.shops * PG.SHOP_SHAPE[h] + d.crit * (h >= 18 && h <= 22 ? 1.2 : 1) + ((h >= 20 || h < 2) ? d.er : 0); });
      const e = 1 + (r() - 0.5) * 0.05; const band = 0.06 + (h >= 17 ? 0.05 : 0);
      p50.push(D * e); p10.push(D * e * (1 - band)); p90.push(D * e * (1 + band)); cap.push(D * (1 - ctx.delta[h]));
    }
    this.fc = { p50, p10, p90, cap };
    this.c1 = mkChart($('#fc-c1'), { data: { labels: XT, datasets: [
      { type: 'line', label: 'P90', data: p90, borderColor: 'transparent', pointRadius: 0, fill: false },
      { type: 'line', label: 'P10–P90 band', data: p10, borderColor: 'transparent', backgroundColor: alpha(c.info, .16), pointRadius: 0, fill: '-1' },
      { type: 'line', label: 'Forecast P50 (kW)', data: p50, borderColor: c.info, borderWidth: 1.8, pointRadius: 0 },
      { type: 'line', label: 'Expected supply cap (kW)', data: cap, borderColor: c.crit, borderDash: [5, 4], pointRadius: 0, stepped: true },
      { type: 'line', label: 'Actual demand (kW)', data: SIM.series.D.slice(), borderColor: c.ink, borderWidth: 2, pointRadius: 0 },
      { type: 'line', label: 'Exchange price (₹/kWh)', data: Array.from({ length: 96 }, (_, k) => ctx.price[Math.floor(k / 4)]), borderColor: c.life, borderWidth: 1.4, pointRadius: 0, stepped: true, yAxisID: 'y2' }] },
      options: { interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { filter: i => i.text !== 'P90' } } },
        scales: { x: axisTime(), y: { title: { display: true, text: 'kW' }, min: 0 }, y2: { position: 'right', min: 0, max: 11, grid: { display: false }, title: { display: true, text: '₹/kWh' } } } } });
  },
  tick() {
    const E = SIM.eng.st, dr = SIM.drEvent, F = SIM.feeder.dts, ctx = SIM.ctx;
    if (this.c1) { this.c1.data.datasets[4].data = SIM.series.D.slice(); this.c1.update('none'); }
    const el = $('#fc-dr');
    if (!dr) el.innerHTML = `<div class="card-h"><h3>Gap alert</h3><span class="pill st-normal">No gap forecast</span></div><p class="muted" style="margin:0">Exchange prices for this replay day stay below the rationing threshold in the evening. Hubs will do routine peak shaving only.</p>`;
    else {
      const live = E.t >= dr.from * 60 && E.t < dr.to * 60, done = E.t >= dr.to * 60;
      const deficit = this.fc ? this.fc.p50.reduce((a, v, k) => a + Math.max(0, v - this.fc.cap[k]) * 0.25, 0) : dr.kwh;
      const hubE = E.dts.reduce((a, s) => a + s.soc, 0);
      const shift = F.reduce((a, d) => a + d.er * PG.ER_KWH * 0.6 + d.hh * PG.FLEX_HH * 0.5 * 0.3 * (dr.to - dr.from), 0);
      el.innerHTML = `<div class="card-h"><h3>Gap alert · ${hhmm(dr.from * 60)}–${hhmm(dr.to * 60)}</h3><span class="pill ${dr.status === 'approved' ? 'st-normal' : dr.status === 'rejected' ? 'st-outage' : 'st-lifeline'}">${dr.status === 'approved' ? (done ? 'Completed' : live ? 'Active' : 'Approved') : dr.status === 'rejected' ? 'Rejected' : 'Awaiting approval'}</span></div>
        <dl class="kv"><dt>Shortfall depth (peak)</dt><dd>${pct(Math.max(...ctx.delta.slice(dr.from, dr.to)))}</dd><dt>Energy gap, feeder</dt><dd>${fmt(deficit)} kWh</dd><dt>Hub energy available</dt><dd>${fmt(hubE)} kWh</dd><dt>Load that can move to 11:00–15:00</dt><dd>${fmt(shift)} kWh</dd><dt>Confidence</dt><dd>0.87</dd><dt>Evening exchange price</dt><dd>₹${Math.max(...ctx.price.slice(dr.from, dr.to)).toFixed(2)}/kWh</dd></dl>
        <div class="mini-card" style="background:var(--surface-2)"><h4>Recommended action</h4><span style="font-size:12.5px">1. Pre-charge all hubs to 100% by 15:00 on solar. 2. Shift e-rickshaw charging and deferrable loads to 11:00–15:00 (SMS/IVR to all homes). 3. During the gap, hubs discharge first; Lifeline ${SIM.ctl().lifelineW} W only if hub energy runs short. Clinics, pumps and streetlights stay at 100%.</span></div>
        <div class="row">${dr.status === 'recommended' ? `<button class="btn primary" id="dr-ok">${icon('check', 14)} Approve event</button><button class="btn" id="dr-no">${icon('x', 14)} Reject</button>` : dr.status === 'approved' && !done ? `<button class="btn" id="dr-cancel">${icon('x', 14)} Cancel event</button>` : dr.status === 'rejected' && !done ? `<button class="btn primary" id="dr-ok">${icon('check', 14)} Approve after all</button>` : ''}</div>
        <div class="note">${dr.decidedBy ? `Decided by ${esc(dr.decidedBy)} at ${hhmm(dr.at)}.` : 'If nobody acts by 10:00, the standing rule approves the event automatically.'} ${E.t > 15 * 60 && dr.status !== 'approved' ? 'Midday shifting window has passed; approving now still releases hub energy and Lifeline protection.' : ''}</div>`;
      const ok = $('#dr-ok'), no = $('#dr-no'), cancel = $('#dr-cancel');
      if (ok) ok.onclick = () => { SIM.decideDR('approved', APP.user.name); toast('Event approved. 1,591 SMS/IVR alerts queued.'); this.tick(); };
      if (no) no.onclick = async () => { const r = await confirmBox({ title: 'Reject the demand-response event?', body: 'Homes will not be asked to shift load. Hubs still discharge, but more homes may need the Lifeline Band during the gap.', okText: 'Reject', requireReason: true }); if (r) { SIM.decideDR('rejected', r.reason); this.tick(); } };
      if (cancel) cancel.onclick = async () => { const r = await confirmBox({ title: 'Cancel the approved event?', body: 'Load shifting stops for the rest of the day. A cancellation SMS goes to all homes.', okText: 'Cancel event', danger: true, requireReason: true }); if (r) { SIM.decideDR('rejected', r.reason); SIM.notify('info', 'Today’s power-saving request is cancelled. No action needed.'); this.tick(); } };
    }
    const fx = $('#fc-flex');
    if (fx && (!fx.dataset.t || +fx.dataset.t !== E.t)) {
      fx.dataset.t = E.t;
      fx.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>DT</th><th class="num">E-rickshaw kWh</th><th class="num">Home flex kWh</th><th class="num">Hub kWh</th><th class="num">Critical kW</th><th class="num">Medical exempt</th></tr></thead><tbody>
        ${F.map((d, i) => `<tr><td><b>${d.id}</b> <span class="muted">${esc(d.name)}</span></td><td class="num">${fmt(d.er * PG.ER_KWH * 0.6, 1)}</td><td class="num">${fmt(d.hh * PG.FLEX_HH * 0.5 * 0.3 * (dr ? dr.to - dr.from : 4), 1)}</td><td class="num">${fmt(E.dts[i].soc, 1)}</td><td class="num">${d.crit.toFixed(1)}</td><td class="num">${[...SIM.exceptions].filter(x => x.startsWith(d.id)).length}</td></tr>`).join('')}</tbody></table></div>`;
    }
    const msg = $('#fc-msg');
    if (msg && !msg.innerHTML) msg.innerHTML = `<div class="stack">
      <div class="msg"><span>${icon('message')}</span><div><b>SMS · English</b><br>PadosiGrid: Low solar expected ${dr ? hhmm(dr.from * 60) + '–' + hhmm(dr.to * 60) : 'this evening'}. Please run motor and washing between 11 AM and 3 PM (cheaper). Your lights and fans stay ON. Reply 1 to confirm (+10 Bijli Points).</div></div>
      <div class="msg"><span>${icon('message')}</span><div><b>SMS · తెలుగు</b><br>పడోసిగ్రిడ్: ఈ సాయంత్రం సౌర విద్యుత్ తక్కువగా ఉంటుంది. మోటార్, వాషింగ్ మెషిన్‌ను ఉదయం 11 నుండి మధ్యాహ్నం 3 మధ్య వాడండి. లైట్లు, ఫ్యాన్లు ఆన్‌లోనే ఉంటాయి.</div></div>
      <div class="msg"><span>${icon('phone')}</span><div><b>IVR voice call</b><br>For feature phones (38% of pilot homes). Same message, Telugu first, press 1 to confirm.</div></div>
      <div class="note">Channels: SMS gateway, IVR, WhatsApp, smart-meter display. Delivery is logged for M&V.</div></div>`;
  }
};
