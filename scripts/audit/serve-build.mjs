// Serves a capture build, so the rig records what a build shows rather than the dev server:
//   NODE_ENV=development npx vite build --mode development --outDir <folder>   (keeps window.__theo)
//   node scripts/audit/serve-build.mjs <folder> <port>
// The rig reads a few of the game's rule modules by path; those are bundled from this tree's src/ on request.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { rolldown } from 'rolldown';
const [dir, port] = [path.resolve(process.argv[2]), +process.argv[3]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const modules = new Map();
const module = (p) => { if (!modules.has(p)) modules.set(p, rolldown({ input: path.join(process.cwd(), p) }).then((b) => b.generate({ format: 'esm' })).then((o) => o.output[0].code)); return modules.get(p) };
http.createServer(async (q, s) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  try {
    if (/^\/src\/[\w/]+\.ts$/.test(p)) { s.setHeader('Content-Type', 'text/javascript'); return s.end(await module(p)) }
    const f = path.join(dir, p === '/' ? 'index.html' : p);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { s.statusCode = 404; return s.end() }
    s.setHeader('Content-Type', TYPES[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(s);
  } catch (e) { console.log(p, e.message); s.statusCode = 500; s.end() }
}).listen(port, '127.0.0.1');
