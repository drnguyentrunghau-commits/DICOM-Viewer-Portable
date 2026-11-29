import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(fileURLToPath(new URL('./app/', import.meta.url)));
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    send(res, 400, 'Bad request');
    return;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(appRoot, relativePath);
  if (filePath !== appRoot && !filePath.startsWith(`${appRoot}${path.sep}`)) {
    send(res, 403, 'Forbidden');
    return;
  }

  try {
    const data = await readFile(filePath);
    send(
      res,
      200,
      req.method === 'HEAD' ? undefined : data,
      {
        'Content-Length': data.byteLength,
        'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      },
    );
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      send(res, 500, 'Internal server error');
      return;
    }

    if (path.extname(filePath)) {
      send(res, 404, 'Not found');
      return;
    }

    try {
      const index = await readFile(path.join(appRoot, 'index.html'));
      send(
        res,
        200,
        req.method === 'HEAD' ? undefined : index,
        {
          'Content-Length': index.byteLength,
          'Content-Type': mimeTypes['.html'],
        },
      );
    } catch {
      send(res, 404, 'Not found');
    }
  }
});

server.on('error', (error) => {
  console.error(`Cannot start DICOM MPR Viewer: ${error.message}`);
  process.exitCode = 1;
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}`;
  console.log('DICOM MPR Viewer portable is running.');
  console.log(`Open: ${url}`);
  console.log('Keep this window open. Press Ctrl+C to stop.');

  if (process.argv.includes('--open')) {
    const browser = spawn('cmd.exe', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    browser.on('error', () => {});
    browser.unref();
  }
});
