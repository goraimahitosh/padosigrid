/* PadosiGrid simulation engine
 * One engine drives the live control-room simulation in the browser and the
 * 365-day back-test in Node, so both use the same dispatch rules.
 * Time step: 15 minutes. Units: kW, kWh, INR.
 */
(function (root) {
  'use strict';

  // ---------- deterministic random numbers ----------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randint(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function poisson(r, lam) { let L = Math.exp(-lam), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // ---------- load shapes (diversified, per connection) ----------
  const HH_SHAPE = [0.22, 0.20, 0.19, 0.18, 0.18, 0.20, 0.24, 0.22, 0.17, 0.14, 0.13, 0.13,
    0.14, 0.14, 0.14, 0.15, 0.17, 0.22, 0.32, 0.38, 0.37, 0.33, 0.29, 0.25].map(v => v * 0.75);
  const SHOP_SHAPE = [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.1, 0.1, 0.1];
  const SEASON = [0.85, 0.88, 1.05, 1.30, 1.35, 1.25, 1.10, 1.08, 1.10, 1.00, 0.90, 0.85];
  const AMBIENT = [24, 26, 29, 31, 33, 31, 29, 29, 29, 28, 26, 24]; // Visakhapatnam monthly mean, deg C (approx.)
  const FLEX_HH = 0.12, ER_KWH = 6.0, ER_SHIFT = 0.60, PLUS_SHARE = 0.30, RTE = 0.88;

  // E[min(X, cap)] for lognormal X with mean m, CV 0.8 -> served load of a home under a cap
  function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  function cappedMean(m, cap) {
    m = Math.max(m, 1e-4); const s2 = Math.log(1 + 0.64), s = Math.sqrt(s2), mu = Math.log(m) - s2 / 2;
    const z = (Math.log(cap) - mu) / s; return m * Phi(z - s) + cap * (1 - Phi(z));
  }

  // ---------- pilot feeder (sample layout, Pendurthi, Visakhapatnam) ----------
  const DT_NAMES = ['Sujatha Nagar', 'Ramalayam Street', 'Weavers Colony', 'Gandhi Nagar', 'Market Road', 'Railway Gate',
    'Fishermen Colony', 'School Lane', 'Water Tank Area', 'Temple Hill'];
  const DT_POS = [[17.8118, 83.2061], [17.8142, 83.2097], [17.8169, 83.2079], [17.8183, 83.2128], [17.8151, 83.2151],
    [17.8121, 83.2183], [17.8094, 83.2140], [17.8072, 83.2101], [17.8203, 83.2170], [17.8226, 83.2113]];
  function buildFeeder(seed) {
    const r = rng(seed || 2047);
    const target = [1591, 151, 39];
    const hh = [], sh = [], er = [];
    for (let i = 0; i < 10; i++) { hh.push(randint(r, 145, 175)); sh.push(randint(r, 12, 18)); er.push(randint(r, 3, 5)); }
    const fix = (arr, tot) => { let d = tot - arr.reduce((a, b) => a + b, 0), i = 0; while (d !== 0) { arr[i % 10] += Math.sign(d); d -= Math.sign(d); i++; } };
    fix(hh, target[0]); fix(sh, target[1]); fix(er, target[2]);
    const dts = [];
    for (let i = 0; i < 10; i++) {
      const crit = +(2 + r() * 3).toFixed(2);
      let peak = 0;
      for (let m = 0; m < 12; m++) for (let h = 0; h < 24; h++) {
        const e = (h >= 20 || h < 2) ? er[i] * ER_KWH / 6 : 0;
        peak = Math.max(peak, hh[i] * HH_SHAPE[h] * SEASON[m] + sh[i] * SHOP_SHAPE[h] + crit * (h >= 18 && h <= 22 ? 1.2 : 1) + e);
      }
      dts.push({
        id: 'DT-' + String(i + 1).padStart(2, '0'), idx: i, name: DT_NAMES[i], lat: DT_POS[i][0], lon: DT_POS[i][1],
        hh: hh[i], shops: sh[i], er: er[i], crit, kva: 100, peak: +peak.toFixed(1),
        hubKWh: 100, hubKW: 40, phase: [1 + (r() - 0.5) * 0.5, 1, 1 - (r() - 0.5) * 0.4].map(v => +v.toFixed(2)),
        sohStart: +(0.80 + r() * 0.06).toFixed(3), commissioned: '2026-0' + (1 + (i % 3)) + '-1' + (i % 9)
      });
    }
    return { id: 'PDT-F07', name: 'Pendurthi 11 kV Feeder F-07', substation: { name: '33/11 kV Pendurthi SS', lat: 17.8135, lon: 83.2010 }, dts };
  }

  // ---------- shortfall derived from real market stress ----------
  // A DISCOM rations ("load relief") when exchange prices sit near the cap outside solar hours.
  function deltaFromPrice(price, h, solarPU) {
    const solarHour = h >= 9 && h < 17;
    let d = 0;
    if (!solarHour && price >= 8.0) d = clamp(0.15 + (price - 8.0) / 2.0 * 0.30, 0, 0.45);
    if (solarHour && price >= 9.0) d = clamp((price - 9.0) * 0.2, 0, 0.2);
    if (solarHour && solarPU !== undefined && solarPU < 0.35 && price >= 6) d = Math.max(d, 0.15); // cloud dip
    return +d.toFixed(3);
  }

  function dayContext(opts) {
    // opts: {month, price[24], solarPU[24], seed, heat, forecastHit}
    const r = rng(opts.seed || 1);
    const delta = opts.delta || opts.price.map((p, h) => deltaFromPrice(p, h, opts.solarPU ? opts.solarPU[h] : undefined));
    return {
      month: opts.month, price: opts.price, solarPU: opts.solarPU || new Array(24).fill(0), delta,
      heat: opts.heat || 1, forecastHit: opts.forecastHit !== undefined ? opts.forecastHit : r() < 0.85,
      label: opts.label || '', date: opts.date || ''
    };
  }

  // ---------- engine ----------
  function createEngine(cfg) {
    const feeder = cfg.feeder || buildFeeder(2047);
    const N = feeder.dts.length;
    const r = rng(cfg.seed || 99);
    const mode = cfg.mode || 'padosigrid';
    const st = {
      t: 0, day: 0, ctx: null, mode,
      controls: Object.assign({ service: true, dr: true, drApproved: true, lifeline: true, islanding: true, hubs: true, notifications: true, points: true, lifelineW: 300 }, cfg.controls || {}),
      dtCtl: feeder.dts.map(() => ({ hubMode: 'auto', isolated: false, islandPermit: true, capOverride: null })),
      injections: [], // {type:'shortfall'|'trip'|'emergency'|'ltfault'|'heat'|'cloud'|'comms', dt, value, until}
      dts: feeder.dts.map(d => ({
        soc: 0.6 * d.hubKWh, soh: d.sohStart, thru: 0, temp: 30, state: 'normal', D: 0, served: 0, grid: 0, batt: 0, cap: null,
        outFrac: 0, lifeFrac: 0, volt: 1, loading: 0, prevOut: false
      })),
      acc: null, rotIdx: 0, events: [], alarms: []
    };
    function resetAcc() {
      st.acc = { curtailed: 0, outHH: 0, lifeHH: 0, ens: 0, need: 0, servedEvt: 0, interrupt: 0, thru: 0, arb: 0, shifted: 0, eveGrid: 0, peakGrid: 0, energy: 0,
        perDt: feeder.dts.map(() => ({ outH: 0, lifeH: 0, ens: 0 })) };
    }
    resetAcc();
    function log(kind, msg, dt) { st.events.unshift({ t: st.t, day: st.day, kind, msg, dt: dt === undefined ? null : dt }); if (st.events.length > 300) st.events.length = 300; }

    function setDay(ctx) { st.ctx = ctx; st.t = 0; resetAcc(); }
    function activeInj(type, dtIdx) {
      return st.injections.find(j => j.type === type && (j.dt === undefined || j.dt === null || j.dt === dtIdx) && st.t >= j.from && st.t < j.until);
    }

    function step() {
      const ctx = st.ctx; const t = st.t; const h = Math.floor(t / 60) % 24; const m = ctx.month; const dtH = 0.25;
      const C = st.controls; const pg = st.mode === 'padosigrid' && C.service;
      let delta = ctx.delta[h];
      const sf = activeInj('shortfall'); if (sf) delta = Math.max(delta, sf.value);
      const heatInj = activeInj('heat'); const heat = ctx.heat * (heatInj ? heatInj.value : 1);
      const cloudInj = activeInj('cloud'); const solar = ctx.solarPU[h] * (cloudInj ? (1 - cloudInj.value) : 1);
      const feederOut = !!(activeInj('trip') || activeInj('emergency'));
      const commsLost = !!activeInj('comms');
      const forecastOk = ctx.forecastHit && !commsLost;
      // rotation in baseline: which DTs are off this hour
      const nOff = Math.ceil(delta * N - 1e-9);
      const rotStart = (st.rotIdx + h * nOff) % N;
      const offSet = new Set(); for (let k = 0; k < nOff; k++) offSet.add((rotStart + k) % N);
      const price = ctx.price[h];
      let feederD = 0, feederGrid = 0, feederServed = 0;

      feeder.dts.forEach((d, i) => {
        const s = st.dts[i]; const ctl = st.dtCtl[i];
        const hhM = HH_SHAPE[h] * SEASON[m] * heat;
        const Dhh = d.hh * hhM, Dsh = d.shops * SHOP_SHAPE[h], Dcr = d.crit * (h >= 18 && h <= 22 ? 1.2 : 1);
        const erBase = (h >= 20 || h < 2) ? d.er * ER_KWH / 6 : 0;
        const Dbase = Dhh + Dsh + Dcr + erBase;
        let D = Dbase;
        const flexOn = pg && C.dr;
        if (flexOn) {
          const erPg = erBase * (1 - ER_SHIFT) + ((h >= 11 && h < 16) ? d.er * ER_KWH * ER_SHIFT / 5 : 0);
          const shiftOut = (h >= 18 && h < 23 && forecastOk && C.drApproved) ? FLEX_HH * 0.5 * Dhh : 0;
          let sumEve = 0; for (let k = 18; k < 23; k++) sumEve += HH_SHAPE[k];
          const shiftIn = (h >= 11 && h < 16 && forecastOk && C.drApproved) ? FLEX_HH * 0.5 * d.hh * sumEve * SEASON[m] * heat / 5 : 0;
          D = Dbase - erBase + erPg - shiftOut + shiftIn;
          st.acc.shifted += (shiftOut + Math.max(0, erBase - erBase * (1 - ER_SHIFT))) * dtH;
        }
        const ltf = !!activeInj('ltfault', i) || ctl.isolated;
        const capW = ctl.capOverride || C.lifelineW;
        const hubAvail = pg && C.hubs && ctl.hubMode !== 'offline';
        const canDischarge = hubAvail && ctl.hubMode !== 'charge';
        let outFrac = 0, life = false, batt = 0, charge = 0, served = 0, label = 'normal', cap = null, Lref = D;
        const smin = 0.05 * d.hubKWh, reserve = 0.35 * d.hubKWh;
        const eAv = Math.max(0, s.soc - smin) * Math.sqrt(RTE);
        const isl = (frac) => {
          const base = Math.max(hhM * (1 - FLEX_HH), 1e-3);
          return Dcr + d.hh * cappedMean(base, frac) + d.shops * Math.min(SHOP_SHAPE[h], frac * 1.66);
        };
        if (!pg) {
          // ---- status quo: rotational shedding, full blackouts ----
          if (ltf || feederOut) outFrac = 1; else if (delta > 0) outFrac = offSet.has(i) ? 1 : 0;
          served = D * (1 - outFrac); label = outFrac >= 1 ? 'outage' : 'normal';
          s.grid = served;
        } else if (ltf) {
          outFrac = 1; served = 0; label = ctl.isolated ? 'maintenance' : 'outage';
        } else if (feederOut) {
          if (C.islanding && ctl.islandPermit && canDischarge && eAv > 0.5) {
            const L = isl(0.15); Lref = L;
            const avail = Math.min(d.hubKW, eAv / dtH);
            life = true; label = 'island'; cap = 150;
            if (avail >= L) batt = L; else {
              batt = avail; const hhPart = Math.max(L - Dcr - d.shops * Math.min(SHOP_SHAPE[h], 0.25), 1e-6);
              outFrac = clamp((L - avail) / hhPart, 0, 1);
            }
            served = batt;
          } else { outFrac = 1; served = 0; label = 'outage'; }
        } else if (delta > 0) {
          const Cap = (1 - delta) * Dbase; const need = D - Cap;
          if (need <= 0) { served = D; }
          else {
            // estimate remaining event energy need (look-ahead from forecast)
            let eNeed = 0;
            for (let k = h; k < Math.min(h + 6, 24); k++) { const dl = ctx.delta[k]; if (dl <= 0 && k > h) break; eNeed += Math.max(0, D - (1 - Math.max(dl, delta)) * Dbase); }
            const availKW = canDischarge ? Math.min(d.hubKW, eAv / dtH) : 0;
            const Lc = C.lifeline ? (Dcr + d.hh * ((1 - PLUS_SHARE) * cappedMean(Math.max(hhM * (1 - FLEX_HH), 1e-3), capW / 1000) + PLUS_SHARE * cappedMean(Math.max(hhM * (1 - FLEX_HH), 1e-3), Math.max(capW, 500) / 1000)) + d.shops * Math.min(SHOP_SHAPE[h], 0.5)) : D;
            const batteryFirst = !C.lifeline || (eAv >= eNeed) || !forecastOk;
            if (C.lifeline) Lref = Lc;
            if (batteryFirst) {
              batt = Math.min(availKW, need); const rem = need - batt;
              if (rem > 1e-6) {
                if (C.lifeline) {
                  life = true; cap = capW; const red = D - Lc;
                  if (rem > red) { const hhPart = Math.max(Lc - Dcr - d.shops * Math.min(SHOP_SHAPE[h], 0.5), 1e-6); outFrac = clamp((rem - red) / hhPart, 0, 1); }
                  served = Math.min(D, Cap + batt);
                } else { outFrac = clamp(rem / D, 0, 1); served = D * (1 - outFrac); }
              } else served = D;
            } else {
              life = true; cap = capW;
              const need2 = Math.max(0, Lc - Cap);
              let hoursLeft = 0; for (let k = h; k < 24 && ctx.delta[k] > 0; k++) hoursLeft++;
              hoursLeft = Math.max(1, hoursLeft);
              batt = Math.min(availKW, need2, Math.max(eAv / hoursLeft, need2 * 0.5));
              const rem = need2 - batt;
              if (rem > 1e-6) { const hhPart = Math.max(Lc - Dcr - d.shops * Math.min(SHOP_SHAPE[h], 0.5), 1e-6); outFrac = clamp(rem / hhPart, 0, 1); }
              served = Math.min(Lc, Cap + batt);
            }
          }
          label = outFrac >= 0.999 ? 'outage' : (life ? 'lifeline' : (batt > 0.1 ? 'support' : 'normal'));
        } else {
          served = D;
          if (hubAvail && h >= 10 && h < 16 && s.soc < d.hubKWh && ctl.hubMode !== 'discharge') {
            charge = Math.max(0, Math.min(d.hubKW * (0.4 + 0.6 * clamp(solar, 0, 1)), (d.hubKWh - s.soc) / Math.sqrt(RTE) / dtH, 0.75 * d.peak - served));
          }
          if (canDischarge && ctl.hubMode !== 'hold' && h >= 18 && h < 23 && s.soc > reserve) {
            const rr = Math.min(d.hubKW, (s.soc - reserve) * Math.sqrt(RTE) / Math.max(1, (23 - h)) );
            batt = Math.min(rr, D * 0.6); st.acc.arb += batt * dtH;
          }
          label = charge > 0.5 ? 'charging' : (batt > 0.5 ? 'peak-shave' : 'normal');
        }
        if (pg) {
          s.soc = clamp(s.soc - batt * dtH / Math.sqrt(RTE) + charge * dtH * Math.sqrt(RTE), 0, d.hubKWh);
          s.thru += batt * dtH; st.acc.thru += batt * dtH;
          s.soh = Math.max(0.6, s.soh - batt * dtH * 0.6e-6);
          s.grid = (ltf || feederOut) ? 0 : Math.max(0, served - batt) + charge;
        }
        // physics-lite indicators
        const loadKVA = s.grid / 0.92; s.loading = loadKVA / d.kva;
        const imb = Math.max(...d.phase) / (d.phase.reduce((a, b) => a + b, 0) / 3);
        s.volt = (ltf || feederOut) && label !== 'island' ? 0 : clamp(1.0 - 0.07 * Math.pow(s.loading * imb, 1.4), 0.86, 1.02);
        const amb = AMBIENT[m] + 3 * Math.sin((h - 9) / 24 * 2 * Math.PI) + (heatInj ? 4 : 0);
        s.temp = s.temp + (amb + 0.18 * Math.abs(batt - charge) - s.temp) * 0.35;
        // accounting
        const eventy = delta > 0 || feederOut;
        if (eventy) { st.acc.need += D * dtH; st.acc.servedEvt += served * dtH; }
        const unserved = Math.max(0, D - served);
        const blackoutE = outFrac * (life ? Lref : D);
        st.acc.ens += blackoutE * dtH; st.acc.perDt[i].ens += blackoutE * dtH; st.acc.curtailed += Math.max(0, unserved - blackoutE) * dtH;
        st.acc.outHH += outFrac * d.hh * dtH; st.acc.perDt[i].outH += outFrac * dtH;
        if (life && outFrac < 1) { st.acc.lifeHH += (1 - outFrac) * d.hh * dtH; st.acc.perDt[i].lifeH += (1 - outFrac) * dtH; }
        const isOut = outFrac > 0.001;
        if (isOut && !s.prevOut) st.acc.interrupt += outFrac * d.hh;
        s.prevOut = isOut;
        if (h >= 18 && h < 23) st.acc.eveGrid += s.grid * dtH;
        st.acc.energy += s.grid * dtH;
        if (s.state !== label && cfg.live) log(label, `${d.id} ${d.name}: ${labelText(label)}`, i);
        Object.assign(s, { state: label, D, served, batt: batt - charge, outFrac, lifeFrac: life ? 1 - outFrac : 0, cap });
        feederD += D; feederGrid += s.grid; feederServed += served;
      });
      st.acc.peakGrid = Math.max(st.acc.peakGrid, feederGrid);
      st.feeder = { D: feederD, grid: feederGrid, served: feederServed, delta, price, solar, feederOut, commsLost, supplyCap: feederOut ? 0 : feeder.dts.reduce((a, d, i) => a + (1 - delta) * (st.dts[i].D || 0), 0) };
      if (cfg.live) updateAlarms();
      st.t += 15;
      if (st.t >= 1440) { st.t = 0; st.day++; st.rotIdx = (st.rotIdx + 3) % N; }
      return st;
    }

    function updateAlarms() {
      const list = [];
      feeder.dts.forEach((d, i) => {
        const s = st.dts[i];
        if (s.state === 'outage') list.push({ sev: 'critical', dt: i, code: 'OUTAGE', msg: `${d.id} ${d.name}: supply lost` });
        if (s.state === 'island') list.push({ sev: 'warning', dt: i, code: 'ISLAND', msg: `${d.id}: running as island on hub battery` });
        if (s.soc / d.hubKWh < 0.15 && st.controls.hubs) list.push({ sev: 'warning', dt: i, code: 'SOC_LOW', msg: `${d.id}: hub charge ${(s.soc / d.hubKWh * 100).toFixed(0)}%` });
        if (s.temp > 42) list.push({ sev: 'warning', dt: i, code: 'TEMP', msg: `${d.id}: battery ${s.temp.toFixed(1)} °C` });
        if (s.loading > 0.9) list.push({ sev: 'warning', dt: i, code: 'DT_LOAD', msg: `${d.id}: transformer at ${(s.loading * 100).toFixed(0)}% of rating` });
        if (s.volt > 0 && s.volt < 0.94) list.push({ sev: 'warning', dt: i, code: 'VOLT', msg: `${d.id}: voltage ${(s.volt * 230).toFixed(0)} V (below −6% band)` });
      });
      if (st.feeder.commsLost) list.push({ sev: 'info', dt: null, code: 'COMMS', msg: 'Cloud link lost: hubs running on edge rules' });
      st.alarms = list;
    }

    function labelText(l) { return ({ normal: 'normal supply', outage: 'supply lost', lifeline: 'Lifeline Band active', island: 'islanded on hub', support: 'hub supporting shortfall', charging: 'hub charging on solar', 'peak-shave': 'hub shaving evening peak', maintenance: 'isolated for maintenance' })[l] || l; }

    return { feeder, st, step, setDay, log, labelText, resetAcc };
  }

  // ---------- annual back-test (used in Node to build history.json) ----------
  function backtest(opts) {
    const feeder = buildFeeder(2047);
    const price = opts.fyPrice; const days = Math.floor(price.length / 24);
    const solarM = opts.vizagSolarMonthly; const start = new Date(opts.fyStart + 'T00:00:00');
    const r = rng(2047);
    // stochastic grid events, same for both runs
    const ev = [];
    for (let d = 0; d < days; d++) {
      const date = new Date(start.getTime() + d * 864e5); const month = date.getMonth();
      const e = { emergency: [], trip: [], lt: [] };
      if (r() < 2 / 30) { const s = [17, 18, 19, 20, 21, 14, 10][randint(r, 0, 6)]; e.emergency.push([s * 60, (s + randint(r, 1, 3)) * 60]); }
      if (r() < 2 / 30) { const s = randint(r, 0, 22); e.trip.push([s * 60, (s + randint(r, 1, 2)) * 60]); }
      for (let i = 0; i < 10; i++) if (r() < 1.5 / 30) { const s = randint(r, 0, 21); const du = randint(r, 1, 3); e.lt.push([i, s * 60, (s + du) * 60, du]); }
      ev.push({ month, date: date.toISOString().slice(0, 10), forecastHit: r() < 0.85, e });
    }
    function run(mode, size) {
      const eng = createEngine({ feeder, mode, seed: 5 });
      if (size) feeder.dts.forEach(d => { d.hubKWh = size[0]; d.hubKW = size[1]; });
      eng.st.dts.forEach((s, i) => s.soc = 0.6 * feeder.dts[i].hubKWh);
      const monthly = Array.from({ length: 12 }, () => ({ curtailed: 0, outHH: 0, lifeHH: 0, ens: 0, need: 0, servedEvt: 0, interrupt: 0, thru: 0, arb: 0, shifted: 0, eveGrid: 0, energy: 0, peak: 0, deltaH: 0 }));
      const perDt = feeder.dts.map(() => ({ outH: 0, lifeH: 0, ens: 0 }));
      const daily = [];
      for (let d = 0; d < days; d++) {
        const E = ev[d]; const p = price.slice(d * 24, d * 24 + 24);
        const ctx = dayContext({ month: E.month, price: p, solarPU: solarM[E.month + 1], forecastHit: E.forecastHit, seed: d });
        eng.setDay(ctx);
        eng.st.injections = [];
        E.e.emergency.forEach(([a, b]) => eng.st.injections.push({ type: 'emergency', from: a, until: b }));
        E.e.trip.forEach(([a, b]) => eng.st.injections.push({ type: 'trip', from: a, until: b }));
        E.e.lt.forEach(([i, a, b, du]) => eng.st.injections.push({ type: 'ltfault', dt: i, from: a, until: mode === 'padosigrid' && du >= 2 ? b - 60 : b }));
        for (let k = 0; k < 96; k++) eng.step();
        const A = eng.st.acc, M = monthly[E.month];
        ['outHH', 'lifeHH', 'ens', 'curtailed', 'need', 'servedEvt', 'interrupt', 'thru', 'arb', 'shifted', 'eveGrid', 'energy'].forEach(k => M[k] += A[k]);
        M.peak = Math.max(M.peak, A.peakGrid); M.deltaH += ctx.delta.filter(x => x > 0).length;
        A.perDt.forEach((p2, i) => { perDt[i].outH += p2.outH; perDt[i].lifeH += p2.lifeH; perDt[i].ens += p2.ens; });
        daily.push({ date: E.date, outHH: +A.outHH.toFixed(1), lifeHH: +A.lifeHH.toFixed(1), ens: +A.ens.toFixed(1), eveGrid: +A.eveGrid.toFixed(0), peak: +A.peakGrid.toFixed(1), thru: +A.thru.toFixed(1), deltaH: ctx.delta.filter(x => x > 0).length, alert: E.forecastHit });
      }
      return { monthly, perDt, daily, soh: eng.st.dts.map(s => +s.soh.toFixed(4)), thruPerHub: eng.st.dts.map(s => +s.thru.toFixed(0)) };
    }
    return { feeder, run, ev, days };
  }

  const api = { rng, buildFeeder, createEngine, dayContext, deltaFromPrice, backtest, HH_SHAPE, SHOP_SHAPE, SEASON, AMBIENT, cappedMean, PLUS_SHARE, FLEX_HH, ER_KWH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PG = api;
})(typeof window !== 'undefined' ? window : globalThis);
