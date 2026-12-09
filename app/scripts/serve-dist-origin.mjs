/**
 * Minimal static origin server for the Netlify runtime integration suite.
 *
 * `netlify dev` proxies to this server, so Netlify's redirect engine, Functions
 * and Edge Functions all still run exactly as configured; only the origin that
 * serves the built files is ours. The CLI's own built-in static server rejects
 * the internal request that an Edge Function's `context.next()` issues, which
 * made every pass-through and post-authorisation response come back as
 * {"statusCode":403,"error":"Forbidden"} regardless of the session.
 *
 * Usage: node scripts/serve-dist-origin.mjs <distDir> <port>
 */

import fs from 'fs';
import http from 'http';
import path from 'path';

const distDir = path.resolve(process.argv[2]);
const port = Number(process.argv[3] || 5099);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://localhost:${port}`).pathname);
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  const candidate = path.join(distDir, pathname);
  const resolved = path.resolve(candidate);

  // Refuse anything that escapes the publish directory.
  if (resolved !== distDir && !resolved.startsWith(distDir + path.sep)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  let filePath = resolved;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.statusCode = 404;
    res.end('Not Found');
    return;
  }

  const data = fs.readFileSync(filePath);
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Content-Length', Buffer.byteLength(data));
  res.end(data);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[dist-origin] serving ${distDir} on http://127.0.0.1:${port}`);
});
