/* Boot: load datasets, build demo consumers, start the simulation clock, route */
'use strict';
(async function boot() {
  const theme = store.get('theme', null); if (theme) document.documentElement.setAttribute('data-theme', theme);
  const bootEl = document.getElementById('app');
  try {
    const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f + ' returned ' + r.status); return r.json(); };
    const [market, history, india, ap, psp] = await Promise.all(['data/market.json', 'data/history.json', 'data/india_states.geojson', 'data/ap_districts.geojson', 'data/states_psp.json'].map(get));
    Object.assign(APP.data, { market, history, india, ap, psp });
  } catch (e) {
    bootEl.innerHTML = `<div class="banner crit" style="max-width:560px"><b>Could not load the prototype data.</b> ${esc(e.message)}. Reload the page; if it persists, the data files were not published next to the page.</div>`;
    return;
  }
  const H = APP.data.history; const homes = H.meta.homes;
  const sum = (a, k) => a.reduce((s, m) => s + m[k], 0);
  APP.k = { homes, baseOut: sum(H.base.monthly, 'outHH') / homes / 12, pgOut: sum(H.pg.monthly, 'outHH') / homes / 12, pgLife: sum(H.pg.monthly, 'lifeHH') / homes / 12 };
  // demo consumer register (names are illustrative)
  const first = ['Lakshmi', 'Ramesh', 'Sujatha', 'Venkata', 'Padmavathi', 'Srinivas', 'Durga', 'Ravi', 'Anitha', 'Suresh', 'Kavitha', 'Prasad', 'Swathi', 'Naresh', 'Bhavani', 'Satish', 'Madhavi', 'Krishna', 'Sravani', 'Appa Rao', 'Jyothi', 'Gopal', 'Rani', 'Chandra', 'Mounika', 'Raju', 'Sirisha', 'Narasimha', 'Vani', 'Kiran'];
  const lastNames = ['K.', 'P.', 'B.', 'G.', 'Ch.', 'M.', 'S.', 'V.', 'T.', 'Y.', 'D.', 'N.', 'R.', 'A.'];
  const r = PG.rng(77); APP.consumers = [];
  const F = PG.buildFeeder(2047);
  F.dts.forEach(d => { for (let k = 1; k <= d.hh; k++) APP.consumers.push({ id: `APEPDCL-F07-${d.id.slice(3)}-${String(k).padStart(4, '0')}`, name: first[Math.floor(r() * first.length)] + ' ' + lastNames[Math.floor(r() * lastNames.length)], dt: d.id, plan: r() < 0.3 ? 'Padosi Plus' : 'Lifeline' }); });
  const lk = APP.consumers.find(x => x.id === 'APEPDCL-F07-04-0099'); if (lk) Object.assign(lk, { id: PERSONAS.lakshmi.id, name: 'Lakshmi K.', plan: 'Lifeline' });
  APP.consumers.unshift({ id: PERSONAS.ravi.id, name: 'Ravi’s Kirana (shop)', dt: 'DT-05', plan: 'Dukaan Plus' });
  chartTheme();
  SIM.init();
  SIM.addAudit('System', `Replay loaded: ${SIM.replayData().name} (${SIM.replayData().date}), clock at 16:30`, 'info');
  APP.role = store.get('role', null);
  if (APP.role && !ROLES[APP.role]) APP.role = null;
  if (APP.role) APP.user = ROLES[APP.role];
  window.addEventListener('hashchange', route);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!document.documentElement.getAttribute('data-theme')) { chartTheme(); if (APP.role) route(); } });
  let last = performance.now();
  setInterval(() => { const now = performance.now(); const dt = Math.min(1, (now - last) / 1000); last = now; if (APP.role) SIM.tick(dt); }, 250);
  route();
})();
