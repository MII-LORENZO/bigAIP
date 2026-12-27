# Come funziona

bigAIP è una pagina statica: nessun server da gestire, nessun database, nessun cookie, nessuna statistica sulle
visite. Il browser scarica pochi file e fa tutto da solo. Finché non apri un link, la pagina non contatta altri siti.
GitHub, che la ospita, registra gli indirizzi IP dei visitatori per motivi di sicurezza, come fa per ogni sito Pages.

```mermaid
flowchart LR
  D["dati/dati.mjs<br>colori, link, note"] --> G["dati/genera.mjs<br>controlla e ordina"] --> A[aip.json]
  N["Natural Earth 5.1.2<br>confini"] --> M["mappa/rifai.mjs<br>pulisce e semplifica"] --> C["mappa-alta.json<br>mappa-bassa.json"]
  J["app/app.js<br>app/stile.css"] --> P[pagina]
  A --> P
  C --> P
  P --> W["GitHub Pages"]
```

## I file del sito

| File | Peso | A che cosa serve |
|---|---:|---|
| `index.html`, `stile.css`, `icona.svg` | 16 kB | La pagina |
| `app.js` | 21 kB | Disegna la mappa e gestisce schede, ricerca ed elenco |
| `aip.json` | 114 kB | I 238 Paesi con colori, link e note |
| `mappa-bassa.json` | 131 kB | Confini semplificati e posizione dei nomi, per partire subito |
| `mappa-alta.json` | 547 kB | Confini dettagliati, caricati dopo e usati quando si ingrandisce |
| `b612-*.woff2` | 34 kB | Il carattere, B612 |
| `licenze.txt` | 5 kB | Le licenze dei componenti |

Compressi, come li manda il server, sono circa 300 kB in tutto.

## La pagina

- **Disegno.** La mappa è disegnata su un `canvas`, così resta fluida anche sui telefoni lenti. Usa la proiezione di
  Miller e si può scorrere all'infinito verso est e verso ovest.
- **Paesi piccoli.** Quando un Paese occupa meno di 9 pixel compare un cerchietto, che si può toccare come gli altri.
- **Colori.** I quattro colori sono stati verificati anche per chi non li distingue bene. Il rosso ha in più un
  tratteggio, e lo stesso significato è sempre scritto a parole.
- **Senza mappa.** L'elenco dei Paesi contiene tutto quello che c'è sulla mappa e si usa anche da tastiera o con un
  lettore di schermo.
- **Meno movimento.** Se nel sistema sono ridotte le animazioni, gli spostamenti sono immediati.
- **Il carattere.** B612 è nato per i display delle cabine di pilotaggio ed è incluso nel sito: non viene chiesto a
  servizi esterni.

I link si aprono in una nuova scheda e non dicono al sito di destinazione da dove arrivi (`noreferrer`).

## La mappa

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
Tawil, e i territori senza aeroporti civili, come le Terre australi francesi e la Georgia del Sud. L'Antartide non è
disegnata.

La semplificazione toglie le isole più piccole: qualche isolotto, ingrandendo molto, non si vede.
