// Piccolo server per vedere il sito sul proprio computer: npm run anteprima
// Lo usano anche le prove, che servono il sito sotto /bigAIP/ come fa GitHub Pages.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TIPI = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

export function servi(cartella, { porta = 0, percorso = '/' } = {}) {
  const radice = path.resolve(cartella);
  const server = http.createServer(async (richiesta, risposta) => {
    try {
      const chiesto = decodeURIComponent(new URL(richiesta.url, 'http://localhost').pathname);
      if (!chiesto.startsWith(percorso)) throw new Error('fuori dal sito');
      const file = path.join(radice, chiesto.slice(percorso.length) || 'index.html');
      if (!file.startsWith(radice + path.sep)) throw new Error('fuori dal sito');
      const contenuto = await fs.readFile(file);
      risposta.writeHead(200, { 'content-type': TIPI[path.extname(file)] ?? 'application/octet-stream' });
      risposta.end(contenuto);
    } catch {
      risposta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      risposta.end('non trovato');
    }
  });
  return new Promise((pronto) => {
    server.listen(porta, '127.0.0.1', () => {
      pronto({ indirizzo: `http://127.0.0.1:${server.address().port}${percorso}`, chiudi: () => server.close() });
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { indirizzo } = await servi(process.argv[2] ?? 'dist/sito', { porta: Number(process.argv[3] ?? 8080) });
  console.log(`Apri ${indirizzo}  (Ctrl+C per fermare)`);
}
