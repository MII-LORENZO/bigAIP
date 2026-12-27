# Sviluppo

Serve [Node.js](https://nodejs.org/) 20 o successivo. Funziona allo stesso modo su Windows, macOS e Linux.

```sh
git clone https://github.com/MII-LORENZO/bigAIP
cd bigAIP
npm ci
npm run anteprima
```

L'ultimo comando costruisce il sito e lo apre su <http://127.0.0.1:8080/>.

## Comandi

| Comando | Che cosa fa |
|---|---|
| `npm run anteprima` | Costruisce il sito e lo serve sul computer |
| `npm run compila` | Costruisce il sito in `dist/sito` |
| `npm run prove` | Controlla i confini e prova la pagina in un browser vero. Serve Google Chrome |
| `npm run elenco` | Riscrive [docs/paesi.md](paesi.md) partendo dai dati |
| `npm run mappa` | Rifà i confini partendo da Natural Earth |

## Cartelle

| | |
|---|---|
| `app/` | La pagina: HTML, stile, licenze dei componenti. `globo.js` disegna il mappamondo, `app.js` fa il resto |
| `dati/` | I dati dei Paesi e gli script che li controllano |
| `mappa/` | I confini già pronti e gli script per rifarli |
| `prove/` | I test e il piccolo server per l'anteprima |
| `docs/` | Questa documentazione |
| `.github/workflows/` | Pubblicazione del sito e controllo delle modifiche proposte |

## Le prove

`npm run prove` fa due cose:

- controlla che 38 punti noti cadano nel Paese giusto (capitali, enclave, territori lontani, aree contese) e che ogni
  scheda abbia la sua forma sul globo;
- apre la pagina in Chrome, sotto `/bigAIP/` come su GitHub Pages, e ne prova l'uso da computer e da telefono: clic
  lontano dal centro, trascinamento, rotella, ricerca, legenda, aree, tutte le 238 schede, il Paese scelto sempre in
  vista su sei schermi, gli errori nei dati.

Le stesse prove partono da sole su ogni modifica proposta.

## Rifare i confini

Serve solo per cambiare i confini o il livello di dettaglio, perché i file pronti sono già nel repository. Oltre a
Node.js ci vuole Python 3:

```sh
pip install -r mappa/requirements.txt
npm run mappa
```

I dati originali (23 MB) vengono scaricati e controllati con la loro impronta SHA-256. Con le stesse versioni il
risultato è identico, byte per byte.

## Una nuova versione

1. Aggiorna i dati e la data `OGGI` in `dati/dati.mjs`.
2. Cambia il numero di versione in `dati/dati.mjs` (`meta`), `package.json` e `app/licenze.txt`.
3. Lancia `npm run elenco` e `npm run prove`.
4. Aggiungi una voce a [CHANGELOG.md](../CHANGELOG.md) e correggi numeri e data nel README.
5. Dopo l'approvazione, [pubblica la release](pubblicazione.md#pubblicare-una-release).
