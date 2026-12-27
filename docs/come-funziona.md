# Come funziona

bigAIP è una pagina statica: nessun server da gestire, nessun database, nessun cookie, nessuna statistica sulle
visite. Il browser scarica pochi file e fa tutto da solo. Finché non apri un link, la pagina non contatta altri siti.
GitHub, che la ospita, registra gli indirizzi IP dei visitatori per motivi di sicurezza, come fa per ogni sito Pages.

```mermaid
flowchart LR
  D["dati/dati.mjs<br>colori, link, note"] --> G["dati/genera.mjs<br>controlla e ordina"] --> A[aip.json]
  N["Natural Earth 5.1.2<br>confini"] --> M["mappa/rifai.mjs<br>pulisce e semplifica"] --> C["mappa-alta.json<br>mappa-bassa.json"]
  J["app/globo.js<br>app/app.js<br>app/stile.css"] --> P[pagina]
  A --> P
  C --> P
  P --> W["GitHub Pages"]
```

## I file del sito

| File | Peso | A che cosa serve |
|---|---:|---|
| `index.html`, `stile.css`, `icona.svg` | 16 kB | La pagina |
| `app.js` | 23 kB | Disegna il globo e gestisce schede, ricerca ed elenco |
| `aip.json` | 116 kB | I 238 Paesi con colori, link e note |
| `mappa-bassa.json` | 133 kB | Confini semplificati e posizione dei nomi: servono per partire subito e mentre il globo gira |
| `mappa-alta.json` | 570 kB | Confini dettagliati, caricati dopo e usati quando il globo è fermo o ingrandito |
| `b612-*.woff2` | 34 kB | Il carattere, B612 |
| `licenze.txt` | 5 kB | Le licenze dei componenti |

Compressi, come li manda il server, sono circa 300 kB in tutto.

## La pagina

- **Il globo.** È disegnato su un `canvas` da [`app/globo.js`](../app/globo.js), senza librerie. Ogni punto dei confini è
  un vettore sulla sfera e a ogni fotogramma viene proiettato sullo schermo come se lo si guardasse da molto lontano
  (proiezione ortografica). Il nord resta sempre in alto.
- **Fluidità.** Mentre il globo gira si usano i confini semplificati, appena si ferma quelli dettagliati. Nomi e
  cerchietti si disegnano una volta sola e poi si riusano. Se il dispositivo fatica, durante il movimento cala anche la
  nitidezza.
- **L'anello.** Segna la longitudine come la scala di uno strumento: si legge in basso, in corrispondenza della tacca.
- **Paesi piccoli.** Quando un Paese occupa meno di 9 pixel compare un cerchietto, che si può toccare come gli altri.
- **Colori.** I quattro colori sono stati verificati anche per chi non li distingue bene. Il rosso ha in più un
  tratteggio, e lo stesso significato è sempre scritto a parole.
- **Senza globo.** L'elenco dei Paesi contiene tutto quello che c'è sul globo e si usa anche da tastiera o con un
  lettore di schermo.
- **Meno movimento.** Se nel sistema sono ridotte le animazioni, il globo si sposta subito, senza girare.
- **Il carattere.** B612 è nato per i display delle cabine di pilotaggio ed è incluso nel sito: non viene chiesto a
  servizi esterni.

I link si aprono in una nuova scheda e non dicono al sito di destinazione da dove arrivi (`noreferrer`).

## I confini

I confini partono da Natural Earth, scala 1:10 milioni, nella versione che riflette il punto di vista italiano. Gli
script in [`mappa/`](../mappa) fanno questi passaggi:

1. **`prepara.py`** assegna a ogni territorio il codice ISO di chi ne pubblica l'AIP, stacca dalla madrepatria i
   territori d'oltremare (Guyana francese, Guadalupa, Martinica, Riunione, Mayotte, Caraibi olandesi) e mette in
   grigio quello che resta.
2. **`punti.py`** calcola dove scrivere ogni nome e che cosa inquadrare quando si sceglie un Paese.
3. **mapshaper** pulisce e semplifica i confini: tiene l'11% dei vertici per la versione dettagliata e l'1,6% per
   quella leggera.
4. **`componi.py`** scrive i file finali.

In grigio restano le aree che la versione italiana di Natural Earth non assegna, come le alture del Golan, Abyei e Bir
Tawil, i territori senza aeroporti civili, come le Terre australi francesi e la Georgia del Sud, e l'Antartide.

La semplificazione toglie le isole più piccole: qualche isolotto, ingrandendo molto, non si vede.
