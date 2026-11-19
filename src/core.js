/* PadosiGrid web prototype — core: icons, helpers, live simulation controller, shell, router */
'use strict';
const APP = { data: {}, role: null, page: null, charts: [], maps: [], timers: [], cleanups: [] };

// ---------------- icons (24px stroke icons) ----------------
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 10v4M10 10v4"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2-3-2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.3 3.1-6 7-6s7 2.7 7 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.4.7 4 2.9 4 6"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  skip: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  cloud: '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4 12a4 4 0 0 0 1 7.9z"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  power: '<path d="M18.4 6.6a9 9 0 1 1-12.8 0"/><path d="M12 2v10"/>',
  plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7s2 4-2 6M14 12c4 0 7 1 7 4s-4 2-6-2M12 14c0 4-1 7-4 7s-2-4 2-6M10 12c-4 0-7-1-7-4s4-2 6 2"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  fridge: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M8 6v1M8 13v3"/>',
  tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 22h8M12 18v4"/>',
  iron: '<path d="M2 18h20l-3-8a4 4 0 0 0-4-3H9"/><path d="M6 14h13"/>',
  drop: '<path d="M12 2.7S6 9 6 14a6 6 0 0 0 12 0c0-5-6-11.3-6-11.3z"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  ticket: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  userplus: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M19 8v6M16 11h6"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7l10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  thermo: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
  rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-10 16"/><path d="M2 22c3-3 6-6 10-9"/>',
  forecast: '<path d="M12 2v2M4.9 4.9l1.4 1.4M2 12h2"/><path d="M8 12a4 4 0 0 1 7.5-2"/><path d="M17.5 21a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 8 13a4 4 0 0 0 1 8z"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  scale: '<path d="M12 3v18M5 7h14M3 13l2-6 2 6a2.5 2.5 0 0 1-4 0zM17 13l2-6 2 6a2.5 2.5 0 0 1-4 0zM8 21h8"/>',
  zap_off: '<path d="M12.4 6.6 13 2 9.5 6.7M17 10h3l-3.8 5M9 9 4 14h7l-1 8 4.5-6"/><path d="M2 2l20 20"/>'
};
function icon(name, size = 16, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONS[name] || ''}</svg>`;
}

// ---------------- helpers ----------------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => (v == null || !isFinite(v)) ? '—' : Number(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 0) => (v == null || !isFinite(v)) ? '—' : (v * 100).toFixed(d) + '%';
const inr = v => '₹' + fmt(v, 0);
const lakh = v => '₹' + (v / 1e5).toFixed(2) + ' L';
const hhmm = t => { const h = Math.floor(t / 60) % 24, m = t % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const store = {
  get(k, d) { try { const v = localStorage.getItem('pg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pg.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
function toast(msg) {
  let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}
// in-page confirmation (native confirm() is blocked in artifacts)
function confirmBox({ title, body, okText = 'Confirm', danger = false, requireReason = false, typeWord = null }) {
  return new Promise(resolve => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdl-t">
      <h3 id="mdl-t">${esc(title)}</h3><p>${body}</p>
      ${requireReason ? '<div class="field"><label for="mdl-reason">Reason (saved to the audit log)</label><input id="mdl-reason" class="inp" placeholder="e.g. SLDC load-relief instruction 18:05"></div>' : ''}
      ${typeWord ? `<div class="field"><label for="mdl-word">Type <b>${typeWord}</b> to confirm</label><input id="mdl-word" class="inp" autocomplete="off"></div>` : ''}
      <div class="acts"><button class="btn" id="mdl-no">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="mdl-ok">${esc(okText)}</button></div></div>`;
    document.body.appendChild(bg);
    const ok = $('#mdl-ok', bg), word = $('#mdl-word', bg), reason = $('#mdl-reason', bg);
    const check = () => { ok.disabled = (typeWord && word.value.trim().toUpperCase() !== typeWord) || (requireReason && reason.value.trim().length < 3); };
    if (word) word.addEventListener('input', check); if (reason) reason.addEventListener('input', check); check();
    const close = v => { bg.remove(); resolve(v); };
    $('#mdl-no', bg).onclick = () => close(null);
    bg.addEventListener('click', e => { if (e.target === bg) close(null); });
    ok.onclick = () => close({ reason: reason ? reason.value.trim() : '' });
    setTimeout(() => (word || reason || ok).focus(), 30);
  });
}

