# bigAIP

Mappa interattiva degli **AIP di tutto il mondo**. Scegli un Paese e arrivi alla sua pubblicazione
aeronautica ufficiale; il colore dice quanto è facile averla gratis.

**[Apri la mappa](https://mii-lorenzo.github.io/bigAIP/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/immagini/mappa-scura.png">
  <img alt="La mappa del mondo colorata in base all'accesso agli AIP, con la scheda dell'Italia aperta" src="docs/immagini/mappa-chiara.png">
</picture>

> **Stato:** versione 0.1, dati del 27 dicembre 2026. Ci sono i link agli AIP, non i PDF.

## Che cosa mostra

L'AIP (*Aeronautical Information Publication*) è la pubblicazione ufficiale con cui ogni Stato descrive
il proprio spazio aereo: regole, rotte, aeroporti, procedure. Quasi tutti gli AIP sono su Internet, ma non
tutti si raggiungono allo stesso modo.

| | Significato | Paesi e territori |
|---|---|---:|
| 🟢 Verde | Pubblico, senza registrazione | 163 |
| 🔵 Blu | Pubblico e gratuito, con registrazione | 13 |
| 🟠 Arancione | In teoria gratuito, ma difficile da reperire | 40 |
| 🔴 Rosso | Difficile o impossibile da reperire: a pagamento, non online, guerra | 22 |

Ogni Paese blu, arancione o rosso ha una nota che spiega come recuperare le informazioni. Per quelli rossi
c'è scritto anche perché non si trovano.

## Documentazione

| | |
|---|---|
| [Usare la mappa](docs/uso.md) | Ricerca, zone, elenco, link diretti a un Paese |
| [Tutti i Paesi](docs/paesi.md) | I 238 Paesi e territori, con link e note |
| [I dati](docs/dati.md) | Come sono scelti i colori e come si corregge un link |
| [Fonti e verifiche](docs/fonti-e-verifiche.md) | Da dove vengono i dati, che cosa è stato controllato e che cosa no |
| [Come funziona](docs/come-funziona.md) | Com'è fatta la pagina e com'è stata preparata la mappa |
| [Sviluppo](docs/sviluppo.md) | Compilare, provare e modificare il sito |
| [Pubblicazione](docs/pubblicazione.md) | GitHub Pages e modifiche su approvazione |
| [Novità](CHANGELOG.md) | Che cosa cambia da una versione all'altra |

## Un link non funziona?

Apri una [segnalazione](https://github.com/MII-LORENZO/bigAIP/issues/new) con il Paese e, se lo conosci,
l'indirizzo giusto. Oppure [correggilo tu](docs/dati.md#correggere-un-link): la modifica va online dopo
l'approvazione.

## Limiti

- **Molti link sono da provare.** Per 71 schede il sito è stato aperto davvero. Per altre 152 il link viene dagli
  elenchi di EUROCONTROL e dell'università aeronautica Embry-Riddle; in fondo a ogni scheda c'è scritto quale caso è.
- **I dati invecchiano.** Gli AIP cambiano ogni 28 giorni e i siti cambiano indirizzo. Le schede dicono com'era la
  situazione il 27 dicembre 2026.
- **Non serve per volare.** Per un volo vero contano solo gli AIP in vigore e i NOTAM.

## Licenze e disclaimer

I confini vengono da [Natural Earth](https://www.naturalearthdata.com/) (pubblico dominio). La pagina usa
[topojson-client](https://github.com/topojson/topojson-client) (licenza ISC) e il carattere
[B612](https://github.com/polarsys/b612) (SIL Open Font License 1.1): i testi sono in [app/licenze.txt](app/licenze.txt).

Progetto personale, non affiliato a EUROCONTROL né agli enti che pubblicano gli AIP.
