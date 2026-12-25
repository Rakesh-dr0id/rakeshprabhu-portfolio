// Builds the same components and scenes into one small folder that runs without a server.
// Usage: node tools/preview.mjs <folder>
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const out = path.resolve(process.argv[2] ?? 'preview');
const root = path.resolve(import.meta.dirname, '..');
await mkdir(path.join(out, 'fonts'), { recursive: true });
const common = { bundle: true, tsconfig: path.join(root, 'tsconfig.json'), absWorkingDir: root, logLevel: 'error', jsx: 'automatic' };

const tmp = path.join(out, '.site.cjs');
await build({
  ...common, platform: 'node', format: 'cjs', outfile: tmp,
  stdin: { resolveDir: root, loader: 'tsx', contents: `
    import { renderToStaticMarkup } from 'react-dom/server';
    import { Site } from '@/components/Site';
    import { person } from '@/data/site';
    export const html = renderToStaticMarkup(<Site />);
    export { person };` },
});
const { html, person } = createRequire(import.meta.url)(tmp);
await rm(tmp);
await build({
  ...common, format: 'iife', target: 'es2022', minify: true, outfile: path.join(out, 'world.js'),
  stdin: { resolveDir: root, loader: 'ts', contents: `import { startWorld } from '@/world/start'; startWorld();` },
});
const css = await readFile(path.join(root, 'src/app/globals.css'), 'utf8');
await writeFile(path.join(out, 'site.css'), css);
await cp(path.join(root, 'src/app/fonts/AnekLatin.woff2'), path.join(out, 'fonts/AnekLatin.woff2'));
await cp(path.join(root, 'public'), out, { recursive: true });
await writeFile(path.join(out, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${person.title}</title>
<meta name="claude:search" content="Rakesh Prabhu's 3D developer portfolio: scroll to drive an auto-rickshaw along one road in Tamil Nadu, from sunset to sunrise, with every project as a stop. Pick up marigolds for the garland at the end, find nine things to finish a kolam, and win a small game at every stop: pass an audit, stack a tower, catch a launch kit, find the lying puppet, tune a radio dish, step out of a loop. Professional, Personal and Contact areas.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${person.description}">
<meta name="theme-color" content="${person.room.dark}">
<link rel="stylesheet" href="site.css">
</head>
<body>
${html}
<script src="world.js" defer></script>
<script>
// Only on the private preview page, whose frame blocks ordinary downloads: hand the file over its own way.
{
  const ready = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  let give = null; ready.then((d) => { give = d; });
  const file = fetch('${person.resume}').then((r) => r.blob()).catch(() => null);
  for (const a of document.querySelectorAll('a[download]')) a.addEventListener('click', (e) => {
    if (!give) return;
    e.preventDefault();
    file.then((data) => data && give.save({ filename: '${person.resume}', data })).catch(() => {});
  });
}
</script>
</body>
</html>
`);
console.log('Preview written to', out);