// ---------------- charts ----------------
function chartTheme() {
  if (!window.Chart) return;
  Chart.defaults.font.family = "'IBM Plex Sans', system-ui, sans-serif";
  Chart.defaults.font.size = 11;
  Chart.defaults.color = cssv('--ink-3');
  Chart.defaults.borderColor = cssv('--line');
  Chart.defaults.plugins.legend.labels.boxWidth = 10;
  Chart.defaults.plugins.legend.labels.boxHeight = 10;
  Chart.defaults.plugins.tooltip.backgroundColor = cssv('--ink');
  Chart.defaults.plugins.tooltip.titleColor = cssv('--bg');
  Chart.defaults.plugins.tooltip.bodyColor = cssv('--bg');
  Chart.defaults.animation = false;
  Chart.defaults.maintainAspectRatio = false;
}
function mkChart(canvas, cfg) {
  if (!window.Chart || !canvas) return null;
  const c = new Chart(canvas, cfg); APP.charts.push(c); return c;
}
const C = () => ({ ink: cssv('--ink'), ink2: cssv('--ink-2'), ink3: cssv('--ink-3'), line: cssv('--line'), brand: cssv('--brand'), ok: cssv('--ok'), warn: cssv('--warn'), crit: cssv('--crit'), info: cssv('--info'), life: cssv('--life'), island: cssv('--island'), charge: cssv('--charge'), surface2: cssv('--surface-2') });
function alpha(hex, a) {
  hex = hex.replace('#', ''); if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
  const n = parseInt(hex, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
const XT = Array.from({ length: 96 }, (_, i) => hhmm(i * 15));
const axisTime = () => ({ ticks: { maxTicksLimit: 9, maxRotation: 0 }, grid: { display: false } });

// ---------------- live simulation controller ----------------
const SIM = {
  eng: null, base: null, feeder: null, replay: 0, ctx: null, playing: true, speed: 2, acc: 0, day: 1,
  series: null, inj: [], audit: [], drEvent: null, tickets: [], exceptions: new Set(), acked: new Set(), notifications: [],
  household: { accepted: false, plus: false, points: 120, lang: 'en', reported: [] },
  speeds: [{ k: '1×', v: 0.5 }, { k: '4×', v: 2 }, { k: '16×', v: 8 }],
  init() {
    this.feeder = PG.buildFeeder(2047);
    this.eng = PG.createEngine({ feeder: this.feeder, mode: 'padosigrid', live: true, seed: 5 });
    this.base = PG.createEngine({ feeder: this.feeder, mode: 'baseline', seed: 5 });
    this.base.st.injections = this.eng.st.injections = this.inj;
    this.loadReplay(0, 16 * 60 + 30);
  },
  replayData() { return APP.data.market.replays[this.replay]; },
  makeCtx() {
    const r = this.replayData(); const month = new Date(r.date + 'T00:00:00').getMonth();
    return PG.dayContext({ month, price: r.price, solarPU: r.solarPU, forecastHit: true, seed: 3, heat: r.kind === 'record' ? 1.08 : 1, label: r.name, date: r.date });
  },
  loadReplay(idx, startMin) {
    this.replay = idx; this.ctx = this.makeCtx(); this.inj.length = 0; this.day = 1;
    this.eng.st.dts.forEach((s, i) => { s.soc = 0.55 * this.feeder.dts[i].hubKWh; s.temp = 29; s.prevOut = false; });
    this.base.st.dts.forEach(s => { s.prevOut = false; });
    this.startDay();
    this.fastForward(startMin || 0);
  },
  startDay() {
    this.eng.setDay(this.ctx); this.base.setDay(this.ctx);
    this.series = { D: [], grid: [], cap: [], hub: [], price: [], solar: [], darkPG: [], darkBase: [], life: [], dt: [], baseDt: [], servedBase: [], soc: [] };
    // demand-response event for today's forecast gap
    const d = this.ctx.delta; let from = -1, to = -1;
    for (let h = 12; h < 24; h++) if (d[h] > 0) { if (from < 0) from = h; to = h + 1; } else if (from >= 0) break;
    this.drEvent = from >= 0 ? { from, to, status: 'recommended', target: 0, kwh: 0, decidedBy: null, at: null } : null;
    this.eng.st.controls.drApproved = false;
    if (this.drEvent) {
      let k = 0; const N = this.feeder.dts;
      for (let h = from; h < to; h++) N.forEach(dt => { k += d[h] * (dt.hh * PG.HH_SHAPE[h] * PG.SEASON[this.ctx.month] + dt.shops * PG.SHOP_SHAPE[h]); });
      this.drEvent.kwh = k; this.drEvent.target = k / Math.max(1, to - from);
    }
  },
  fastForward(toMin) { while (this.eng.st.t < toMin && this.eng.st.t < 1425) this.stepOnce(true); },
  stepOnce(silent) {
    const t = this.eng.st.t, h = Math.floor(t / 60);
    // standing rule: an unanswered DR recommendation is auto-approved at 10:00
    if (this.drEvent && this.drEvent.status === 'recommended' && t >= 600) this.decideDR('approved', 'Standing rule (no operator action by 10:00)', true);
    this.eng.step(); this.base.step();
    const S = this.series, E = this.eng.st, B = this.base.st, F = this.feeder.dts;
    const darkPG = E.dts.reduce((a, s, i) => a + s.outFrac * F[i].hh, 0), darkB = B.dts.reduce((a, s, i) => a + s.outFrac * F[i].hh, 0);
    const life = E.dts.reduce((a, s, i) => a + s.lifeFrac * F[i].hh, 0);
    S.D.push(E.feeder.D); S.grid.push(E.feeder.grid); S.cap.push(E.feeder.supplyCap); S.hub.push(E.dts.reduce((a, s) => a + s.batt, 0));
    S.price.push(E.feeder.price); S.solar.push(E.feeder.solar); S.darkPG.push(darkPG); S.darkBase.push(darkB); S.life.push(life);
    S.dt.push(E.dts.map(s => ({ st: s.state, o: s.outFrac, l: s.lifeFrac }))); S.baseDt.push(B.dts.map(s => s.outFrac)); S.servedBase.push(B.feeder.served);
    S.soc.push(E.dts.reduce((a, s, i) => a + s.soc / F[i].hubKWh, 0) / F.length);
    // tickets for new local faults
    E.dts.forEach((s, i) => {
      if (s.state === 'outage' && !this.tickets.some(k => k.dt === i && k.kind === 'fault' && k.status !== 'resolved') && this.inj.some(j => j.type === 'ltfault' && j.dt === i && E.t <= j.until)) {
        this.addTicket({ kind: 'fault', dt: i, title: `LT fault — ${F[i].id} ${F[i].name}`, detail: 'DT meter last-gasp alarm. Inspect LT fuse and service mains, then restore.', pri: 'P1' });
      }
      if (s.temp > 42 && !this.tickets.some(k => k.dt === i && k.kind === 'temp' && k.status !== 'resolved')) this.addTicket({ kind: 'temp', dt: i, title: `Hub temperature high — ${F[i].id}`, detail: `Battery at ${s.temp.toFixed(1)} °C. Check enclosure fan and air filter.`, pri: 'P2' });
    });
    if (E.t === 0) { // day rolled over
      this.day++; this.inj.length = 0; this.startDay();
      this.addAudit('System', `Day ${this.day} of replay started; counters reset`, 'info');
    }
    if (!silent) APP.onTick && APP.onTick();
  },
  tick(dtSec) {
    if (!this.playing) return;
    this.acc += dtSec * this.speed;
    let n = 0; while (this.acc >= 1 && n < 12) { this.acc -= 1; this.stepOnce(false); n++; }
  },
  decideDR(status, by, auto) {
    if (!this.drEvent) return;
    this.drEvent.status = status; this.drEvent.decidedBy = by; this.drEvent.at = this.eng.st.t;
    this.eng.st.controls.drApproved = status === 'approved';
    this.addAudit(auto ? 'System' : APP.user.name, `Demand-response event ${hhmm(this.drEvent.from * 60)}–${hhmm(this.drEvent.to * 60)} ${status}` + (by && !auto ? ` (${by})` : ''), status === 'approved' ? 'ok' : 'warn');
    if (status === 'approved') this.notify('alert', `Low solar expected ${hhmm(this.drEvent.from * 60)}–${hhmm(this.drEvent.to * 60)}. Run motor & washing 11 AM–3 PM (cheaper). Lifeline stays ON.`);
  },
  inject(type, opts) {
    const t = this.eng.st.t; const dur = (opts.hours || 1) * 60;
    const j = { type, dt: opts.dt, value: opts.value, from: t, until: Math.min(1440, t + dur), id: Math.random().toString(36).slice(2, 8) };
    this.inj.push(j); return j;
  },
  clearInjection(id) { const k = this.inj.findIndex(j => j.id === id); if (k >= 0) this.inj.splice(k, 1); },
  addAudit(who, msg, kind = 'info') { this.audit.unshift({ day: this.day, t: this.eng ? this.eng.st.t : 0, who, msg, kind }); if (this.audit.length > 200) this.audit.length = 200; },
  addTicket(t) {
    const id = 'TK-' + String(1040 + this.tickets.length + 1);
    this.tickets.unshift(Object.assign({ id, status: 'open', created: this.eng.st.t, day: this.day, assignee: 'Padma (Urja Sakhi)' }, t));
    this.addAudit('System', `${id} opened: ${t.title}`, t.pri === 'P1' ? 'crit' : 'warn');
  },
  notify(kind, text) { this.notifications.unshift({ kind, text, t: this.eng.st.t, day: this.day }); if (this.notifications.length > 40) this.notifications.length = 40; },
  ctl() { return this.eng.st.controls; }
};

// ---------------- roles & navigation ----------------
const ROLES = {
  discom: { name: 'A. Srinivas Rao', title: 'Junior Engineer, Pendurthi Section · APEPDCL (pilot)', initials: 'SR', label: 'DISCOM control centre', home: 'overview',
    nav: [['Operations', [['overview', 'Overview', 'grid'], ['network', 'Network map', 'map'], ['feeder', 'Live feeder', 'activity'], ['forecast', 'Forecast & DR', 'forecast']]],
      ['Insight', [['analytics', 'Analytics', 'chart'], ['assets', 'Hub fleet', 'battery'], ['settlement', 'Settlement', 'receipt']]],
      ['Command', [['controls', 'Control panel', 'sliders'], ['events', 'Alarms & audit', 'bell']]]] },
  household: { name: 'Lakshmi K.', title: 'Household · DT-04 Gandhi Nagar · Lifeline', initials: 'LK', label: 'Household app', home: 'home', nav: [] },
  sakhi: { name: 'Padma B.', title: 'Urja Sakhi · Hubs DT-01 to DT-10', initials: 'PB', label: 'Urja Sakhi field app', home: 'field', nav: [] },
  samiti: { name: 'Bijli Samiti', title: 'Ward energy committee · public board', initials: 'BS', label: 'Ward transparency board', home: 'ward', nav: [] }
};
const PAGES = {};
const ROOT = () => document.getElementById('app'); // filled by page modules: PAGES[key] = { title, sub, role, render(el), tick() }

function teardown() {
  APP.charts.forEach(c => { try { c.destroy(); } catch (e) { } }); APP.charts = [];
  APP.maps.forEach(m => { try { m.remove(); } catch (e) { } }); APP.maps = [];
  APP.cleanups.forEach(f => { try { f(); } catch (e) { } }); APP.cleanups = [];
  APP.onTick = null;
}
function go(key) { if (location.hash !== '#' + key) location.hash = key; else route(); }
function route() {
  const key = (location.hash || '').replace('#', '');
  if (!APP.role) { renderLogin(); return; }
  const p = PAGES[key];
  if (!p || p.role !== APP.role) { go(ROLES[APP.role].home); return; }
  teardown(); APP.page = key;
  renderShell(p);
  const main = $('#main'); main.innerHTML = '';
  const wrap = document.createElement('div'); wrap.className = 'page'; main.appendChild(wrap);
  try { p.render(wrap); } catch (e) { console.error(e); wrap.innerHTML = `<div class="banner crit"><b>This view failed to load.</b> ${esc(e.message)}</div>`; }
  APP.onTick = () => { updateTopbar(); try { p.tick && p.tick(); } catch (e) { console.error(e); } };
  updateTopbar();
  main.scrollTop = 0;
}

function renderShell(p) {
  const R = ROLES[APP.role];
  let shell = $('.shell');
  if (!shell || shell.dataset.role !== APP.role) {
    ROOT().innerHTML = '';
    shell = document.createElement('div'); shell.className = 'shell'; shell.dataset.role = APP.role;
    const navHtml = R.nav.length ? R.nav.map(([sec, items]) => `<div class="sec">${sec}</div>` + items.map(([k, l, ic]) => `<a href="#${k}" data-k="${k}">${icon(ic)}<span>${l}</span>${k === 'events' ? '<span class="badge" id="nav-alarm" hidden>0</span>' : ''}</a>`).join('')).join('')
      : `<div class="sec">${esc(R.label)}</div>` + Object.entries(PAGES).filter(([k, v]) => v.role === APP.role && v.navLabel).map(([k, v]) => `<a href="#${k}" data-k="${k}">${icon(v.icon)}<span>${v.navLabel}</span></a>`).join('');
    shell.innerHTML = `
      <aside class="rail" id="rail">
        <div class="brand"><div class="logo">${icon('bolt', 18)}</div><div><b>PadosiGrid</b><small>Neighbourhood flexibility</small></div></div>
        <nav class="nav" aria-label="Main">${navHtml}
          <div class="sec">Switch view</div>
          ${Object.entries(ROLES).filter(([k]) => k !== APP.role).map(([k, r]) => `<a href="#" data-role="${k}">${icon(k === 'discom' ? 'grid' : k === 'household' ? 'home' : k === 'sakhi' ? 'wrench' : 'users')}<span>${r.label}</span></a>`).join('')}
        </nav>
        <div class="rail-foot">
          <div class="who"><div class="avatar">${R.initials}</div><div><b style="color:var(--ink);font-size:12.5px">${esc(R.name)}</b><br>${esc(R.title)}</div></div>
          <button class="btn sm ghost" id="logout" style="justify-content:flex-start;padding-left:0">${icon('logout', 14)} Sign out</button>
        </div>
      </aside>
      <header class="topbar">
        <button class="icon-btn menu-btn" id="menu" aria-label="Open menu">${icon('menu')}</button>
        <div class="title"><h1 id="pg-title"></h1><small id="pg-sub"></small></div>
        <div class="spacer"></div>
        <div class="clock" title="Simulation clock (historical replay)">
          <span class="live-dot" id="live-dot"></span>
          <div><div class="t" id="clk-t">--:--</div><div class="d" id="clk-d"></div></div>
          <button class="icon-btn" id="play" aria-label="Play or pause">${icon('pause')}</button>
          <div class="seg hide-sm" id="speed">${SIM.speeds.map((s, i) => `<button data-i="${i}">${s.k}</button>`).join('')}</div>
        </div>
        <select class="sel hide-sm" id="replay" aria-label="Replay day">${APP.data.market.replays.map((r, i) => `<option value="${i}">${esc(r.name)} · ${r.date}</option>`).join('')}</select>
        <button class="icon-btn" id="bell" aria-label="Alarms">${icon('bell')}<span class="dot" id="bell-n" hidden>0</span></button>
        <button class="icon-btn" id="theme" aria-label="Toggle theme">${icon('moon')}</button>
      </header>
      <main class="main" id="main"></main>`;
    ROOT().appendChild(shell);
    $('#play').onclick = () => { SIM.playing = !SIM.playing; updateTopbar(); };
    $$('#speed button').forEach(b => b.onclick = () => { SIM.speed = SIM.speeds[+b.dataset.i].v; SIM.playing = true; updateTopbar(); });
    $('#replay').onchange = e => { SIM.loadReplay(+e.target.value, 16 * 60 + 30); SIM.addAudit(APP.user.name, `Replay switched to ${SIM.replayData().name} (${SIM.replayData().date})`); route(); toast('Replay loaded at 16:30'); };
    $('#theme').onclick = () => {
      const cur = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', next); store.set('theme', next); chartTheme(); route();
    };
    $('#bell').onclick = openAlarmDrawer;
    $('#logout').onclick = () => { APP.role = null; store.set('role', null); location.hash = ''; renderLogin(); };
    $('#menu').onclick = () => $('#rail').classList.toggle('open');
    $$('.nav a[data-role]').forEach(a => a.onclick = e => { e.preventDefault(); switchRole(a.dataset.role); });
    $$('.nav a[data-k]').forEach(a => a.addEventListener('click', () => $('#rail').classList.remove('open')));
  }
  $$('.nav a[data-k]').forEach(a => a.classList.toggle('on', a.dataset.k === APP.page));
  $('#pg-title').textContent = p.title; $('#pg-sub').textContent = p.sub || '';
  $('#replay').value = String(SIM.replay);
}
function updateTopbar() {
  const t = SIM.eng.st.t, r = SIM.replayData();
  const clk = $('#clk-t'); if (!clk) return;
  clk.textContent = hhmm(t);
  $('#clk-d').textContent = `Replay ${r.date} · day ${SIM.day}`;
  $('#live-dot').classList.toggle('paused', !SIM.playing);
  $('#play').innerHTML = icon(SIM.playing ? 'pause' : 'play');
  $$('#speed button').forEach(b => b.classList.toggle('on', SIM.speeds[+b.dataset.i].v === SIM.speed && SIM.playing));
  const n = SIM.eng.st.alarms.filter(a => !SIM.acked.has(a.code + a.dt)).length;
  const bn = $('#bell-n'); if (bn) { bn.hidden = !n; bn.textContent = n; }
  const na = $('#nav-alarm'); if (na) { na.hidden = !n; na.textContent = n; }
}
function openAlarmDrawer() {
  if ($('.drawer')) { $('.drawer').remove(); return; }
  const d = document.createElement('aside'); d.className = 'drawer'; d.setAttribute('aria-label', 'Active alarms');
  const draw = () => {
    const al = SIM.eng.st.alarms;
    d.innerHTML = `<div class="drawer-h"><h3 style="font-size:15px">Active alarms</h3><span class="pill plain">${al.length}</span><span style="flex:1"></span>
      <button class="btn sm" id="ack-all">Acknowledge all</button><button class="icon-btn" id="dr-x" aria-label="Close">${icon('x')}</button></div>
      <div class="drawer-b">${al.length ? al.map(a => `<div class="item"><span class="pill sev-${a.sev}">${a.code}</span><span>${esc(a.msg)}</span>${SIM.acked.has(a.code + a.dt) ? '<span class="muted" style="font-size:11px">ack</span>' : ''}</div>`).join('') : '<div class="empty">No active alarms. All hubs and transformers inside limits.</div>'}</div>`;
    $('#dr-x', d).onclick = () => d.remove();
    $('#ack-all', d).onclick = () => { al.forEach(a => SIM.acked.add(a.code + a.dt)); SIM.addAudit(APP.user.name, `Acknowledged ${al.length} alarm(s)`); draw(); updateTopbar(); };
  };
  draw(); document.body.appendChild(d);
}
function switchRole(role) {
  APP.role = role; APP.user = ROLES[role]; store.set('role', role);
  ROOT().innerHTML = ''; if (location.hash === '#' + ROLES[role].home) route(); else location.hash = ROLES[role].home;
}

// ---------------- login ----------------
function renderLogin() {
  teardown();
  const r = SIM.replayData();
  $$('.drawer').forEach(d => d.remove());
  ROOT().innerHTML = '<div id="boot"></div>';
  $('#boot').innerHTML = `<div class="login">
    <section class="login-hero">
      <div class="tag">Schneider Electric challenge · Grid reliability</div>
      <h1>PadosiGrid</h1>
      <p>Neighbourhood flexibility for DISCOMs. When renewable supply falls short, every home keeps lights, fans and phones on through a shared hub and a fair Lifeline Band, instead of whole streets going dark.</p>
      <div class="facts">
        <div><b>−${Math.round((1 - APP.k.pgOut / APP.k.baseOut) * 100)}%</b><span>blackout hours, 365-day back-test</span></div>
        <div><b>${APP.k.homes.toLocaleString('en-IN')}</b><span>homes on the pilot feeder</span></div>
        <div><b>10</b><span>Padosi Hubs, 1 MWh shared storage</span></div>
      </div>
      <canvas id="hero-cv" aria-hidden="true"></canvas>
    </section>
    <section class="login-body">
      <h2>Choose a view to open the prototype</h2>
      <p class="muted" style="margin:0;font-size:13px">All four views share one live simulation of the Pendurthi F-07 pilot feeder, replaying ${esc(r.name.toLowerCase())} (${r.date}) with real exchange prices and national demand.</p>
      <div class="role-list">
        ${[['discom', 'grid', 'DISCOM control centre', 'Live map, feeder, forecasts, analytics and the control panel'],
    ['household', 'home', 'Household app', 'Lakshmi’s phone: power status, Lifeline, rewards and alerts'],
    ['sakhi', 'wrench', 'Urja Sakhi field app', 'Hub checks, fault tickets and onboarding'],
    ['samiti', 'users', 'Ward transparency board', 'Public fairness record kept for the Bijli Samiti']].map(([k, ic, t, s]) =>
      `<button class="role" data-role="${k}"><span class="ic">${icon(ic, 20)}</span><span><b>${t}</b><small>${s}</small></span><span class="go">${icon('chev')}</span></button>`).join('')}
      </div>
      <div class="login-foot">Prototype with demo identities. No sign-in needed. Data: Grid-India hourly demand, IEX real-time market prices, Grid-India state supply reports; feeder and households are simulated.</div>
    </section></div>`;
  $$('.role').forEach(b => b.onclick = () => switchRole(b.dataset.role));
  heroCanvas($('#hero-cv'));
}
function heroCanvas(cv) {
  if (!cv) return; const ctx = cv.getContext('2d'); let raf;
  const draw = (ts) => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    cv.width = w * 2; cv.height = h * 2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, h);
    const S = APP.data.market.replays[0]; const pts = S.demandMW, sol = S.nationalSolarMW;
    const mx = Math.max(...pts) * 1.05; const X = i => i / 23 * w, Y = v => h - v / mx * h * 0.95;
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); pts.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,102,.95)'; ctx.beginPath(); sol.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))); ctx.stroke();
    ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); pts.forEach((v, i) => { const y = Y(v - sol[i]); i ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); }); ctx.stroke(); ctx.setLineDash([]);
    const k = (matchMedia('(prefers-reduced-motion: reduce)').matches ? 18 : (ts / 400) % 24);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(k), Y(pts[Math.floor(k)] - sol[Math.floor(k)]), 3.5, 0, 7); ctx.fill();
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw); APP.cleanups.push(() => cancelAnimationFrame(raf));
}

// ---------------- shared widgets ----------------
function stateLabel(s) { return ({ normal: 'Normal', outage: 'Dark', lifeline: 'Lifeline', island: 'Island', support: 'Hub support', charging: 'Charging', 'peak-shave': 'Peak shave', maintenance: 'Maintenance' })[s] || s; }
function statePill(s) { return `<span class="pill st-${s}">${stateLabel(s)}</span>`; }
function liveKpis() {
  const E = SIM.eng.st, F = SIM.feeder.dts, S = SIM.series, n = S.darkPG.length - 1;
  const homes = APP.k.homes;
  const dark = S.darkPG[n] || 0, life = S.life[n] || 0, darkB = S.darkBase[n] || 0;
  const today = E.acc, todayB = SIM.base.st.acc;
  return { homes, dark, life, full: homes - dark - life, darkB, load: E.feeder.D, grid: E.feeder.grid, cap: E.feeder.supplyCap, delta: E.feeder.delta, price: E.feeder.price,
    soc: S.soc[n] || 0, outToday: today.outHH, outTodayB: todayB.outHH, lifeToday: today.lifeHH, hub: S.hub[n] || 0, feederOut: E.feeder.feederOut };
}
