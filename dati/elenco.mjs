// Scrive docs/paesi.md: l'elenco completo dei Paesi con link e note, da leggere anche senza il mappamondo.
//   npm run elenco
import fs from 'node:fs';
import { aree, meta } from './dati.mjs';
import { COLORI, quanti, riepilogo, schede } from './genera.mjs';

const PALLINO = { verde: '🟢', blu: '🔵', arancione: '🟠', rosso: '🔴' };
const SIGNIFICATO = {
  verde: 'Pubblico, senza registrazione',
  blu: 'Pubblico e gratuito, con registrazione',
  arancione: 'In teoria gratuito, ma difficile da reperire',
  rosso: 'Difficile o impossibile da reperire',
};
const CONTROLLO = { aperto: 'aperto', elenco: 'da provare', muto: 'non risponde' };
const ancora = (titolo) => titolo.toLowerCase().replaceAll(' ', '-');

const testo = (s) => {
  if (s.colore === 'rosso') return `${s.motivo} **Come fare:** ${s.come}${s.nota ? ' ' + s.nota : ''}`;
  return [s.come, s.nota].filter(Boolean).join(' ');
};

const righe = [
  '# Tutti i Paesi',
  '',
  `I ${schede.length} Paesi e territori del mappamondo, con chi pubblica l’AIP, i link ufficiali e le note. Dati del ${meta.dati_del}.`,
  '',
  '| | Significato | Quanti |',
  '|---|---|---:|',
  ...COLORI.map((c) => `| ${PALLINO[c]} | ${SIGNIFICATO[c]} | ${quanti(c)} |`),
  '',
  'La colonna **Sito** dice com’è andato il controllo: *aperto* se il sito è stato aperto davvero, *da provare* se il',
  'link viene dagli elenchi di EUROCONTROL ed Embry-Riddle, *non risponde* se il sito non si apriva o bloccava l’accesso.',
  '',
  `Vai a: ${Object.keys(aree).map((a) => `[${a}](#${ancora(a)})`).join(', ')}.`,
];

for (const area of Object.keys(aree)) {
  const qui = schede.filter((s) => s.area === area);
  righe.push('', `## ${area}`, '', '| | Paese | Chi lo pubblica | Link | Sito |', '|---|---|---|---|---|');
  for (const s of qui) {
    const link = s.link.map((l) => `[${l.testo.replace(/^EAD Basic.*/, 'EAD Basic')}](${l.url})`).join('<br>');
    righe.push(`| ${PALLINO[s.colore]} | ${s.nome} | ${s.ente} | ${link || 'nessuno'} | ${link ? CONTROLLO[s.controllo] : ''} |`);
  }

  // Paesi con la stessa nota (per esempio i 17 dell’ASECNA) finiscono in una voce sola
  const note = new Map();
  for (const s of qui.filter(testo)) {
    const chiave = PALLINO[s.colore] + testo(s);
    note.set(chiave, { ...s, nomi: [...(note.get(chiave)?.nomi ?? []), s.nome] });
  }
  const inOrdine = [...note.values()].sort((a, b) => COLORI.indexOf(b.colore) - COLORI.indexOf(a.colore));
  righe.push('', `### Note: ${area}`, '', ...inOrdine.map((n) => `- ${PALLINO[n.colore]} **${n.nomi.join(', ')}.** ${testo(n)}`));
}

righe.push('', '---', '', "Pagina generata da `dati/dati.mjs` con `npm run elenco`: per correggerla cambia i dati, non questo file.", '');
fs.writeFileSync(new URL('../docs/paesi.md', import.meta.url), righe.join('\n'));
console.log(`docs/paesi.md, ${riepilogo}`);
