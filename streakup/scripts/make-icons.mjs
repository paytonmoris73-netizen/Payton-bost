// Regenerate app icons: node scripts/make-icons.mjs
import { chromium } from 'playwright';

const mark = (frame) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A2250"/><stop offset="1" stop-color="#101522"/></linearGradient>
<linearGradient id="l" x1="8" y1="52" x2="56" y2="12" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8B6CFF"/><stop offset="1" stop-color="#A6E1FF"/></linearGradient></defs>
${frame}
<path d="M13 47H23V36H34V26H44" stroke="url(#l)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<circle cx="50" cy="16" r="5" fill="#A6E1FF"/></svg>`;

const files = [
  ['icon.png', 1024, mark('<rect width="64" height="64" fill="url(#b)"/>'), 0],
  ['adaptive-icon.png', 1024, mark(''), 200],
  ['splash.png', 512, mark(''), 0],
  ['favicon.png', 64, mark('<rect width="64" height="64" rx="14" fill="url(#b)"/>'), 0],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, svg, pad] of files) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><div style="padding:${pad}px;width:${size - pad * 2}px;height:${size - pad * 2}px">${svg}</div>`);
  await page.screenshot({ path: `assets/${name}`, omitBackground: true });
}
await browser.close();
