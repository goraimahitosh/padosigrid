// Build: inline styles + app scripts into dist/index.html, copy datasets to dist/data
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const css = R('node_modules/leaflet/dist/leaflet.css').replace(/url\(images\/[^)]+\)/g, 'none') + '\n' + R('src/styles.css');
const js = ['src/engine.js', 'src/core.js', 'src/map.js', 'src/pages_ops.js', 'src/pages_insight.js', 'src/pages_apps.js', 'src/main.js'].map(f => `/* ---- ${f} ---- */\n` + R(f)).join('\n');
const html = `<title>PadosiGrid Control Centre</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="PadosiGrid prototype: neighbourhood flexibility for DISCOMs — live feeder simulation, India network map, analytics, controls, household and field apps.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+Condensed:wght@600&family=IBM+Plex+Sans:wght@400;500;600&family=Noto+Sans+Telugu:wght@400;600&display=swap">
<style>
${css}
</style>
<div id="app" style="height:100%"><div id="boot"><div style="display:flex;gap:10px;align-items:center;color:#6E7C75;font:14px system-ui">Loading PadosiGrid…</div></div></div>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js"></script>
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
${js}
</script>
`;
fs.mkdirSync(path.join(__dirname, 'dist/data'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.fragment.html'), html);
for (const f of fs.readdirSync(path.join(__dirname, 'data'))) fs.copyFileSync(path.join(__dirname, 'data', f), path.join(__dirname, 'dist/data', f));
console.log('dist/index.fragment.html', (html.length / 1024).toFixed(0) + ' KB');
