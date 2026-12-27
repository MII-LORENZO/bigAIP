# I dati

Tutto quello che si legge nelle schede sta in un solo file: [`dati/dati.mjs`](../dati/dati.mjs).

## Come sono scelti i colori

| | Quando si usa |
|---|---|
| 🟢 Verde | L'AIP si apre senza account. Una casella «Non sono un robot» o delle condizioni da accettare non contano come registrazione. |
| 🔵 Blu | Serve un account, ma è gratuito e te lo crei da solo. |
| 🟠 Arancione | L'AIP dovrebbe essere gratuito, ma qualcosa lo rende difficile: il sito non risponde, chiede una password che non si può creare, pubblica solo una parte, è fermo da anni o non ha un link chiaro. |
| 🔴 Rosso | L'AIP è a pagamento, non è online, oppure manca per una guerra. |

Quando c'è più di una strada vale la più facile tra quelle gratuite. La Svizzera, per esempio, vende il suo AIP,
ma EUROCONTROL lo indica anche in EAD Basic, che è gratuito con registrazione: quindi è blu.

I territori prendono il colore dell'AIP che li copre: San Marino e il Vaticano sono blu perché usano quello
italiano.

## Correggere un link

Si fa dal sito di GitHub, anche dal telefono e senza installare niente.

1. Apri [`dati/dati.mjs`](../dati/dati.mjs) e premi la matita (*Edit this file*).
2. Cerca il Paese. Ogni riga comincia con il colore e il codice ISO:

   ```js
   v('AT', 'Austro Control', [L('eAIP Austria', 'https://eaip.austrocontrol.at/')], el);
   ```

3. Cambia l'indirizzo. Se lo hai aperto e funziona, cambia anche `el` in `ok`.
4. Premi *Commit changes*, poi *Propose changes* e infine *Create pull request*: nasce una richiesta di
   modifica. Il proprietario del repository può anche salvare direttamente su `main`.
5. Dopo l'approvazione il sito si aggiorna da solo, in pochi minuti.

Prima della pubblicazione i dati vengono controllati: se manca una nota o un indirizzo è scritto male, il sito
resta com'era e GitHub mostra l'errore.

## Com'è scritta una riga

```js
a('FJ', 'Fiji Airports', [L('AIS Online', 'https://airportsfiji.com/ais-fiji/')], ok, {
  come: 'Il portale chiede nome utente e password…',
});
```

| Parte | Significato |
|---|---|
| `v` `b` `a` `r` | Colore: verde, blu, arancione, rosso |
| `'FJ'` | Codice ISO di due lettere. Più codici separati da uno spazio condividono la stessa scheda: `'BE LU'` |
| `'Fiji Airports'` | Chi pubblica l'AIP |
| `[L('testo', 'indirizzo')]` | I link, dal più utile. Il primo diventa il pulsante scuro |
| `ok` `el` `no` | Controllo: sito aperto, link preso dagli elenchi, sito che non risponde |
| `come` | Come recuperare le informazioni. Obbligatorio per blu, arancione e rosso |
| `nota` | Qualcosa di utile da sapere. Facoltativo |
| `motivo` | Perché l'AIP non si trova. Obbligatorio per il rosso |
| `causa` | `'guerra'`, `'a pagamento'` o `'non online'`. Obbligatorio per il rosso |

In fondo al file ci sono anche:

- `aree`: a quale area appartiene ogni codice;
- `nomi`: i nomi italiani che cambiano rispetto a Natural Earth;
- `alias`: le altre parole con cui la ricerca trova un Paese.

La data mostrata nella pagina è `OGGI`, all'inizio del file: va cambiata quando si ricontrollano i dati.

## Il file aip.json

La pagina non legge `dati.mjs`, ma `aip.json`, che viene creato da `dati/genera.mjs`. È un formato comodo anche per
riusare i dati altrove: <https://mii-lorenzo.github.io/bigAIP/aip.json>.

```json
{
  "versione": "0.2",
  "dati_del": "27 dicembre 2026",
  "paesi": [
    {
      "id": "BT",
      "nome": "Bhutan",
      "area": "Asia",
      "colore": "verde",
      "ente": "Department of Air Transport",
      "nota": "Paro è VQPR, nella sezione AD 2.1. …",
      "link": [{ "testo": "eAIP Bhutan", "url": "https://www.doat.gov.bt/aip/" }],
      "controllo": "aperto",
      "cerca": "Paro VQPR"
    }
  ]
}
```

I campi vuoti non compaiono. `controllo` vale `aperto`, `elenco` o `muto`; `cerca` contiene gli alias della ricerca.

Per gli Stati presenti in EAD Basic, `genera.mjs` aggiunge da solo quel link come alternativa.

## Aggiornare l'elenco dei Paesi

[docs/paesi.md](paesi.md) si crea dai dati con `npm run elenco`: dopo una modifica va rifatto, altrimenti resta alla
versione precedente. Il mappamondo invece è sempre aggiornato.
