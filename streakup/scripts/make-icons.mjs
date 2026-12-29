// Regenerate app icons: node scripts/make-icons.mjs
import { chromium } from 'playwright';

const mark = (frame) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
${frame}
<rect x="15" y="36" width="9" height="13" rx="2" fill="#F3F3F5"/>
<rect x="27.5" y="26" width="9" height="23" rx="2" fill="#F3F3F5"/>
<rect x="40" y="15" width="9" height="34" rx="2" fill="#9C90F5"/></svg>`;

const files = [
  ['icon.png', 1024, mark('<rect width="64" height="64" fill="#17181D"/>'), 0],
  ['adaptive-icon.png', 1024, mark(''), 200],
  ['splash.png', 512, mark(''), 0],
  ['favicon.png', 64, mark('<rect width="64" height="64" rx="14" fill="#17181D"/>'), 0],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, svg, pad] of files) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><div style="padding:${pad}px;width:${size - pad * 2}px;height:${size - pad * 2}px">${svg}</div>`);
  await page.screenshot({ path: `assets/${name}`, omitBackground: true });
}
await browser.close();
