import {spawn} from 'node:child_process';
import {request} from 'node:http';

const port = 4174;
const server = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', String(port)], {stdio: 'ignore', shell: process.platform === 'win32'});

function get(pathname) {
  return new Promise((resolve, reject) => {
    const req = request({hostname: '127.0.0.1', port, path: pathname}, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({status: res.statusCode, body}));
    });
    req.on('error', reject);
    req.end();
  });
}

try {
  let response;
  for (let attempt = 0; attempt < 30; attempt++) {
    try { response = await get('/'); break; } catch { await new Promise(r => setTimeout(r, 250)); }
  }
  if (!response || response.status !== 200) throw Error('Preview server did not return index.html');
  for (const marker of ['id="game"', 'type="module"', 'Motoline']) {
    if (!response.body.includes(marker)) throw Error(`index.html is missing ${marker}`);
  }
  if (!/\/assets\/index-[^"']+\.js/.test(response.body)) throw Error('Built application script is missing');
  for (const asset of ['/assets/ui/motoline-logo.svg', '/assets/visuals/alpine-race.webp', '/assets/library/audio/music/redline_rush.ogg']) {
    const assetResponse = await get(asset);
    if (assetResponse.status !== 200) throw Error(`Runtime asset unavailable: ${asset}`);
  }
  console.log('PASS — production preview serves the application shell and runtime assets.');
} finally {
  server.kill();
}
