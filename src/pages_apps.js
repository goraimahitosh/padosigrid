/* Household app, Urja Sakhi field app and the ward transparency board */
'use strict';
const PERSONAS = {
  lakshmi: { key: 'lakshmi', name: 'Lakshmi K.', id: 'APEPDCL-F07-04-0412', dt: 3, seed: 412, kind: 'home', blurb: 'Home tailor · 2 children · prepaid smart meter' },
  ravi: { key: 'ravi', name: 'Ravi’s Kirana', id: 'APEPDCL-F07-05-0088', dt: 4, seed: 88, kind: 'shop', blurb: 'Grocery shop · freezer · Dukaan Plus' }
};
const TE = { 'Full power': 'పూర్తి విద్యుత్', 'Lifeline mode': 'లైఫ్‌లైన్ మోడ్', 'Power cut': 'విద్యుత్ కోత', 'Island backup': 'హబ్ బ్యాకప్', Home: 'హోమ్', Usage: 'వినియోగం', Rewards: 'రివార్డులు', Alerts: 'హెచ్చరికలు', More: 'మరిన్ని' };
const tr = s => SIM.household.lang === 'te' && TE[s] ? TE[s] : s;
function persona() { return PERSONAS[APP.persona || 'lakshmi']; }
function appliances(p, min) {
  const h = Math.floor(min / 60), m = min % 60, on = (a, b) => min >= a * 60 && min < b * 60;
  if (p.kind === 'shop') return [
    { k: 'freezer', n: 'Freezer', ic: 'fridge', w: 160, ess: true, on: true },
    { k: 'lights', n: 'Lights', ic: 'bulb', w: 40, ess: true, on: on(6, 23) },
    { k: 'fan', n: 'Fan', ic: 'fan', w: 30, ess: true, on: on(8, 22) },
    { k: 'pos', n: 'Billing & UPI', ic: 'mobile', w: 25, ess: true, on: on(7, 22) },
    { k: 'cooler', n: 'Drinks cooler', ic: 'fridge', w: 180, ess: false, on: on(9, 22) },
    { k: 'grinder', n: 'Flour mill', ic: 'scissors', w: 750, ess: false, on: on(17, 18) || (SIM.household.accepted && on(12, 13)) }];
  const motorOn = SIM.household.accepted ? (min >= 12 * 60 && min < 12 * 60 + 30) : (min >= 6 * 60 && min < 6 * 60 + 30);
  return [
    { k: 'fridge', n: 'Fridge', ic: 'fridge', w: 90, ess: true, on: true },
    { k: 'lights', n: 'Lights', ic: 'bulb', w: 36, ess: true, on: on(18, 23) || on(5, 6) },
    { k: 'fans', n: 'Fans ×2', ic: 'fan', w: 60, ess: true, on: true },
    { k: 'phone', n: 'Phone', ic: 'mobile', w: 10, ess: true, on: true },
    { k: 'sewing', n: 'Sewing machine', ic: 'scissors', w: 90, ess: true, on: on(10, 13) || on(17, 21) },
    { k: 'tv', n: 'TV', ic: 'tv', w: 70, ess: false, on: on(19, 22) },
    { k: 'iron', n: 'Iron', ic: 'iron', w: 1000, ess: false, on: (min >= 7 * 60 && min < 7 * 60 + 30) || (min >= 19 * 60 + 30 && min < 20 * 60) },
    { k: 'motor', n: 'Water motor', ic: 'drop', w: 750, ess: false, on: motorOn }];
}
function homeStatus(p, k) {
  // k = series index (15-min step) or undefined for "now"
  const S = SIM.series; const now = k == null;
  const idx = now ? S.dt.length - 1 : k; const rec = idx >= 0 && S.dt[idx] ? S.dt[idx][p.dt] : null;
  const min = now ? Math.max(0, SIM.eng.st.t - 15) : k * 15; const h = Math.floor(min / 60);
  if (!rec) return { mode: 'normal', cap: null, min };
  const r = ((p.seed * 9301 + h * 49297 + SIM.day * 7) % 233280) / 233280;
  const exempt = SIM.exceptions.has(p.id);
  let mode = 'normal';
  if (rec.st === 'outage' || rec.st === 'maintenance' || (rec.o > 0 && r < rec.o && !exempt)) mode = 'outage';
  else if (rec.st === 'island') mode = exempt ? 'normal' : 'island';
  else if (rec.st === 'lifeline' && !exempt) mode = 'lifeline';
  const plus = p.kind === 'shop' || SIM.household.plus;
  const cap = mode === 'island' ? 150 : mode === 'lifeline' ? (plus ? 500 : SIM.ctl().lifelineW) : null;
  return { mode, cap, min };
}
function allocate(p, st) {
  const list = appliances(p, st.min).map(a => Object.assign({}, a, { state: a.on ? 'on' : 'idle' }));
  if (st.mode === 'outage') list.forEach(a => { if (a.on) a.state = 'off'; });
  else if (st.cap) {
    let used = 0;
    list.filter(a => a.on).sort((a, b) => (b.ess - a.ess) || (a.w - b.w)).forEach(a => { if (a.ess && used + a.w <= st.cap) { used += a.w; } else if (!a.ess && used + a.w <= st.cap) { used += a.w; } else a.state = 'paused'; });
  }
  const load = list.filter(a => a.state === 'on').reduce((s, a) => s + a.w, 0);
  return { list, load };
}
function phoneShell(inner, active, navItems) {
  return `<div class="phone"><div class="phone-scr">
    <div class="phone-status"><span>${hhmm(SIM.eng.st.t)}</span><span>4G ▮▮▮ 82%</span></div>
    <div class="phone-body" id="ph-body">${inner}</div>
    <nav class="phone-nav" style="grid-template-columns:repeat(${navItems.length},1fr)">${navItems.map(([k, l, ic]) => `<button data-go="${k}" class="${k === active ? 'on' : ''}">${icon(ic, 20)}<span>${l}</span></button>`).join('')}</nav></div></div>`;
}
const HH_NAV = () => [['home', tr('Home'), 'home'], ['usage', tr('Usage'), 'chart'], ['rewards', tr('Rewards'), 'gift'], ['alerts', tr('Alerts'), 'bell'], ['more', tr('More'), 'menu']];
function householdSide() {
  const p = persona(), d = SIM.feeder.dts[p.dt], s = SIM.eng.st.dts[p.dt];
  return `<section class="card"><div class="card-h"><h3>Whose phone is this?</h3></div>
      <div class="seg" id="hh-persona">${Object.values(PERSONAS).map(x => `<button data-p="${x.key}" class="${x.key === p.key ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
      <p class="muted" style="margin:0;font-size:12.5px">${esc(p.blurb)} · consumer <span class="mono">${p.id}</span></p></section>
    <section class="card"><div class="card-h"><h3>What the grid is doing right now</h3>${statePill(s.state)}</div>
      <dl class="kv"><dt>Transformer</dt><dd>${d.id} ${esc(d.name)}</dd><dt>Supply shortfall on feeder</dt><dd>${pct(SIM.eng.st.feeder.delta)}</dd><dt>Neighbourhood hub</dt><dd>${pct(s.soc / d.hubKWh)} charged · ${s.batt > 0.3 ? 'supplying ' + fmt(s.batt, 1) + ' kW' : s.batt < -0.3 ? 'charging' : 'idle'}</dd><dt>Homes on this DT dark / Lifeline</dt><dd>${fmt(s.outFrac * d.hh)} / ${fmt(s.lifeFrac * d.hh)}</dd><dt>Without PadosiGrid</dt><dd>${SIM.base.st.dts[p.dt].outFrac > 0 ? 'this whole street would be dark' : 'powered'}</dd></dl>
      <div class="note">The phone mirrors the live simulation. Use the clock controls at the top, or open the DISCOM control centre and inject a shortfall to see the app react.</div></section>
    <section class="card"><div class="card-h"><h3>Design notes</h3></div><ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6">
      <li>Lifeline never switches a home off: it pauses heavy appliances so lights, fans, phone and fridge keep running.</li>
      <li>Feature-phone homes get the same alerts by SMS and IVR voice call in Telugu.</li>
      <li>Rewards are credited to the prepaid meter wallet, so no bank account is needed.</li></ul></section>`;
}
function bindPhone(root, after) {
  $$('[data-go]', root).forEach(b => b.onclick = () => go(b.dataset.go));
  $$('#hh-persona button', root).forEach(b => b.onclick = () => { APP.persona = b.dataset.p; route(); });
  after && after();
}

function hhHome() {
  const p = persona(), st = homeStatus(p), al = allocate(p, st);
  const label = { normal: 'Full power', lifeline: 'Lifeline mode', outage: 'Power cut', island: 'Island backup' }[st.mode];
  const sub = st.mode === 'normal' ? 'All appliances can run.' : st.mode === 'lifeline' ? `Up to ${st.cap} W until the gap ends. Heavy appliances are paused.` : st.mode === 'island' ? 'Grid is down. The neighbourhood hub keeps essentials on (150 W).' : 'Your street is in a short rotation. Power returns within the hour.';
  const dr = SIM.drEvent; const end = dr ? hhmm(dr.to * 60) : '--';
  const ring = Math.min(1, st.cap ? al.load / st.cap : al.load / 1500);
  return `<div class="app-head"><div><div class="muted" style="font-size:12px">${esc(p.name)} · ${SIM.feeder.dts[p.dt].id}</div><h2>${p.kind === 'shop' ? 'My shop' : 'My home'}</h2></div><span class="pill ${p.kind === 'shop' || SIM.household.plus ? 'st-charging' : 'plain'}">${p.kind === 'shop' ? 'Dukaan Plus' : SIM.household.plus ? 'Padosi Plus' : 'Lifeline (free)'}</span></div>
    <div class="status-hero ${st.mode}">
      <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="54" fill="none" stroke="var(--surface)" stroke-width="12"/><circle cx="66" cy="66" r="54" fill="none" stroke="${st.mode === 'normal' ? 'var(--ok)' : st.mode === 'lifeline' ? 'var(--life)' : st.mode === 'island' ? 'var(--island)' : 'var(--crit)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(ring * 339).toFixed(1)} 339" transform="rotate(-90 66 66)"/><text x="66" y="62" text-anchor="middle" style="font:600 22px var(--f-mono);fill:var(--ink)">${al.load} W</text><text x="66" y="82" text-anchor="middle" style="font:11px var(--f-sans);fill:var(--ink-3)">${st.cap ? 'of ' + st.cap + ' W' : 'using now'}</text></svg>
      <h3>${tr(label)}</h3><span style="font-size:12.5px">${sub}</span>
      ${st.mode === 'lifeline' || st.mode === 'outage' ? `<span class="pill plain">Expected full power by ${end}</span>` : ''}</div>
    <div class="appl">${al.list.map(a => `<div class="${a.state === 'off' || a.state === 'idle' ? 'off' : a.state === 'paused' ? 'paused' : ''}">${icon(a.ic, 20)}<span>${esc(a.n)}</span><b style="font-size:10px;color:${a.state === 'paused' ? 'var(--life)' : a.state === 'on' ? 'var(--ok)' : 'var(--ink-3)'}">${a.state === 'on' ? a.w + ' W' : a.state}</b></div>`).join('')}</div>
    ${dr && dr.status === 'approved' && SIM.eng.st.t < dr.from * 60 ? `<div class="mini-card" style="border-color:var(--life)"><h4>${icon('forecast', 14)} Low solar expected ${hhmm(dr.from * 60)}–${end}</h4><span style="font-size:12.5px">${p.kind === 'shop' ? 'Run the flour mill between 11 AM and 3 PM.' : 'Run the water motor and washing between 11 AM and 3 PM. It is 20% cheaper then.'}</span>
      ${SIM.household.accepted ? '<span class="pill st-normal">You confirmed · +10 points</span>' : '<button class="btn primary sm" id="hh-accept" style="align-self:flex-start">Yes, I will shift (+10 points)</button>'}</div>` : ''}
    <div class="mini-card"><div class="between"><h4>Prepaid balance</h4><b class="mono">₹${fmt(286 - Math.floor(SIM.eng.st.t / 180))}</b></div><span class="muted" style="font-size:12px">About 9 days left at your usage · solar-hour rate ₹4.40, evening ₹6.60</span></div>`;
}
function bindHome() {
  const b = $('#hh-accept'); if (b) b.onclick = () => { SIM.household.accepted = true; if (SIM.ctl().points) SIM.household.points += 10; SIM.addAudit(persona().name, 'Confirmed gap alert: will shift motor to midday', 'ok'); toast('Thanks! 10 Bijli Points added'); route(); };
}
function hhUsage() {
  const p = persona(); let kwh = 0, sol = 0;
  for (let k = 0; k < SIM.series.dt.length; k++) { const st = homeStatus(p, k); const l = allocate(p, st).load; kwh += l * 0.25 / 1000; if (k >= 40 && k < 64) sol += l * 0.25 / 1000; }
  return `<div class="app-head"><h2>${tr('Usage')}</h2><span class="muted" style="font-size:12px">today so far</span></div>
    <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px"><div class="mini-card"><span class="muted" style="font-size:11.5px">Energy today</span><b class="mono" style="font-size:20px">${kwh.toFixed(2)} kWh</b></div><div class="mini-card"><span class="muted" style="font-size:11.5px">In cheap solar hours</span><b class="mono" style="font-size:20px">${kwh ? Math.round(sol / kwh * 100) : 0}%</b></div></div>
    <div class="mini-card"><h4>Power at ${p.kind === 'shop' ? 'the shop' : 'home'}, watts</h4><div class="chart-box" style="height:170px"><canvas id="hh-c"></canvas></div><div class="legend-row"><span><i style="background:var(--brand)"></i>Used</span><span><i style="background:var(--life)"></i>Lifeline limit</span></div></div>
    <div class="mini-card"><h4>This month</h4><dl class="kv"><dt>Units</dt><dd>${p.kind === 'shop' ? '212' : '96'} kWh</dd><dt>Bill so far</dt><dd>₹${p.kind === 'shop' ? '1,342' : '512'}</dd><dt>Saved with solar-hour use</dt><dd>₹${p.kind === 'shop' ? '96' : '41'}</dd><dt>Hours on Lifeline</dt><dd>${fmt(SIM.eng.st.acc.perDt[p.dt].lifeH, 1)} h today</dd></dl></div>`;
}
function bindUsage() {
  const p = persona(), c = C(); const used = [], cap = [];
  for (let k = 0; k < 96; k++) { if (k < SIM.series.dt.length) { const st = homeStatus(p, k); used.push(allocate(p, st).load); cap.push(st.cap); } else { used.push(null); cap.push(null); } }
  mkChart($('#hh-c'), { type: 'line', data: { labels: XT, datasets: [{ data: used, borderColor: c.brand, backgroundColor: alpha(c.brand, .15), fill: true, pointRadius: 0, stepped: true }, { data: cap, borderColor: c.life, borderDash: [4, 3], pointRadius: 0, stepped: true }] }, options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 5, maxRotation: 0 }, grid: { display: false } }, y: { min: 0 } } } });
}
function hhRewards() {
  const pts = SIM.household.points;
  return `<div class="app-head"><h2>${tr('Rewards')}</h2></div>
    <div class="status-hero normal"><span class="muted" style="font-size:12px">Bijli Points</span><b class="mono" style="font-size:36px">${pts}</b><span style="font-size:12.5px">= ₹${(pts / 10).toFixed(0)} credit on your prepaid meter</span>
      <button class="btn primary sm" id="hh-redeem" ${pts < 100 ? 'disabled' : ''}>Redeem 100 points for ₹10</button></div>
    <div class="mini-card"><h4>How to earn</h4><dl class="kv"><dt>Confirm a gap alert</dt><dd>+10</dd><dt>Shift motor / washing to 11–3</dt><dd>+5 per day</dd><dt>Stay under Lifeline without override</dt><dd>+5</dd><dt>Refer a neighbour</dt><dd>+50</dd></dl></div>
    <div class="mini-card"><h4>Recent</h4><dl class="kv">${SIM.household.accepted ? '<dt>Today · confirmed gap alert</dt><dd>+10</dd>' : ''}<dt>Yesterday · motor at 12:10</dt><dd>+5</dd><dt>12 Nov · confirmed gap alert</dt><dd>+10</dd><dt>10 Nov · redeemed</dt><dd>−100</dd></dl></div>
    <div class="mini-card"><h4>Ward leaderboard</h4><span class="muted" style="font-size:12px">Gandhi Nagar is 2nd of 10 streets for shifting this month. Top street gets a free LED streetlight upgrade.</span></div>`;
}
function bindRewards() { const b = $('#hh-redeem'); if (b) b.onclick = () => { SIM.household.points -= 100; SIM.addAudit(persona().name, 'Redeemed 100 Bijli Points for ₹10 meter credit', 'ok'); toast('₹10 added to your prepaid balance'); route(); }; }
function hhAlerts() {
  const n = SIM.ctl().notifications ? SIM.notifications : [];
  const past = [{ t: 'Yesterday 21:40', x: 'Full power restored on your street. Thank you for keeping usage low.' }, { t: 'Yesterday 18:32', x: 'Lifeline mode ON until about 21:30. Lights, fans and fridge stay on.' }, { t: '17 Nov', x: 'Your bill for October: ₹498. You saved ₹38 using solar hours.' }];
  return `<div class="app-head"><h2>${tr('Alerts')}</h2>${!SIM.ctl().notifications ? '<span class="pill sev-warning">paused by DISCOM</span>' : ''}</div>
    ${n.map(a => `<div class="msg"><span>${icon(a.kind === 'alert' ? 'forecast' : 'info')}</span><div><div class="t">Today ${hhmm(a.t)}</div>${esc(a.text)}</div></div>`).join('')}
    ${past.map(a => `<div class="msg"><span>${icon('message')}</span><div><div class="t">${a.t}</div>${esc(a.x)}</div></div>`).join('')}`;
}
function hhMore() {
  const H = SIM.household, p = persona();
  return `<div class="app-head"><h2>${tr('More')}</h2></div>
    <div class="mini-card"><h4>My plan</h4>
      <label class="between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><b>Lifeline</b><br><span class="muted" style="font-size:12px">300 W during gaps · free for every home</span></span><input type="radio" name="plan" value="life" ${!H.plus ? 'checked' : ''} ${p.kind === 'shop' ? 'disabled' : ''}></label>
      <label class="between" style="padding:6px 0"><span><b>Padosi Plus · ₹49/month</b><br><span class="muted" style="font-size:12px">500 W during gaps · TV or a second fan keeps running</span></span><input type="radio" name="plan" value="plus" ${H.plus ? 'checked' : ''} ${p.kind === 'shop' ? 'disabled' : ''}></label>
      ${p.kind === 'shop' ? '<span class="note">Shops are on Dukaan Plus (₹149/month, 500 W).</span>' : ''}</div>
    <div class="mini-card"><h4>Report a problem</h4>
      <div class="field"><label for="hh-issue">What happened?</label><select class="sel" id="hh-issue"><option>No power at my home</option><option>Low voltage / dim lights</option><option>Appliance paused for too long</option><option>Wrong bill or points</option><option>Medical need: please don’t cap my power</option></select></div>
      <div class="field"><label for="hh-note">Details (optional)</label><textarea class="inp" id="hh-note" rows="2"></textarea></div>
      <button class="btn primary sm" id="hh-report" style="align-self:flex-start">Send to Urja Sakhi</button>
      ${H.reported.length ? `<span class="note">Sent: ${H.reported.map(r => esc(r)).join(', ')}</span>` : ''}</div>
    <div class="mini-card"><h4>Language</h4><div class="seg" id="hh-lang"><button data-l="en" class="${H.lang === 'en' ? 'on' : ''}">English</button><button data-l="te" class="${H.lang === 'te' ? 'on' : ''}">తెలుగు</button></div></div>
    <div class="mini-card"><h4>Help</h4><span style="font-size:12.5px">Urja Sakhi Padma · <span class="mono">98480 22104</span><br>APEPDCL toll-free · <span class="mono">1912</span></span></div>`;
}
function bindMore() {
  const p = persona();
  $$('input[name="plan"]').forEach(r => r.onchange = () => { SIM.household.plus = r.value === 'plus'; SIM.addAudit(p.name, SIM.household.plus ? 'Upgraded to Padosi Plus (₹49/month)' : 'Moved back to Lifeline (free)', 'ok'); toast(SIM.household.plus ? 'Padosi Plus active from today' : 'Back on Lifeline'); route(); });
  $('#hh-report').onclick = () => {
    const issue = $('#hh-issue').value, note = $('#hh-note').value.trim();
    SIM.household.reported.push(issue);
    SIM.addTicket({ kind: 'complaint', dt: p.dt, title: `${issue} — ${p.name}`, detail: (note || 'Reported from the household app') + ` · consumer ${p.id}`, pri: issue.startsWith('No power') || issue.startsWith('Medical') ? 'P1' : 'P2', consumer: p.id });
    toast('Sent. Padma (Urja Sakhi) will call you back.'); route();
  };
  $$('#hh-lang button').forEach(b => b.onclick = () => { SIM.household.lang = b.dataset.l; route(); });
}
function householdPage(key, title, builder, binder, live) {
  PAGES[key] = {
    role: 'household', title, sub: 'Phone app for homes and shops on the pilot feeder', navLabel: title, icon: { home: 'home', usage: 'chart', rewards: 'gift', alerts: 'bell', more: 'menu' }[key],
    render(el) {
      el.innerHTML = `<div class="app-stage">${phoneShell(builder(), key, HH_NAV())}<div class="app-side" id="hh-side">${householdSide()}</div></div>`;
      bindPhone(el, binder); this.last = SIM.eng.st.t;
    },
    tick() {
      const body = $('#ph-body'); if (!body) return;
      const st = $('.phone-status span'); if (st) st.textContent = hhmm(SIM.eng.st.t);
      if (live && !body.contains(document.activeElement)) { body.innerHTML = builder(); binder && binder(); $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); }
      const side = $('#hh-side'); if (side && !side.contains(document.activeElement)) { side.innerHTML = householdSide(); $$('#hh-persona button').forEach(b => b.onclick = () => { APP.persona = b.dataset.p; route(); }); }
    }
  };
}
householdPage('home', 'Home', hhHome, bindHome, true);
householdPage('usage', 'Usage', hhUsage, null, false);
PAGES.usage.render = function (el) { el.innerHTML = `<div class="app-stage">${phoneShell(hhUsage(), 'usage', HH_NAV())}<div class="app-side" id="hh-side">${householdSide()}</div></div>`; bindPhone(el, bindUsage); };
householdPage('rewards', 'Rewards', hhRewards, bindRewards, false);
householdPage('alerts', 'Alerts', hhAlerts, null, true);
householdPage('more', 'More', hhMore, bindMore, false);

// ---------------- Urja Sakhi field app ----------------
const FIELD_NAV = [['field', 'Tasks', 'clipboard'], ['hubs', 'Hubs', 'battery'], ['onboard', 'Enrol', 'userplus']];
function fieldSide() {
  const open = SIM.tickets.filter(t => t.status !== 'resolved');
  return `<section class="card"><div class="card-h"><h3>Padma’s day</h3><span class="pill plain">${open.length} open</span></div>
    <dl class="kv"><dt>Area</dt><dd>Pendurthi F-07, 10 hubs</dd><dt>Stipend</dt><dd>₹8,000 / month</dd><dt>Commission this month</dt><dd>₹1,240 (31 Plus sign-ups)</dd><dt>Response target</dt><dd>alarm to site ≤ 2 h</dd><dt>Daily checks done</dt><dd>${APP.checks ? APP.checks.size : 0} / 10</dd></dl>
    <div class="note">Fault tickets appear here the moment a transformer meter sends a last-gasp alarm. Resolving an LT-fault ticket restores supply in the simulation. Try it: inject an LT fault from the DISCOM control panel.</div></section>
    <section class="card"><div class="card-h"><h3>Safety rules</h3></div><ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6"><li>Sakhis never open a battery enclosure; they read the panel, clean filters and report.</li><li>Line work needs a DISCOM permit and the LT isolator locked open.</li><li>Any smoke, smell or temperature above 50 °C: call 1912 and keep people 10 m away.</li></ul></section>`;
}
function fieldPage(key, title, builder, binder) {
  PAGES[key] = {
    role: 'sakhi', title, sub: 'Urja Sakhi field app · first-line operations', navLabel: title, icon: { field: 'clipboard', hubs: 'battery', onboard: 'userplus' }[key],
    render(el) { el.innerHTML = `<div class="app-stage">${phoneShell(builder(), key, FIELD_NAV)}<div class="app-side" id="fs-side">${fieldSide()}</div></div>`; bindPhone(el, binder); },
    tick() {
      const st = $('.phone-status span'); if (st) st.textContent = hhmm(SIM.eng.st.t);
      const body = $('#ph-body'); if (key !== 'onboard' && body && !body.contains(document.activeElement)) { body.innerHTML = builder(); binder && binder(); }
      const side = $('#fs-side'); if (side) side.innerHTML = fieldSide();
    }
  };
}
function fTasks() {
  const T = SIM.tickets; const open = T.filter(t => t.status !== 'resolved'), done = T.filter(t => t.status === 'resolved');
  const card = t => `<div class="mini-card" style="border-color:${t.pri === 'P1' ? 'var(--crit)' : 'var(--line)'}"><div class="between"><span class="pill ${t.pri === 'P1' ? 'sev-critical' : t.pri === 'P2' ? 'sev-warning' : 'sev-info'}">${t.pri}</span><span class="mono muted" style="font-size:11px">${t.id} · ${hhmm(t.created)}</span></div>
      <h4>${esc(t.title)}</h4><span style="font-size:12.5px">${esc(t.detail)}</span>
      ${t.status === 'open' ? `<button class="btn sm primary" data-start="${t.id}" style="align-self:flex-start">Start · I’m on the way</button>` : t.status === 'in progress' ? `<div class="stack" style="gap:4px;font-size:12.5px">${(t.kind === 'fault' ? ['LT isolator locked open', 'Fuse / service main checked', 'DISCOM lineman confirmed restore'] : t.kind === 'temp' ? ['Enclosure fan running', 'Air filter cleaned', 'Temperature falling'] : ['Called the customer', 'Issue checked on site', 'Customer satisfied']).map((x, i) => `<label class="row" style="gap:6px"><input type="checkbox" data-ck="${t.id}" id="ck-${t.id}-${i}"> ${x}</label>`).join('')}</div><button class="btn sm primary" data-done="${t.id}" disabled style="align-self:flex-start">Mark resolved</button>` : ''}</div>`;
  return `<div class="app-head"><h2>Tasks</h2><span class="pill plain">${open.length} open</span></div>
    ${open.length ? open.map(card).join('') : '<div class="empty">No open tickets. Next: daily hub checks.</div>'}
    ${done.length ? `<div class="muted" style="font-size:12px">Resolved today</div>${done.map(t => `<div class="msg"><span>${icon('check')}</span><div><b>${t.id}</b> ${esc(t.title)}<div class="t">resolved ${hhmm(t.resolved)}</div></div></div>`).join('')}` : ''}`;
}
function bindTasks() {
  $$('[data-start]').forEach(b => b.onclick = () => { const t = SIM.tickets.find(x => x.id === b.dataset.start); t.status = 'in progress'; SIM.addAudit('Padma (Urja Sakhi)', `${t.id} accepted, travelling to site`, 'info'); route(); });
  $$('[data-ck]').forEach(c => c.onchange = () => { const id = c.dataset.ck; const all = $$(`[data-ck="${id}"]`); $(`[data-done="${id}"]`).disabled = !all.every(x => x.checked); });
  $$('[data-done]').forEach(b => b.onclick = () => {
    const t = SIM.tickets.find(x => x.id === b.dataset.done); t.status = 'resolved'; t.resolved = SIM.eng.st.t;
    if (t.kind === 'fault') { SIM.inj.filter(j => j.type === 'ltfault' && j.dt === t.dt).forEach(j => SIM.clearInjection(j.id)); }
    SIM.addAudit('Padma (Urja Sakhi)', `${t.id} resolved${t.kind === 'fault' ? ': supply restored to ' + SIM.feeder.dts[t.dt].id : ''}`, 'ok');
    toast(`${t.id} resolved`); route();
  });
}
function fHubs() {
  APP.checks = APP.checks || new Set(); const E = SIM.eng.st;
  return `<div class="app-head"><h2>Hubs</h2><span class="muted" style="font-size:12px">daily checks ${APP.checks.size}/10</span></div>
    ${SIM.feeder.dts.map((d, i) => { const s = E.dts[i]; return `<div class="mini-card"><div class="between"><h4>PH-${d.id.slice(3)} · ${esc(d.name)}</h4>${statePill(s.state)}</div>
      <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:6px;font-size:12px"><span>${icon('battery', 13)} ${pct(s.soc / d.hubKWh)}</span><span style="color:${s.temp > 42 ? 'var(--warn)' : 'inherit'}">${icon('thermo', 13)} ${s.temp.toFixed(1)}°C</span><span>${icon('activity', 13)} ${fmt(s.batt, 1)} kW</span></div>
      ${APP.checks.has(i) ? '<span class="pill st-normal">Daily check logged</span>' : `<button class="btn sm" data-chk="${i}" style="align-self:flex-start">${icon('clipboard', 13)} Log daily check</button>`}</div>`; }).join('')}`;
}
function bindHubs() { $$('[data-chk]').forEach(b => b.onclick = () => { const i = +b.dataset.chk; APP.checks.add(i); SIM.addAudit('Padma (Urja Sakhi)', `Daily check logged for PH-${SIM.feeder.dts[i].id.slice(3)}: panel OK, filter clean, no alarms`, 'ok'); toast('Check logged'); route(); }); }
function fOnboard() {
  return `<div class="app-head"><h2>Enrol a home</h2></div>
    <form id="ob" class="stack" novalidate>
      <div class="field"><label for="ob-name">Name of account holder</label><input class="inp" id="ob-name" required></div>
      <div class="field"><label for="ob-no">Consumer number (on the bill)</label><input class="inp mono" id="ob-no" placeholder="e.g. 0599" inputmode="numeric" required></div>
      <div class="field"><label for="ob-dt">Transformer</label><select class="sel" id="ob-dt">${SIM.feeder.dts.map(d => `<option value="${d.id}">${d.id} ${esc(d.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="ob-ph">Phone type</label><select class="sel" id="ob-ph"><option>Smartphone (app + WhatsApp)</option><option>Feature phone (SMS + IVR)</option><option>No phone (neighbour / ward board)</option></select></div>
      <div class="field"><label for="ob-plan">Plan</label><select class="sel" id="ob-plan"><option value="Lifeline">Lifeline (free)</option><option value="Padosi Plus">Padosi Plus (₹49)</option><option value="Dukaan Plus">Dukaan Plus (₹149, shops)</option></select></div>
      <label class="row" style="gap:6px;font-size:12.5px"><input type="checkbox" id="ob-c1"> Consent to Lifeline load-limit during gaps (explained in Telugu)</label>
      <label class="row" style="gap:6px;font-size:12.5px"><input type="checkbox" id="ob-c2"> Consent to share meter data with PadosiGrid (DPDP Act 2023)</label>
      <label class="row" style="gap:6px;font-size:12.5px"><input type="checkbox" id="ob-med"> Medical device at home (never capped)</label>
      <div id="ob-err" class="note" style="color:var(--crit)"></div>
      <button class="btn primary" type="submit">Enrol household</button></form>`;
}
function bindOnboard() {
  $('#ob').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#ob-name').value.trim(), no = $('#ob-no').value.trim();
    if (name.length < 2 || !/^\d{3,5}$/.test(no)) { $('#ob-err').textContent = 'Enter the account holder’s name and a 3–5 digit consumer number.'; return; }
    if (!$('#ob-c1').checked || !$('#ob-c2').checked) { $('#ob-err').textContent = 'Both consents are needed before enrolment. Read them out in Telugu and tick when agreed.'; return; }
    const dt = $('#ob-dt').value; const id = `APEPDCL-F07-${dt.slice(3)}-${no.padStart(4, '0')}`;
    APP.consumers.unshift({ id, name, dt, plan: $('#ob-plan').value });
    if ($('#ob-med').checked) { SIM.exceptions.add(id); SIM.feeder.dts.find(d => d.id === dt).crit += 0.3; }
    SIM.addAudit('Padma (Urja Sakhi)', `Enrolled ${name} (${id}) on ${$('#ob-plan').value}${$('#ob-med').checked ? ', medical priority' : ''}`, 'ok');
    toast(`${name} enrolled`); $('#ob').reset(); $('#ob-err').textContent = '';
  });
}
fieldPage('field', 'Tasks', fTasks, bindTasks);
fieldPage('hubs', 'Hubs', fHubs, bindHubs);
fieldPage('onboard', 'Enrol', fOnboard, bindOnboard);

// ---------------- ward transparency board ----------------
PAGES.ward = {
  role: 'samiti', title: 'Ward transparency board', sub: 'Pendurthi F-07 · published for the Bijli Samiti and every resident', navLabel: 'Ward board', icon: 'users',
  render(el) {
    const H = APP.data.history, c = C(), F = SIM.feeder.dts;
    const x = H.pg.perDt.map(p => p.outH + 0.3 * p.lifeH);
    const jain = Math.pow(x.reduce((s, v) => s + v, 0), 2) / (x.length * x.reduce((s, v) => s + v * v, 0));
    el.innerHTML = `<div id="wb-tiles"></div>
      <div class="grid g-main"><section class="card"><div class="card-h"><h3>Lifeline and blackout hours by street, this year</h3><span class="sub">every street should look about the same</span></div><div class="chart-box h-300"><canvas id="wb1"></canvas></div></section>
      <section class="card"><div class="card-h"><h3>Fairness this year</h3></div>
        <div class="status-hero normal"><b class="mono" style="font-size:40px">${jain.toFixed(3)}</b><span>Jain fairness index of the curtailment burden across streets · 1 = equal · target 0.950 or higher</span></div>
        <dl class="kv"><dt>Critical circuits ever curtailed</dt><dd>0</dd><dt>Complaints received</dt><dd>${24 + SIM.tickets.filter(t => t.kind === 'complaint').length}</dd><dt>Resolved within 48 h</dt><dd>92%</dd><dt>Medical exemptions</dt><dd>${SIM.exceptions.size}</dd><dt>Hub ownership transfer</dt><dd>Year 12 (2038)</dd></dl></section></div>
      <div class="grid g-2"><section class="card"><div class="card-h"><h3>The rules we agreed</h3></div><ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.7"><li>Clinic, water pump, school and streetlights are never curtailed.</li><li>Every home gets the same Lifeline floor before anyone gets more.</li><li>A street curtailed today is last in line tomorrow.</li><li>Medical needs are exempt on a doctor’s note.</li><li>Every curtailment is published here within 24 hours.</li></ol></section>
      <section class="card"><div class="card-h"><h3>Samiti decisions</h3></div><div class="list">
        <div class="item"><span class="t">12 Nov</span><span>Approved moving the e-rickshaw charging window to 11:00–15:00</span><span class="pill st-normal">passed 7–0</span></div>
        <div class="item"><span class="t">29 Oct</span><span>Raised Lifeline cap for homes with a newborn to 500 W for 3 months</span><span class="pill st-normal">passed 6–1</span></div>
        <div class="item"><span class="t">15 Oct</span><span>Streetlight upgrade reward goes to Weavers Colony (most shifting)</span><span class="pill st-normal">passed 7–0</span></div></div></section></div>`;
    mkChart($('#wb1'), { type: 'bar', data: { labels: F.map(d => d.id + ' ' + d.name), datasets: [{ label: 'Lifeline hours', data: H.pg.perDt.map(p => p.lifeH), backgroundColor: c.life }, { label: 'Blackout hours', data: H.pg.perDt.map(p => p.outH), backgroundColor: c.crit }] }, options: { plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 45, minRotation: 30 } }, y: { stacked: true, title: { display: true, text: 'hours per year' } } } } });
    this.tick();
  },
  tick() {
    const E = SIM.eng.st, F = SIM.feeder.dts;
    $('#wb-tiles').innerHTML = `<section class="card"><div class="card-h"><h3>Right now on every street</h3><span class="sub">${hhmm(E.t)} · updates every 15 minutes</span></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${F.map((d, i) => { const s = E.dts[i]; return `<div class="kpi"><span class="l">${d.id} · ${esc(d.name)}</span>${statePill(s.state)}<span class="s">${fmt((1 - s.outFrac) * d.hh)} of ${d.hh} homes powered</span><span class="s">hub ${pct(s.soc / d.hubKWh)}</span></div>`; }).join('')}</div></section>`;
  }
};
