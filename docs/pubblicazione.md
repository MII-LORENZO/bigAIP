# Pubblicazione

Il sito è ospitato da GitHub Pages, su <https://mii-lorenzo.github.io/bigAIP/>. Non c'è niente da caricare a mano:
quando cambia il ramo `main`, il lavoro [Sito](../.github/workflows/sito.yml) lo ricostruisce e lo pubblica in pochi
minuti.

## Modifiche su approvazione

Solo il proprietario del repository può cambiare il sito. Chiunque altro può proporre una modifica con una richiesta
(*pull request*), che va online solo se il proprietario la approva.

1. Qualcuno propone una modifica.
2. Il lavoro [Controlli](../.github/workflows/controlli.yml) costruisce il sito e lancia tutte le prove. L'esito
   compare nella richiesta, con una spunta verde o una croce rossa.
3. Il proprietario guarda che cosa cambia nella scheda *Files changed*.
4. Se va bene preme *Merge pull request*: è questa l'approvazione. Altrimenti lascia un commento o la chiude.
5. Dopo l'approvazione il sito si aggiorna da solo.

### Obbligare tutti a passare da una richiesta

Di suo GitHub permette al proprietario di scrivere anche direttamente su `main`. Per far passare da una richiesta ogni
modifica, comprese le sue e quelle degli strumenti che usa:

1. Apri *Settings* → *Rules* → *Rulesets* → *New ruleset* → *New branch ruleset*.
2. Scrivi un nome, per esempio `main`, e metti *Enforcement status* su **Active**.
3. In *Target branches* premi *Add target* e scegli *Include default branch*.
4. Spunta *Require a pull request before merging* e lascia a 0 le approvazioni richieste: GitHub non permette di
   approvare le proprie richieste, ma le lascia unire al proprietario.
5. Premi *Create*.

## Pubblicare una release

Il sito si aggiorna già con l'approvazione. La release serve a fissare la versione, con il suo numero e le novità.

1. Apri *Releases* → *Draft a new release*.
2. Premi *Choose a tag*, scrivi il numero, per esempio `v0.2`, e premi *Create new tag: v0.2 on publish*. Se salti
   questo passaggio, GitHub risponde che il tag non può essere vuoto.
3. Metti un titolo, per esempio `bigAIP 0.2`, e copia nella descrizione la voce di [CHANGELOG.md](../CHANGELOG.md).
4. Premi *Publish release*.

## Accendere GitHub Pages

Si fa una volta sola.

1. Apri *Settings* → *Pages*.
2. In *Build and deployment*, alla voce *Source*, scegli **GitHub Actions**.
3. Apri *Actions* → *Sito* → *Run workflow* per la prima pubblicazione. Da lì in poi parte da solo.

Finché Pages è spento il lavoro *Sito* viene saltato, senza dare errori. Con il piano gratuito di GitHub il repository
deve essere pubblico.

## Usare un proprio dominio

In *Settings* → *Pages* → *Custom domain* si può scrivere un indirizzo proprio, per esempio `aip.esempio.it`. Presso chi
gestisce il dominio va creato un record `CNAME` da `aip` verso `mii-lorenzo.github.io`.

## Tornare indietro

Se una modifica approvata crea problemi, aprila e premi *Revert*: nasce una richiesta che la annulla, da approvare come
le altre. Per togliere del tutto il sito dalla rete: *Settings* → *Pages* → *Unpublish site*.
