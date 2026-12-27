// Rifà mappa-alta.json, mappa-bassa.json e nomi.json partendo dai dati originali di Natural Earth.
//   npm run mappa
// Serve solo per cambiare confini o livello di dettaglio: i tre file sono già nel repository.
// Oltre a Node.js serve Python 3 con shapely: pip install -r mappa/requirements.txt
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mapshaper from 'mapshaper';

const ORIGINE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/';
const IMPRONTE = {
  'ne_10m_admin_0_countries_ita.geojson': '36e4d8f5f00b5a9ed9a086ef38e330110d7e9cd8fc3b93f54c739123b80531ec',
  'ne_10m_land.geojson': '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416',
};
// quota di vertici da tenere: di più quando si ingrandisce, pochi per la vista del mondo
const LIVELLI = { alta: '11%', bassa: '1.6%' };

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
fs.mkdirSync('lavoro', { recursive: true });
const python = (script) =>
  execFileSync(process.platform === 'win32' ? 'python' : 'python3', [script], { stdio: 'inherit' });

for (const [nome, attesa] of Object.entries(IMPRONTE)) {
  const file = 'lavoro/' + nome;
  if (!fs.existsSync(file)) {
    const risposta = await fetch(ORIGINE + nome);
    if (!risposta.ok) throw new Error(`${nome}: il server ha risposto ${risposta.status}`);
    fs.writeFileSync(file, Buffer.from(await risposta.arrayBuffer()));
  }
  const impronta = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if (impronta !== attesa) throw new Error(`${nome}: il file non è quello atteso`);
  console.log(`${nome}: controllato`);
}

python('prepara.py');
python('punti.py');
for (const [livello, quota] of Object.entries(LIVELLI)) {
  await mapshaper.runCommands(
    `lavoro/base.geojson -clean snap-interval=0.0005 -simplify ${quota} keep-shapes ` +
      `-o lavoro/${livello}.json format=topojson quantization=200000 force`,
  );
}
python('componi.py');
