# PadosiGrid — working prototype

Neighbourhood flexibility for Indian DISCOMs: forecasting, load shifting, shared second-life storage and a fair "Lifeline Band", run at each distribution transformer.

## What is in this folder

| Path | What it is |
|---|---|
| `dist/` | The built web app, ready for Netlify (drag the folder onto app.netlify.com/drop, or `netlify deploy --prod --dir dist`). Locally: `npm run serve` and open `http://localhost:8000`. |
| `src/engine.js` | Simulation and dispatch engine (15-minute steps). Used by the browser for the live view and by Node for the 365-day back-test. |
| `src/core.js` | Live simulation controller, roles, router, shell, shared widgets. |
| `src/map.js` | Network map: India → Andhra Pradesh → pilot feeder, drawn from GeoJSON with Leaflet. |
| `src/pages_ops.js` | Overview, network map, live feeder (single-line view), forecast & demand response. |
| `src/pages_insight.js` | Analytics, hub fleet, settlement, control panel, alarms & audit. |
| `src/pages_apps.js` | Household app, Urja Sakhi field app, ward transparency board. |
| `src/styles.css` | Design tokens (light and dark) and components. |
| `tools_history.js` | Rebuilds `data/history.json` (365-day back-test + battery size sweep). |
| `build.js` | Inlines styles and scripts into `dist/index.html` and copies the datasets. |
| `data/` | Datasets (see below). |

Build: `npm install && npm run backtest && npm run build`. `build.js` writes `dist/index.fragment.html` (the body-only page used for Claude artifacts); `dist/index.html` is the standalone version with a full `<head>` for static hosting.

## Data

| File | Source | Real / simulated |
|---|---|---|
| `market.json` → replay days, FY2024-25 hourly prices | IEX Real-Time Market 15-minute snapshot, Apr 2022–Jun 2025 (open GitHub dataset `nandanrajesh/Indian-Real-Time-Market-Analysis`) | Real |
| `market.json` → national hourly demand | All-India hourly demand met, 2019–Apr 2024, Grid-India (POSOCO) compiled dataset (`hourlyLoadDataIndia.csv`) | Real |
| `market.json` → solar profiles | pvlib clear-sky irradiance for Visakhapatnam and central India × monthly cloud climatology × installed capacity | Modelled |
| `states_psp.json` | Grid-India daily power-supply-position reports FY2022-23, state-wise peak, energy met and shortage (open GitHub dataset `AirikMajee/Renewable-Energy-Forecasting`, OCR-parsed) | Real (some states incomplete) |
| `india_states.geojson`, `ap_districts.geojson` | India district boundaries (`udit-001/india-maps-data`), dissolved to states and simplified | Real |
| `history.json` | PadosiGrid engine back-test, 365 days, shortfalls derived hour-by-hour from the real FY2024-25 IEX prices | Simulated on real price signals |
| Feeder layout, households, tickets | Generated with a seeded random generator | Sample |

## Key result (back-test)

Blackout hours per home per month fall from 50.0 (rotational shedding) to 7.2 with PadosiGrid (−86%); supply availability rises from 93.2% to 99.0%.
