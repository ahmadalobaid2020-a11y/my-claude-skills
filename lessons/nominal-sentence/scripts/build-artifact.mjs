// Assembles the Vite output into one self-contained HTML fragment (lesson.html) for publishing.
import { readFileSync, writeFileSync } from 'node:fs';

const js = readFileSync('dist/app.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const css = readFileSync('dist/app.css', 'utf8');
const fonts =
  'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Reem+Kufi:wght@500;700&display=swap';

const html = `<title>مختبر الجملة الاسمية</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="${fonts}">
<style>${css}</style>
<div id="root"></div>
<script type="module">${js}</script>
`;
writeFileSync('lesson.html', html);
console.log(`lesson.html ${(html.length / 1024).toFixed(0)} KB`);
