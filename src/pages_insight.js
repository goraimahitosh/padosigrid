/* DISCOM control centre — analytics, hub fleet, settlement, control panel, alarms & audit */
'use strict';
const sumK = (arr, k) => arr.reduce((a, m) => a + (m[k] || 0), 0);

PAGES.analytics = {
  role: 'discom', title: 'Analytics', sub: '365-day back-test on real FY2024-25 exchange prices, plus national context',
  render(el) {
    const H = APP.data.history, HH = APP.k.homes, B = H.base.monthly, P = H.pg.monthly;
    const kB = APP.k, tab = APP.anTab || 'rel';
    el.innerHTML = `<div class="tabs" role="tablist">${[['rel', 'Reliability'], ['energy', 'Energy & flexibility'], ['fc', 'Forecast accuracy'], ['fair', 'Fairness'], ['market', 'Market & national']].map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div><div id="an-body" class="stack" style="gap:16px"></div>
      <div class="src">${esc(H.meta.source)}. Pilot feeder: ${fmt(HH)} homes, ${H.meta.shops} shops, ${H.meta.erickshaws} e-rickshaws, 10 hubs of 100 kWh / 40 kW. Grid emergencies, feeder trips and local faults are simulated identically in both runs.</div>`;
    $$('.tabs button', el).forEach(b => b.onclick = () => { APP.anTab = b.dataset.t; route(); });
    const body = $('#an-body'); const c = C(); const M = H.monthsOrder;
    if (tab === 'rel') {
      const rows = [
        ['Blackout hours per home per month', kB.baseOut, kB.pgOut, 1, true],
        ['Supply availability (essential load)', 1 - kB.baseOut * 12 / 8760, 1 - kB.pgOut * 12 / 8760, 'pct', false],
        ['Interruptions per home per year', sumK(B, 'interrupt') / HH, sumK(P, 'interrupt') / HH, 0, true],
        ['Demand served during shortfall windows', sumK(B, 'servedEvt') / sumK(B, 'need'), sumK(P, 'servedEvt') / sumK(P, 'need'), 'pct', false],
        ['Energy not supplied (MWh/yr)', sumK(B, 'ens') / 1000, sumK(P, 'ens') / 1000, 1, true],
        ['Lifeline hours per home per month (disclosed)', 0, kB.pgLife, 1, null]];
      body.innerHTML = `<div class="grid g-kpi">
        <div class="kpi ok"><span class="l">Blackout hours cut</span><span class="v">−${pct(1 - kB.pgOut / kB.baseOut)}</span><span class="s">${kB.baseOut.toFixed(1)} → ${kB.pgOut.toFixed(1)} h/home/month</span></div>
        <div class="kpi"><span class="l">Availability</span><span class="v">${pct(1 - kB.pgOut * 12 / 8760, 1)}</span><span class="s">from ${pct(1 - kB.baseOut * 12 / 8760, 1)}</span></div>
        <div class="kpi"><span class="l">Shortfall hours in the year</span><span class="v">${fmt(sumK(P, 'deltaH'))}</span><span class="s">hours with rationing signal</span></div>
        <div class="kpi"><span class="l">Served in shortfall windows</span><span class="v">${pct(sumK(P, 'servedEvt') / sumK(P, 'need'))}</span><span class="s">from ${pct(sumK(B, 'servedEvt') / sumK(B, 'need'))}</span></div>
        <div class="kpi"><span class="l">Software-only (no battery)</span><span class="v">−${pct(1 - H.sweep[0].out / kB.baseOut)}</span><span class="s">DR + Lifeline on existing meters</span></div>
        <div class="kpi life"><span class="l">Lifeline hours</span><span class="v">${kB.pgLife.toFixed(1)}<small> h/mo</small></span><span class="s">powered but capped</span></div></div>
        <div class="grid g-main"><section class="card"><div class="card-h"><h3>Blackout hours per home, by month</h3><span class="sub">FY2024-25</span></div><div class="chart-box h-300"><canvas id="a1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Reliability scorecard</h3><span class="sub">annual, whole feeder</span></div><div class="tbl-wrap"><table class="tbl wrap1"><thead><tr><th>Metric</th><th class="num">Baseline</th><th class="num">PadosiGrid</th><th class="num">Change</th></tr></thead><tbody>
          ${rows.map(([n, a, b, d, low]) => { const f = v => d === 'pct' ? pct(v, 1) : fmt(v, d); const ch = low === null ? 'disclosed' : d === 'pct' ? ((b - a) * 100 >= 0 ? '+' : '') + ((b - a) * 100).toFixed(1) + ' pts' : (a ? ((b - a) / a * 100).toFixed(0) + '%' : '—'); return `<tr><td>${n}</td><td class="num">${low === null ? '—' : f(a)}</td><td class="num">${f(b)}</td><td class="num" style="color:var(--ok);font-weight:600">${ch}</td></tr>`; }).join('')}</tbody></table></div>
          <div class="note">Baseline is status-quo rotational transformer shedding. About 1.6 blackout hours a day, inside the 1.3–3.5 h/day CEEW measured for Indian towns.</div></section></div>
        <div class="grid g-2"><section class="card"><div class="card-h"><h3>Blackout hours per home by transformer</h3><span class="sub">annual</span></div><div class="chart-box h-260"><canvas id="a2"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Every day of the year</h3><span class="sub">home-hours of blackout per day</span></div><div id="a3"></div></section></div>`;
      mkChart($('#a1'), { type: 'bar', data: { labels: M, datasets: [{ label: 'Baseline (rotational shedding)', data: B.map(m => m.outHH / HH), backgroundColor: alpha(c.crit, .75) }, { label: 'PadosiGrid', data: P.map(m => m.outHH / HH), backgroundColor: c.brand }, { label: 'PadosiGrid Lifeline hours', data: P.map(m => m.lifeHH / HH), backgroundColor: alpha(c.life, .55) }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { grid: { display: false } }, y: { title: { display: true, text: 'hours per home' } } } } });
      const F = SIM.feeder.dts;
      mkChart($('#a2'), { type: 'bar', data: { labels: F.map(d => d.id), datasets: [{ label: 'Baseline', data: H.base.perDt.map(p => p.outH), backgroundColor: alpha(c.crit, .75) }, { label: 'PadosiGrid', data: H.pg.perDt.map(p => p.outH), backgroundColor: c.brand }] }, options: { indexAxis: 'y', plugins: { legend: { position: 'bottom' } }, scales: { y: { grid: { display: false } }, x: { title: { display: true, text: 'blackout hours per year' } } } } });
      const strip = (arr, col) => { const mx = Math.max(...H.base.daily.map(d => d.outHH)); return `<div class="heat">${arr.map(d => `<i title="${d.date}: ${fmt(d.outHH)} home-hours" style="background:${d.outHH > 0 ? alpha(col, Math.min(1, 0.15 + d.outHH / mx * 0.85)) : 'var(--surface-2)'}"></i>`).join('')}</div>`; };
      $('#a3').innerHTML = `<div class="stack"><b style="font-size:12px">Baseline</b>${strip(H.base.daily, c.crit)}<b style="font-size:12px">PadosiGrid</b>${strip(H.pg.daily, c.crit)}<div class="note">Each column is one week, April 2024 on the left to March 2025 on the right. Darker means more home-hours without power.</div></div>`;
    }
    if (tab === 'energy') {
      body.innerHTML = `<div class="grid g-kpi">
        <div class="kpi"><span class="l">Hub energy delivered</span><span class="v">${fmt(sumK(P, 'thru') / 1000)}<small> MWh</small></span><span class="s">${fmt(sumK(P, 'thru') / 10 / 100)} cycles per hub</span></div>
        <div class="kpi"><span class="l">Evening peak shaving</span><span class="v">${fmt(sumK(P, 'arb') / 1000)}<small> MWh</small></span><span class="s">solar-charged, used 18:00–23:00</span></div>
        <div class="kpi"><span class="l">Load moved to solar hours</span><span class="v">${fmt(sumK(P, 'shifted') / 1000)}<small> MWh</small></span><span class="s">e-rickshaws + home flex</span></div>
        <div class="kpi ok"><span class="l">Evening grid draw</span><span class="v">−${pct(1 - sumK(P, 'eveGrid') / sumK(B, 'eveGrid'))}</span><span class="s">18:00–23:00 vs baseline</span></div>
        <div class="kpi"><span class="l">Feeder peak</span><span class="v">${fmt(Math.max(...P.map(m => m.peak)))}<small> kW</small></span><span class="s">baseline ${fmt(Math.max(...B.map(m => m.peak)))} kW</span></div>
        <div class="kpi ok"><span class="l">CO₂ avoided (est.)</span><span class="v">${fmt((sumK(P, 'shifted') + sumK(P, 'arb')) * 0.716 / 1000)}<small> t/yr</small></span><span class="s">at CEA grid factor 0.716 kg/kWh</span></div></div>
        <div class="grid g-2"><section class="card"><div class="card-h"><h3>Where hub and flexible energy went, by month</h3></div><div class="chart-box h-300"><canvas id="e1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Evening grid draw (18:00–23:00)</h3><span class="sub">MWh per month</span></div><div class="chart-box h-300"><canvas id="e2"></canvas></div></section></div>
        <section class="card"><div class="card-h"><h3>Monthly feeder peak</h3><span class="sub">kW, highest 15-minute grid draw</span></div><div class="chart-box h-220"><canvas id="e3"></canvas></div></section>`;
      mkChart($('#e1'), { type: 'bar', data: { labels: M, datasets: [{ label: 'Shortfall support (kWh)', data: P.map(m => m.thru - m.arb), backgroundColor: c.life }, { label: 'Evening peak shaving (kWh)', data: P.map(m => m.arb), backgroundColor: c.info }, { label: 'Load shifted to solar hours (kWh)', data: P.map(m => m.shifted), backgroundColor: c.charge }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true } } } });
      mkChart($('#e2'), { type: 'bar', data: { labels: M, datasets: [{ label: 'Baseline', data: B.map(m => m.eveGrid / 1000), backgroundColor: alpha(c.ink3, .6) }, { label: 'PadosiGrid', data: P.map(m => m.eveGrid / 1000), backgroundColor: c.brand }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { grid: { display: false } } } } });
      mkChart($('#e3'), { type: 'line', data: { labels: M, datasets: [{ label: 'Baseline', data: B.map(m => m.peak), borderColor: c.ink3, pointRadius: 3 }, { label: 'PadosiGrid', data: P.map(m => m.peak), borderColor: c.brand, pointRadius: 3 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { grid: { display: false } } } } });
    }
    if (tab === 'fc') {
      const f = H.forecast;
      body.innerHTML = `<div class="grid g-kpi">
        <div class="kpi"><span class="l">Day-ahead load error (MAPE)</span><span class="v">${(f.reduce((a, x) => a + x.mape, 0) / f.length).toFixed(1)}%</span><span class="s">target ≤ 8% per transformer</span></div>
        <div class="kpi"><span class="l">Gap alerts caught (recall)</span><span class="v">${pct(f.reduce((a, x) => a + x.recall, 0) / f.length)}</span><span class="s">target ≥ 85%</span></div>
        <div class="kpi"><span class="l">Alerts that were real (precision)</span><span class="v">${pct(f.reduce((a, x) => a + x.precision, 0) / f.length)}</span><span class="s">false alarms cost trust</span></div>
        <div class="kpi"><span class="l">Days with an alert</span><span class="v">${H.pg.daily.filter(d => d.deltaH > 0).length}</span><span class="s">of 365</span></div>
        <div class="kpi"><span class="l">Retraining</span><span class="v">Weekly</span><span class="s">quantile gradient boosting</span></div>
        <div class="kpi"><span class="l">Forecast horizons</span><span class="v">3</span><span class="s">horizons: day-ahead, 4 h, 15 min</span></div></div>
        <div class="grid g-2"><section class="card"><div class="card-h"><h3>Forecast error by month</h3></div><div class="chart-box h-260"><canvas id="f1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Gap-alert quality by month</h3></div><div class="chart-box h-260"><canvas id="f2"></canvas></div></section></div>
        <section class="card"><div class="card-h"><h3>Model card</h3></div><div class="grid g-3">
          <div class="stack"><b>Inputs</b><span class="note">15-minute smart-meter and DT-meter history · IMD / satellite irradiance, temperature, cloud · SLDC schedules and IEX prices · calendar, festivals, school terms · prepaid balance and past participation</span></div>
          <div class="stack"><b>Models</b><span class="note">LightGBM quantile regression for transformer net load (P10/P50/P90) · gradient-boosted classifier for gap probability · rules engine on the edge for 15-minute dispatch</span></div>
          <div class="stack"><b>Guardrails</b><span class="note">Hold a P90 reserve in the hub · never curtail critical circuits · fall back to battery-first if the forecast is missing · every model version logged with its accuracy</span></div></div>
          <div class="src">Accuracy figures on this tab are simulated targets for the pilot, not measured results. Live measurement starts in the field pilot.</div></section>`;
      mkChart($('#f1'), { type: 'line', data: { labels: f.map(x => x.month), datasets: [{ label: 'MAPE %', data: f.map(x => x.mape), borderColor: c.info, pointRadius: 3 }, { label: 'Target', data: f.map(() => 8), borderColor: c.crit, borderDash: [5, 4], pointRadius: 0 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 0, max: 12 }, x: { grid: { display: false } } } } });
      mkChart($('#f2'), { type: 'bar', data: { labels: f.map(x => x.month), datasets: [{ label: 'Recall', data: f.map(x => x.recall * 100), backgroundColor: c.brand }, { label: 'Precision', data: f.map(x => x.precision * 100), backgroundColor: alpha(c.info, .7) }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 60, max: 100, ticks: { callback: v => v + '%' } }, x: { grid: { display: false } } } } });
    }
    if (tab === 'fair') {
      const F = SIM.feeder.dts; const x = H.pg.perDt.map(p => p.outH + 0.3 * p.lifeH); const xb = H.base.perDt.map(p => p.outH);
      const jain = a => Math.pow(a.reduce((s, v) => s + v, 0), 2) / (a.length * a.reduce((s, v) => s + v * v, 0));
      body.innerHTML = `<div class="grid g-kpi">
        <div class="kpi ok"><span class="l">Fairness index (Jain)</span><span class="v">${jain(x).toFixed(3)}</span><span class="s">burden spread across streets · 1 = equal · target ≥ 0.95 (baseline ${jain(xb).toFixed(3)})</span></div>
        <div class="kpi"><span class="l">Most-burdened transformer</span><span class="v">${F[x.indexOf(Math.max(...x))].id}</span><span class="s">${fmt(Math.max(...x))} burden-hours a year</span></div>
        <div class="kpi"><span class="l">Spread of blackout hours</span><span class="v">${fmt(Math.max(...H.pg.perDt.map(p => p.outH)) - Math.min(...H.pg.perDt.map(p => p.outH)))}<small> h</small></span><span class="s">best vs worst DT per year</span></div>
        <div class="kpi"><span class="l">Critical circuits curtailed</span><span class="v">0</span><span class="s">clinics, pumps, streetlights</span></div>
        <div class="kpi"><span class="l">Medical exemptions</span><span class="v">${SIM.exceptions.size}</span><span class="s">homes never capped</span></div>
        <div class="kpi"><span class="l">Grievance loop</span><span class="v">48 h</span><span class="s">Bijli Samiti response target</span></div></div>
        <div class="grid g-2"><section class="card"><div class="card-h"><h3>Curtailment burden by transformer</h3><span class="sub">hours a year · blackout counts fully, Lifeline counts 30%</span></div><div class="chart-box h-260"><canvas id="j1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>Lifeline hours by transformer</h3><span class="sub">annual, disclosed on the ward board</span></div><div class="chart-box h-260"><canvas id="j2"></canvas></div></section></div>
        <section class="card"><div class="card-h"><h3>Published fair-share rules</h3></div><ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.7"><li>Critical circuits (clinic, water pump, school, streetlights) are never curtailed.</li><li>Every home gets the same Lifeline floor before anyone gets more (max–min water-filling).</li><li>A home curtailed today is last in line tomorrow (equity credit).</li><li>Medical needs are exempted on a doctor’s note, verified by the Urja Sakhi.</li><li>The fairness index and every curtailment are published to the ward board weekly.</li></ol></section>`;
      mkChart($('#j1'), { type: 'bar', data: { labels: F.map(d => d.id), datasets: [{ label: 'Baseline', data: xb, backgroundColor: alpha(c.ink3, .6) }, { label: 'PadosiGrid', data: x, backgroundColor: c.brand }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 0 }, x: { grid: { display: false } } } } });
      mkChart($('#j2'), { type: 'bar', data: { labels: F.map(d => d.id), datasets: [{ label: 'Lifeline hours / year', data: H.pg.perDt.map(p => p.lifeH), backgroundColor: c.life }] }, options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } } } } });
    }
    if (tab === 'market') {
      const MK = APP.data.market; const prof = MK.monthlyPriceProfile; const hrs = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
      const avg = hrs.map((_, h) => Object.values(prof).reduce((a, p) => a + p[h], 0) / Object.keys(prof).length);
      const R = MK.replays[SIM.replay];
      body.innerHTML = `<div class="grid g-kpi">
        <div class="kpi"><span class="l">Average midday price</span><span class="v">₹${(avg.slice(10, 15).reduce((a, b) => a + b, 0) / 5).toFixed(2)}</span><span class="s">IEX RTM, 10:00–15:00, FY24-25</span></div>
        <div class="kpi warn"><span class="l">Average evening price</span><span class="v">₹${(avg.slice(18, 22).reduce((a, b) => a + b, 0) / 4).toFixed(2)}</span><span class="s">18:00–22:00, FY24-25</span></div>
        <div class="kpi"><span class="l">Evening ÷ midday</span><span class="v">${(avg.slice(18, 22).reduce((a, b) => a + b, 0) / 4 / (avg.slice(10, 15).reduce((a, b) => a + b, 0) / 5)).toFixed(1)}×</span><span class="s">value of shifting one kWh</span></div>
        <div class="kpi"><span class="l">All-India peak, 2023</span><span class="v">${fmt(MK.yearlyPeakMW[2023] / 1000, 1)}<small> GW</small></span><span class="s">1 Sep 2023, Grid-India hourly data</span></div>
        <div class="kpi"><span class="l">Replay day peak</span><span class="v">${fmt(R.peakMW / 1000, 1)}<small> GW</small></span><span class="s">${R.date}</span></div>
        <div class="kpi"><span class="l">Hours at ₹10 cap (replay)</span><span class="v">${R.price.filter(p => p >= 9.9).length}</span><span class="s">of 24</span></div></div>
        <div class="grid g-2"><section class="card"><div class="card-h"><h3>Average hourly exchange price by month</h3><span class="sub">IEX real-time market, FY2024-25, ₹/kWh</span></div><div class="chart-box h-300"><canvas id="m1"></canvas></div></section>
        <section class="card"><div class="card-h"><h3>All-India demand vs solar on the replay day</h3><span class="sub">${R.date} · GW</span></div><div class="chart-box h-300"><canvas id="m2"></canvas></div></section></div>
        <section class="card"><div class="card-h"><h3>All-India monthly peak demand</h3><span class="sub">Apr 2023 – Mar 2024, GW</span></div><div class="chart-box h-220"><canvas id="m3"></canvas></div>
        <div class="src">Prices: IEX Real-Time Market 15-minute snapshot, Apr 2022–Jun 2025 (open GitHub dataset). Demand: all-India hourly demand met 2019–Apr 2024 (Grid-India, compiled open dataset). National solar on the replay day is modelled with pvlib clear-sky irradiance × installed capacity, not measured.</div></section>`;
      const mo = { 4: 'Apr', 5: 'May', 6: 'Jun', 7: 'Jul', 8: 'Aug', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dec', 1: 'Jan', 2: 'Feb', 3: 'Mar' };
      const pal = [c.crit, c.warn, c.life, c.info, c.island, c.charge];
      mkChart($('#m1'), { type: 'line', data: { labels: hrs, datasets: [4, 6, 8, 10, 12, 2].map((m, i) => ({ label: mo[m], data: prof[m], borderColor: pal[i], pointRadius: 0, borderWidth: 1.6 })).concat([{ label: 'Year average', data: avg, borderColor: c.ink, borderWidth: 2.6, pointRadius: 0 }]) }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 0, title: { display: true, text: '₹/kWh' } }, x: { grid: { display: false } } } } });
      mkChart($('#m2'), { type: 'line', data: { labels: hrs, datasets: [{ label: 'Demand met', data: R.demandMW.map(v => v / 1000), borderColor: c.ink, pointRadius: 0, borderWidth: 2 }, { label: 'Solar (modelled)', data: R.nationalSolarMW.map(v => v / 1000), borderColor: c.life, backgroundColor: alpha(c.life, .2), fill: true, pointRadius: 0 }, { label: 'Net load (demand − solar)', data: R.demandMW.map((v, i) => (v - R.nationalSolarMW[i]) / 1000), borderColor: c.crit, borderDash: [5, 4], pointRadius: 0 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 0 }, x: { grid: { display: false } } } } });
      mkChart($('#m3'), { type: 'bar', data: { labels: MK.nationalMonthly.map(m => m.month), datasets: [{ label: 'Peak demand met (GW)', data: MK.nationalMonthly.map(m => m.peakMW / 1000), backgroundColor: c.info }] }, options: { plugins: { legend: { display: false } }, scales: { y: { min: 150 }, x: { grid: { display: false } } } } });
    }
  }
};

