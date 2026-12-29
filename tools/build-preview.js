'use strict';
// Builds preview.html: the real artwork and animation on a pretend desktop, in one file.
const fs = require('node:fs');
const path = require('node:path');
const { KINDS } = require('../src/scheduler');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, 'src/renderer', f), 'utf8');

const images = {};
for (const name of ['muruga', 'peacock', 'ride']) {
  const [type, ext] = name === 'ride' ? ['video/webm', 'webm'] : ['image/webp', 'webp'];
  images[name] = `data:${type};base64,` + fs.readFileSync(path.join(root, 'src/renderer/img', `${name}.${ext}`)).toString('base64');
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vel Buddy preview</title>
<meta name="claude:search" content="A clickable preview of Vel Buddy, a desktop reminder buddy where Muruga flies in on a peacock to ask about water, stretching and eye rest. Pick a reminder and answer Yes or No.">
<style>
${read('buddy.css')}
body { margin: 0; padding: 20px; background: #15120f; color: #f6ead8; font-family: system-ui, "Segoe UI", sans-serif; }
main { max-width: 960px; margin: 0 auto; }
h1 { font-size: 22px; margin: 0 0 4px; }
p.sub { margin: 0 0 14px; opacity: .75; }
.controls { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.controls button { padding: 9px 14px; border-radius: 10px; border: 1px solid #d9a22b; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.controls button:disabled { opacity: .45; cursor: default; }
.desktop { position: relative; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 14px; background: linear-gradient(140deg, #1f4e6b, #6c4a7d 60%, #c9774f); }
.win { position: absolute; left: 6%; top: 8%; width: 52%; height: 62%; border-radius: 8px; background: #fbfbfb; opacity: .93; }
.win i { display: block; height: 2.2%; margin: 5% 8%; background: #d5d8de; border-radius: 4px; }
.bar { position: absolute; inset: auto 0 0 0; height: 7%; background: #101014d9; }
/* The app's window covers a whole screen; shrink a 1440px-wide one to fit this pretend screen. */
.holder { position: absolute; left: 0; top: 0; transform-origin: top left; }
.holder #stage { width: 100%; height: 100%; }
</style>
</head>
<body>
<main>
  <h1>Vel Buddy preview</h1>
  <p class="sub">The app's own artwork and animation. Pick a reminder, then answer Yes or No.</p>
  <div class="controls"></div>
  <div class="desktop">
    <div class="win"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="bar"></div>
    <div class="holder"><div id="stage"></div></div>
  </div>
</main>
<script>
window.VEL_IMG = ${JSON.stringify(images)};
${read('art.js')}
${read('buddy.js')}
const KINDS = ${JSON.stringify(KINDS)};
const desktop = document.querySelector('.desktop');
const holder = document.querySelector('.holder');
const fit = () => {
  const k = desktop.clientWidth / 1440;
  holder.style.width = 1440 + 'px';
  holder.style.height = desktop.clientHeight * 0.93 / k + 'px';
  holder.style.transform = 'scale(' + k + ')';
};
fit();
new ResizeObserver(fit).observe(desktop);
const buddy = window.VelBuddy.createBuddy(document.getElementById('stage'));
const controls = document.querySelector('.controls');
async function come(kind) {
  controls.querySelectorAll('button').forEach((b) => (b.disabled = true));
  await buddy.visit(KINDS[kind]);
  controls.querySelectorAll('button').forEach((b) => (b.disabled = false));
}
for (const [kind, k] of Object.entries(KINDS)) {
  const b = document.createElement('button');
  b.textContent = k.title;
  b.onclick = () => come(kind);
  controls.appendChild(b);
}
setTimeout(() => come('water'), 500);
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'preview.html'), html);
console.log('preview.html written');
