# bigAIP

Un mappamondo con gli **AIP di tutto il mondo**. Lo giri, scegli un Paese e arrivi alla sua pubblicazione
aeronautica ufficiale; il colore dice quanto è facile averla gratis.

**[Apri il mappamondo](https://mii-lorenzo.github.io/bigAIP/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/immagini/globo-scuro.png">
  <img alt="Il mappamondo colorato in base all'accesso agli AIP, con accanto la legenda e l'elenco delle aree" src="docs/immagini/globo-chiaro.png">
</picture>

> **Stato:** versione 0.2, dati del 27 dicembre 2026. Ci sono i link agli AIP, non i PDF.

## Che cosa mostra

L'AIP (*Aeronautical Information Publication*) è la pubblicazione ufficiale con cui ogni Stato descrive
il proprio spazio aereo: regole, rotte, aeroporti, procedure. Quasi tutti gli AIP sono su Internet, ma non
tutti si raggiungono allo stesso modo.

| | Significato | Paesi e territori |
|---|---|---:|
| 🟢 Verde | Pubblico, senza registrazione | 165 |
| 🔵 Blu | Pubblico e gratuito, con registrazione | 14 |
| 🟠 Arancione | In teoria gratuito, ma difficile da reperire | 33 |
| 🔴 Rosso | Difficile o impossibile da reperire: a pagamento, non online, guerra | 26 |

Ogni Paese blu, arancione o rosso ha una nota che spiega come recuperare le informazioni. Per quelli rossi
c'è scritto anche perché non si trovano.

## Documentazione

| | |
|---|---|
| [Usare il mappamondo](docs/uso.md) | Ricerca, aree, colori, link diretti a un Paese |
| [Tutti i Paesi](docs/paesi.md) | I 238 Paesi e territori, con link e note |
| [I dati](docs/dati.md) | Come sono scelti i colori e come si corregge un link |
| [Fonti e verifiche](docs/fonti-e-verifiche.md) | Da dove vengono i dati, che cosa è stato controllato e che cosa no |
| [Come funziona](docs/come-funziona.md) | Com'è fatta la pagina e come sono stati preparati i confini |
| [Sviluppo](docs/sviluppo.md) | Compilare, provare e modificare il sito |
| [Pubblicazione](docs/pubblicazione.md) | GitHub Pages e modifiche su approvazione |
| [Novità](CHANGELOG.md) | Che cosa cambia da una versione all'altra |

## Un link non funziona?

Apri una [segnalazione](https://github.com/MII-LORENZO/bigAIP/issues/new) con il Paese e, se lo conosci,
l'indirizzo giusto. Oppure [proponi tu la correzione](docs/dati.md#correggere-un-link): va online dopo
l'approvazione.

## Limiti

- **Molti link sono da provare.** Per 83 schede il sito è stato aperto davvero. Per altre 140 il link viene dagli
  elenchi di EUROCONTROL e dell'università aeronautica Embry-Riddle; in fondo a ogni scheda c'è scritto quale caso è.
- **I dati invecchiano.** Gli AIP cambiano ogni 28 giorni e i siti cambiano indirizzo. Le schede dicono com'era la
  situazione il 27 dicembre 2026.
- **Non serve per volare.** Per un volo vero contano solo gli AIP in vigore e i NOTAM.

## Licenze e disclaimer

I confini vengono da [Natural Earth](https://www.naturalearthdata.com/) (pubblico dominio). La pagina usa il carattere
[B612](https://github.com/polarsys/b612) (SIL Open Font License 1.1): il testo della licenza è in
[app/licenze.txt](app/licenze.txt).

Progetto personale, non affiliato a EUROCONTROL né agli enti che pubblicano gli AIP.