PAGES.assets = {
  role: 'discom', title: 'Hub fleet', sub: 'Second-life battery health, maintenance and sizing',
  render(el) {
    const H = APP.data.history, c = C();
    el.innerHTML = `<div id="as-kpi"></div><section class="card"><div class="card-h"><h3>Padosi Hubs</h3><span class="sub">100 kWh second-life LFP + 40 kW grid-forming inverter each</span></div><div id="as-tbl"></div></section>
      <div class="grid g-3"><section class="card"><div class="card-h"><h3>Fleet battery health</h3><span class="sub">average SoH, 12 months</span></div><div class="chart-box h-220"><canvas id="as1"></canvas></div></section>
      <section class="card"><div class="card-h"><h3>How big should a hub be?</h3><span class="sub">annual back-test per size</span></div><div class="chart-box h-220"><canvas id="as2"></canvas></div></section>
      <section class="card"><div class="card-h"><h3>Maintenance tickets</h3><a class="r" href="#events" style="font-size:12px">Audit log</a></div><div class="list" id="as-tk" style="max-height:240px"></div></section></div>`;
    mkChart($('#as1'), { type: 'line', data: { labels: H.monthsOrder, datasets: [{ label: 'SoH %', data: H.sohPath.map(v => v * 100), borderColor: c.brand, backgroundColor: alpha(c.brand, .1), fill: true, pointRadius: 2 }, { label: 'Replace at 65%', data: H.sohPath.map(() => 65), borderColor: c.crit, borderDash: [5, 4], pointRadius: 0 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 60, max: 90 }, x: { grid: { display: false } } } } });
    mkChart($('#as2'), { type: 'line', data: { labels: H.sweep.map(s => s.kwh === 0 ? 'none' : s.kwh + ' kWh'), datasets: [{ label: 'Blackout h/home/month', data: H.sweep.map(s => s.out), borderColor: c.crit, pointRadius: 3 }, { label: 'Lifeline h/home/month', data: H.sweep.map(s => s.life), borderColor: c.life, pointRadius: 3 }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { grid: { display: false } } } } });
    this.tick();
  },
  tick() {
    const E = SIM.eng.st, F = SIM.feeder.dts, H = APP.data.history;
    const socAvg = E.dts.reduce((a, s, i) => a + s.soc / F[i].hubKWh, 0) / F.length;
    $('#as-kpi').innerHTML = `<div class="grid g-kpi">
      <div class="kpi"><span class="l">Fleet capacity</span><span class="v">1,000<small> kWh</small></span><span class="s">400 kW inverter capacity</span></div>
      <div class="kpi"><span class="l">Charge now</span><span class="v">${pct(socAvg)}</span><span class="s">${fmt(E.dts.reduce((a, s) => a + s.soc, 0))} kWh stored</span></div>
      <div class="kpi"><span class="l">Average health</span><span class="v">${pct(E.dts.reduce((a, s) => a + s.soh, 0) / F.length, 1)}</span><span class="s">second-life, graded on intake</span></div>
      <div class="kpi"><span class="l">Cycles per year</span><span class="v">${fmt(H.pg.thruPerHub.reduce((a, b) => a + b, 0) / 10 / 100)}</span><span class="s">from the back-test</span></div>
      <div class="kpi ${E.dts.some(s => s.temp > 42) ? 'warn' : ''}"><span class="l">Hottest battery</span><span class="v">${Math.max(...E.dts.map(s => s.temp)).toFixed(1)}<small> °C</small></span><span class="s">alarm above 42 °C</span></div>
      <div class="kpi"><span class="l">Hubs available</span><span class="v">${E.dtCtl.filter(x => x.hubMode !== 'offline').length}/10</span><span class="s">SLA ≥ 98% availability</span></div></div>`;
    $('#as-tbl').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hub</th><th>Mode</th><th>State</th><th class="num">Charge</th><th class="num">Power kW</th><th class="num">Health</th><th class="num">Temp °C</th><th class="num">Today kWh out</th><th class="num">Annual cycles</th><th class="num">Est. life left</th><th>Commissioned</th></tr></thead><tbody>
      ${F.map((d, i) => { const s = E.dts[i], ctl = E.dtCtl[i]; const life = Math.max(0, (s.soh - 0.65) / 0.0204); return `<tr><td><b>PH-${d.id.slice(3)}</b> <span class="muted">${d.id}</span></td><td>${ctl.hubMode === 'offline' ? '<span class="pill st-maintenance">Offline</span>' : esc(ctl.hubMode)}</td><td>${statePill(s.state)}</td><td class="num">${pct(s.soc / d.hubKWh)}</td><td class="num">${fmt(s.batt, 1)}</td><td class="num">${pct(s.soh, 1)}</td><td class="num">${s.temp.toFixed(1)}</td><td class="num">${fmt(s.thru, 1)}</td><td class="num">${fmt(H.pg.thruPerHub[i] / 100)}</td><td class="num">${life.toFixed(1)} yrs</td><td>${d.commissioned}</td></tr>`; }).join('')}</tbody></table></div>`;
    const sched = [{ id: 'PM-221', title: 'Quarterly thermal & health audit — PH-03, PH-04', status: 'scheduled', pri: 'P3' }, { id: 'PM-222', title: 'Fire-suppression check — all hubs', status: 'scheduled', pri: 'P3' }];
    $('#as-tk').innerHTML = SIM.tickets.concat(sched).map(t => `<div class="item"><span class="pill ${t.pri === 'P1' ? 'sev-critical' : t.pri === 'P2' ? 'sev-warning' : 'sev-info'}">${t.pri}</span><span><b>${t.id}</b> ${esc(t.title)}</span><span class="pill plain">${t.status}</span></div>`).join('');
  }
};

PAGES.settlement = {
  role: 'discom', title: 'Settlement', sub: 'Flexibility Service Agreement invoice, measurement & verification, revenue',
  render(el) {
    const H = APP.data.history, P = H.pg.monthly, M = H.monthsOrder, c = C(); const mi = APP.setMonth != null ? APP.setMonth : 11;
    const fee = 340000 * 0.4; // ₹3.4 lakh per MW-month × 0.4 MW contracted (10 × 40 kW)
    const avail = m => Math.min(1, 0.985 + ((m * 7) % 5) * 0.003);
    const pay = m => fee * (avail(m) >= 0.98 ? 1 : avail(m) / 0.98);
    const plus = 0.30 * APP.k.homes * 49, duk = 0.6 * H.meta.shops * 149;
    const evePrice = APP.data.market.monthlyPriceProfile; const order = H.order;
    const value = P.map((m, k) => { const pr = evePrice[order[k] + 1] || evePrice[(order[k] + 1)]; const eve = pr ? pr.slice(18, 22).reduce((a, b) => a + b, 0) / 4 : 7; const mid = pr ? pr.slice(10, 15).reduce((a, b) => a + b, 0) / 5 : 3; return (m.arb + m.shifted) * Math.max(0, eve - mid / 0.88) + (m.thru - m.arb) * (5.5 - 3 / 0.88); });
    const m = P[mi]; const gs = 230000 * 0.4;
    el.innerHTML = `<div class="grid g-main">
      <section class="card"><div class="card-h"><h3>FSA invoice · Pendurthi F-07</h3><div class="r"><label for="st-m" class="muted" style="font-size:12px">Month</label><select class="sel" id="st-m">${M.map((x, i) => `<option value="${i}" ${i === mi ? 'selected' : ''}>${x} ${i < 9 ? 2024 : 2025}</option>`).join('')}</select></div></div>
        <div class="tbl-wrap"><table class="tbl"><tbody>
          <tr><td>Contracted flexible capacity</td><td class="num">400 kW (10 hubs × 40 kW)</td></tr>
          <tr><td>Fee rate</td><td class="num">₹3,40,000 per MW-month</td></tr>
          <tr><td>Hub availability (smart-meter verified)</td><td class="num">${pct(avail(mi), 1)}</td></tr>
          <tr><td>Energy delivered in shortfall windows</td><td class="num">${fmt(m.thru - m.arb)} kWh</td></tr>
          <tr><td>Evening peak shaving</td><td class="num">${fmt(m.arb)} kWh</td></tr>
          <tr><td>Load moved to solar hours</td><td class="num">${fmt(m.shifted)} kWh</td></tr>
          <tr><td>Homes kept powered in shortfall windows</td><td class="num">${pct(m.servedEvt / Math.max(1, m.need))} of demand</td></tr>
          <tr><td>Availability adjustment</td><td class="num">${avail(mi) >= 0.98 ? 'none (≥ 98%)' : '−' + inr(fee - pay(mi))}</td></tr>
          <tr><td><b>Amount payable by DISCOM</b></td><td class="num"><b>${inr(pay(mi))}</b></td></tr>
          <tr><td>Energy value created for DISCOM (est.)</td><td class="num">${inr(value[mi])}</td></tr>
          <tr><td>Grid-scale storage it replaces (₹2.3 L/MW-month × 0.4 MW)</td><td class="num">${inr(gs)}</td></tr>
          <tr><td><b>Net benefit to DISCOM this month</b></td><td class="num" style="color:${value[mi] + gs - pay(mi) >= 0 ? 'var(--ok)' : 'var(--crit)'}"><b>${inr(value[mi] + gs - pay(mi))}</b></td></tr></tbody></table></div>
        <div class="row"><span class="pill st-normal">M&V passed</span><span class="note">Baseline: 10-of-10 similar-day method on DT meters; hub output from inverter meters; shifted load from smart-meter interval data.</span></div></section>
      <section class="card"><div class="card-h"><h3>Revenue per month, whole pilot</h3><span class="sub">₹</span></div><div class="chart-box h-300"><canvas id="st1"></canvas></div>
        <dl class="kv"><dt>DISCOM service fee</dt><dd>${inr(fee)}</dd><dt>Padosi Plus (30% of homes × ₹49)</dt><dd>${inr(plus)}</dd><dt>Dukaan Plus (60% of shops × ₹149)</dt><dd>${inr(duk)}</dd><dt>Bijli Points paid out (est.)</dt><dd>${inr(APP.k.homes * 0.55 * 12)}</dd></dl></section></div>
      <section class="card"><div class="card-h"><h3>Value to the DISCOM vs fee paid</h3><span class="sub">monthly, ₹ · the DISCOM must buy storage anyway under its Energy Storage Obligation</span></div><div class="chart-box h-260"><canvas id="st2"></canvas></div>
        <div class="src">Value = (peak shaving + shifted kWh) × (evening − midday price ÷ 88% round-trip) + shortfall kWh × (₹5.5 retail − ₹3 ÷ 88%). Monthly prices from IEX RTM FY2024-25. Excludes transformer-upgrade deferral and loss reduction, which add about ₹0.2 lakh per hub per year.</div></section>`;
    $('#st-m').onchange = e => { APP.setMonth = +e.target.value; route(); };
    mkChart($('#st1'), { type: 'bar', data: { labels: M, datasets: [{ label: 'DISCOM fee', data: M.map((_, i) => pay(i)), backgroundColor: c.brand }, { label: 'Padosi Plus', data: M.map(() => plus), backgroundColor: c.life }, { label: 'Dukaan Plus', data: M.map(() => duk), backgroundColor: c.info }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true } } } });
    mkChart($('#st2'), { type: 'bar', data: { labels: M, datasets: [{ label: 'Energy value created', data: value, backgroundColor: c.ok, stack: 'v' }, { label: 'Grid-scale storage avoided', data: M.map(() => gs), backgroundColor: alpha(c.info, .7), stack: 'v' }, { label: 'Fee paid', data: M.map((_, i) => pay(i)), backgroundColor: alpha(c.ink3, .55), stack: 'f' }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true } } } });
  }
};

PAGES.controls = {
  role: 'discom', title: 'Control panel', sub: 'Start or stop any service, per-transformer control, simulation sandbox, exceptions',
  render(el) {
    const ctl = SIM.ctl();
    const sw = [['service', 'PadosiGrid service (master)', 'Off = the feeder falls back to status-quo rotational shedding. All modules stop.', true],
      ['dr', 'Demand response & load shifting', 'Gap alerts, SMS/IVR requests and e-rickshaw charging moves.', false],
      ['lifeline', 'Lifeline Band (load-limit on smart meters)', 'Off = no caps; shortfalls are met by rotating homes off instead.', true],
      ['islanding', 'Islanding during grid loss', 'Hubs keep a 150 W survival band when the feeder trips.', true],
      ['hubs', 'Hub fleet discharge', 'Off = emergency stop of every battery inverter.', true],
      ['notifications', 'Customer notifications', 'SMS, IVR, WhatsApp and app alerts.', false],
      ['points', 'Bijli Points rewards', 'Credits for confirmed load shifts.', false]];
    el.innerHTML = `<div class="banner info">${icon('shield')}<span>Every change here is applied to the live simulation immediately and written to the audit log with your name, time and reason.</span></div>
      <div class="grid g-main-r">
        <section class="card"><div class="card-h"><h3>Services</h3><span class="sub">feeder-wide</span></div>
          <div>${sw.map(([k, t, s, crit]) => `<div class="switch-row"><div><b>${t}</b><small>${s}</small></div><span class="tog"><input type="checkbox" id="sw-${k}" ${ctl[k] ? 'checked' : ''} aria-label="${t}"><span></span></span></div>`).join('')}
          <div class="switch-row"><div><b>Lifeline cap per home</b><small>Applies to non-critical homes during shortfalls</small></div><select class="sel" id="sw-cap"><option value="150">150 W</option><option value="300">300 W</option><option value="500">500 W</option></select></div></div>
          <button class="btn danger" id="estop" style="justify-content:center">${icon('power', 16)} Emergency stop all hubs</button></section>
        <section class="card"><div class="card-h"><h3>Per-transformer control</h3><span class="sub">changes apply from the next 15-minute step</span></div><div id="ct-mx"></div></section></div>
      <div class="grid g-2">
        <section class="card"><div class="card-h"><h3>Simulation sandbox</h3><span class="sub">inject grid events to test the response</span></div>
          <div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
            <div class="field"><label for="sb-type">Event</label><select class="sel" id="sb-type"><option value="shortfall">SLDC load relief (supply cut %)</option><option value="trip">Feeder trip (upstream fault)</option><option value="emergency">Grid emergency (full shed)</option><option value="ltfault">LT fault on one transformer</option><option value="heat">Heatwave (+ cooling load)</option><option value="cloud">Cloud burst (solar drop)</option><option value="comms">Cloud link lost</option></select></div>
            <div class="field"><label for="sb-dt">Transformer</label><select class="sel" id="sb-dt">${SIM.feeder.dts.map((d, i) => `<option value="${i}">${d.id} ${esc(d.name)}</option>`).join('')}</select></div>
            <div class="field"><label for="sb-val">Intensity</label><select class="sel" id="sb-val"><option value="0.2">Low (20%)</option><option value="0.35" selected>Medium (35%)</option><option value="0.5">High (50%)</option></select></div>
            <div class="field"><label for="sb-h">Duration</label><select class="sel" id="sb-h"><option value="1">1 hour</option><option value="2" selected>2 hours</option><option value="3">3 hours</option><option value="4">4 hours</option></select></div></div>
          <div class="row"><button class="btn primary" id="sb-go">${icon('bolt', 14)} Inject event now</button><button class="btn" id="sb-ff">${icon('skip', 14)} Jump to 18:00</button><button class="btn" id="sb-rs">${icon('restart', 14)} Restart day</button></div>
          <div class="card-h"><h3>Active events</h3></div><div class="list" id="sb-list"></div></section>
        <section class="card"><div class="card-h"><h3>Consumer exceptions</h3><span class="sub">medical priority: never capped</span></div>
          <div class="field"><label for="cx-q">Search by name or consumer number</label><input class="inp" id="cx-q" placeholder="e.g. Lakshmi or 0412"></div><div id="cx-res"></div>
          <div class="card-h"><h3>Recent audit entries</h3><a class="r" href="#events" style="font-size:12px">Full log</a></div><div class="list" id="ct-audit" style="max-height:200px"></div></section></div>`;
    $('#sw-cap').value = String(ctl.lifelineW);
    sw.forEach(([k, t, s, crit]) => {
      const inp = $('#sw-' + k);
      inp.onchange = async () => {
        const turnOn = inp.checked;
        if (crit || !turnOn) {
          const r = await confirmBox({ title: `${turnOn ? 'Turn on' : 'Turn off'}: ${t}?`, body: turnOn ? 'The service resumes from the next 15-minute step.' : esc(s), okText: turnOn ? 'Turn on' : 'Turn off', danger: !turnOn, requireReason: true });
          if (!r) { inp.checked = !turnOn; return; }
          ctl[k] = turnOn; SIM.addAudit(APP.user.name, `${t} ${turnOn ? 'ON' : 'OFF'} — ${r.reason}`, turnOn ? 'ok' : 'crit');
        } else { ctl[k] = turnOn; SIM.addAudit(APP.user.name, `${t} ON`, 'ok'); }
        toast(`${t}: ${turnOn ? 'on' : 'off'}`); this.tick();
      };
    });
    $('#sw-cap').onchange = e => { ctl.lifelineW = +e.target.value; SIM.addAudit(APP.user.name, `Lifeline cap set to ${ctl.lifelineW} W`); toast(`Lifeline cap ${ctl.lifelineW} W`); };
    $('#estop').onclick = async () => {
      const r = await confirmBox({ title: 'Emergency stop all hubs?', body: 'All 10 battery inverters stop discharging and charging at once. Homes may go dark during shortfalls.', okText: 'Stop all hubs', danger: true, requireReason: true, typeWord: 'STOP' });
      if (!r) return; ctl.hubs = false; $('#sw-hubs').checked = false; SIM.addAudit(APP.user.name, `EMERGENCY STOP all hubs — ${r.reason}`, 'crit'); toast('All hubs stopped'); this.tick();
    };
    const typeSel = $('#sb-type');
    const syncSb = () => { const t = typeSel.value; $('#sb-dt').disabled = t !== 'ltfault'; $('#sb-val').disabled = !['shortfall', 'heat', 'cloud'].includes(t); };
    typeSel.onchange = syncSb; syncSb();
    $('#sb-go').onclick = () => {
      const t = typeSel.value, hrs = +$('#sb-h').value, v = +$('#sb-val').value, dt = +$('#sb-dt').value;
      const val = t === 'heat' ? 1 + v * 0.5 : v;
      const j = SIM.inject(t, { hours: hrs, value: val, dt: t === 'ltfault' ? dt : undefined });
      const label = typeSel.options[typeSel.selectedIndex].text;
      SIM.addAudit(APP.user.name, `Sandbox: ${label}${t === 'ltfault' ? ' on ' + SIM.feeder.dts[dt].id : ''} for ${hrs} h`, 'warn');
      toast(`${label} injected until ${hhmm(j.until)}`); this.tick();
    };
    $('#sb-ff').onclick = () => { if (SIM.eng.st.t >= 18 * 60) { toast('Already past 18:00. Restart the day to replay it.'); return; } SIM.fastForward(18 * 60); toast('Jumped to 18:00'); route(); };
    $('#sb-rs').onclick = async () => { const r = await confirmBox({ title: 'Restart the replay day?', body: 'The clock returns to 00:00, today’s counters reset and sandbox events are cleared.', okText: 'Restart' }); if (r) { SIM.loadReplay(SIM.replay, 0); SIM.addAudit(APP.user.name, 'Replay day restarted'); route(); } };
    const q = $('#cx-q'); q.oninput = () => this.search(q.value); this.search('Lakshmi');
    this.tick();
  },
  search(q) {
    const res = $('#cx-res'); q = (q || '').trim().toLowerCase(); if (!q) { res.innerHTML = ''; return; }
    const hits = APP.consumers.filter(x => x.name.toLowerCase().includes(q) || x.id.toLowerCase().includes(q)).slice(0, 6);
    res.innerHTML = hits.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Consumer</th><th>DT</th><th>Plan</th><th>Medical priority</th></tr></thead><tbody>${hits.map(x => `<tr><td><b>${esc(x.name)}</b><br><span class="muted mono">${x.id}</span></td><td>${x.dt}</td><td>${x.plan}</td><td><span class="tog"><input type="checkbox" data-id="${x.id}" ${SIM.exceptions.has(x.id) ? 'checked' : ''} aria-label="Medical priority for ${esc(x.name)}"><span></span></span></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No consumer matches that search.</div>';
    $$('input[data-id]', res).forEach(inp => inp.onchange = () => {
      const x = APP.consumers.find(k => k.id === inp.dataset.id); const d = SIM.feeder.dts.find(k => k.id === x.dt);
      if (inp.checked) { SIM.exceptions.add(x.id); d.crit += 0.3; SIM.addAudit(APP.user.name, `${x.name} (${x.id}) marked medical priority`, 'ok'); }
      else { SIM.exceptions.delete(x.id); d.crit = Math.max(0, d.crit - 0.3); SIM.addAudit(APP.user.name, `${x.name} (${x.id}) medical priority removed`); }
      toast('Exception list updated');
    });
  },
  tick() {
    const E = SIM.eng.st, F = SIM.feeder.dts;
    const mx = $('#ct-mx'); if (!mx) return;
    if (!mx.contains(document.activeElement)) {
      mx.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>DT</th><th>State</th><th>Hub mode</th><th>Island</th><th>Cap</th><th></th></tr></thead><tbody>
        ${F.map((d, i) => { const ctl = E.dtCtl[i]; return `<tr><td><b>${d.id}</b></td><td>${statePill(E.dts[i].state)}</td><td><select class="sel" data-k="mode" data-i="${i}" aria-label="${d.id} hub mode"><option value="auto">Auto</option><option value="hold">Hold</option><option value="charge">Charge only</option><option value="discharge">Discharge only</option><option value="offline">Offline</option></select></td>
        <td><span class="tog"><input type="checkbox" data-k="isl" data-i="${i}" ${ctl.islandPermit ? 'checked' : ''} aria-label="${d.id} island permit"><span></span></span></td>
        <td><select class="sel" data-k="cap" data-i="${i}" aria-label="${d.id} Lifeline cap"><option value="">Default</option><option value="150">150 W</option><option value="300">300 W</option><option value="500">500 W</option></select></td>
        <td><button class="btn sm ${ctl.isolated ? 'primary' : ''}" data-k="iso" data-i="${i}">${ctl.isolated ? 'Restore' : 'Isolate'}</button></td></tr>`; }).join('')}</tbody></table></div>`;
      $$('select[data-k="mode"]', mx).forEach(s => { const i = +s.dataset.i; s.value = E.dtCtl[i].hubMode; s.onchange = () => { E.dtCtl[i].hubMode = s.value; SIM.addAudit(APP.user.name, `${F[i].id} hub mode → ${s.value}`, s.value === 'offline' ? 'warn' : 'info'); toast(`${F[i].id} hub: ${s.value}`); s.blur(); }; });
      $$('select[data-k="cap"]', mx).forEach(s => { const i = +s.dataset.i; s.value = E.dtCtl[i].capOverride ? String(E.dtCtl[i].capOverride) : ''; s.onchange = () => { E.dtCtl[i].capOverride = s.value ? +s.value : null; SIM.addAudit(APP.user.name, `${F[i].id} Lifeline cap → ${s.value || 'default'}`); toast(`${F[i].id} cap updated`); s.blur(); }; });
      $$('input[data-k="isl"]', mx).forEach(s => { const i = +s.dataset.i; s.onchange = () => { E.dtCtl[i].islandPermit = s.checked; SIM.addAudit(APP.user.name, `${F[i].id} island permit ${s.checked ? 'granted' : 'withdrawn'}`); toast(`${F[i].id} island permit ${s.checked ? 'on' : 'off'}`); s.blur(); }; });
      $$('button[data-k="iso"]', mx).forEach(b => { const i = +b.dataset.i; b.onclick = async () => {
        const ctl = E.dtCtl[i];
        if (!ctl.isolated) { const r = await confirmBox({ title: `Isolate ${F[i].id} ${F[i].name}?`, body: `${F[i].hh} homes lose supply until restored.`, okText: 'Isolate', danger: true, requireReason: true }); if (!r) return; ctl.isolated = true; SIM.addAudit(APP.user.name, `${F[i].id} isolated — ${r.reason}`, 'crit'); }
        else { ctl.isolated = false; SIM.addAudit(APP.user.name, `${F[i].id} restored`, 'ok'); }
        toast(`${F[i].id} ${ctl.isolated ? 'isolated' : 'restored'}`); this.tick(); }; });
    }
    const t = E.t; const act = SIM.inj.filter(j => j.until > t);
    $('#sb-list').innerHTML = act.length ? act.map(j => `<div class="item"><span class="pill sev-warning">${j.type}</span><span>${j.dt != null ? F[j.dt].id + ' · ' : ''}${hhmm(j.from)}–${hhmm(j.until)}${j.value ? ' · ' + (j.type === 'heat' ? '+' + Math.round((j.value - 1) * 100) + '% load' : Math.round(j.value * 100) + '%') : ''}</span><button class="btn sm" data-clr="${j.id}">Clear</button></div>`).join('') : '<div class="empty">No sandbox events running.</div>';
    $$('[data-clr]').forEach(b => b.onclick = () => { SIM.clearInjection(b.dataset.clr); SIM.addAudit(APP.user.name, 'Sandbox event cleared'); this.tick(); });
    $('#ct-audit').innerHTML = SIM.audit.slice(0, 10).map(a => `<div class="item"><span class="t">D${a.day} ${hhmm(a.t)}</span><span>${esc(a.msg)}</span><span class="muted" style="font-size:11px">${esc(a.who)}</span></div>`).join('') || '<div class="empty">No changes yet.</div>';
    ['service', 'dr', 'lifeline', 'islanding', 'hubs', 'notifications', 'points'].forEach(k => { const i = $('#sw-' + k); if (i && document.activeElement !== i) i.checked = !!SIM.ctl()[k]; });
  }
};

PAGES.events = {
  role: 'discom', title: 'Alarms & audit', sub: 'Live alarms, state changes and every operator action',
  render(el) {
    el.innerHTML = `<div class="grid g-2"><section class="card"><div class="card-h"><h3>Active alarms</h3><div class="r"><button class="btn sm" id="ev-ack">Acknowledge all</button></div></div><div id="ev-al"></div></section>
      <section class="card"><div class="card-h"><h3>Audit log</h3><span class="sub">who changed what, and why</span></div><div class="list" id="ev-au" style="max-height:340px"></div></section></div>
      <section class="card"><div class="card-h"><h3>Network events</h3><div class="r"><select class="sel" id="ev-f" aria-label="Filter events"><option value="">All states</option><option value="outage">Dark</option><option value="lifeline">Lifeline</option><option value="island">Island</option><option value="charging">Charging</option><option value="peak-shave">Peak shave</option><option value="support">Hub support</option></select></div></div><div id="ev-log"></div></section>`;
    $('#ev-ack').onclick = () => { SIM.eng.st.alarms.forEach(a => SIM.acked.add(a.code + a.dt)); SIM.addAudit(APP.user.name, 'Acknowledged all alarms'); this.tick(); updateTopbar(); };
    $('#ev-f').onchange = () => this.tick();
    this.tick();
  },
  tick() {
    const al = SIM.eng.st.alarms;
    $('#ev-al').innerHTML = al.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Severity</th><th>Code</th><th>Message</th><th>Status</th></tr></thead><tbody>${al.map(a => `<tr><td><span class="pill sev-${a.sev}">${a.sev}</span></td><td class="mono">${a.code}</td><td>${esc(a.msg)}</td><td>${SIM.acked.has(a.code + a.dt) ? 'Acknowledged' : '<b>New</b>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No active alarms.</div>';
    $('#ev-au').innerHTML = SIM.audit.map(a => `<div class="item"><span class="t">D${a.day} ${hhmm(a.t)}</span><span>${esc(a.msg)}</span><span class="pill ${a.kind === 'crit' ? 'sev-critical' : a.kind === 'warn' ? 'sev-warning' : a.kind === 'ok' ? 'st-normal' : 'plain'}">${esc(a.who)}</span></div>`).join('') || '<div class="empty">No entries yet.</div>';
    const f = $('#ev-f').value; const ev = SIM.eng.st.events.filter(e => !f || e.kind === f).slice(0, 80);
    $('#ev-log').innerHTML = ev.length ? `<div class="tbl-wrap" style="max-height:360px;overflow-y:auto"><table class="tbl"><thead><tr><th>Time</th><th>State</th><th>Detail</th></tr></thead><tbody>${ev.map(e => `<tr><td class="mono">D${e.day + 1} ${hhmm(e.t)}</td><td>${statePill(e.kind)}</td><td>${esc(e.msg)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No events yet for this filter.</div>';
  }
};
