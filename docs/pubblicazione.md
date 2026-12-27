# Pubblicazione

Il sito è ospitato da GitHub Pages, su <https://mii-lorenzo.github.io/bigAIP/>. Non c'è niente da caricare a mano:
quando cambia il ramo `main`, il lavoro [Sito](../.github/workflows/sito.yml) lo ricostruisce e lo pubblica in pochi
minuti.

## Modifiche su approvazione

Il ramo `main` è protetto: nessuno può scriverci direttamente. Ogni modifica arriva come richiesta (*pull request*) e
va online solo quando il proprietario del repository la approva.

1. Qualcuno propone una modifica.
2. Il lavoro [Controlli](../.github/workflows/controlli.yml) costruisce il sito e lancia tutte le prove. L'esito
   compare nella richiesta, con una spunta verde o una croce rossa.
3. Il proprietario guarda che cosa cambia nella scheda *Files changed*.
4. Se va bene preme *Merge pull request*: è questa l'approvazione. Altrimenti lascia un commento o la chiude.
5. Dopo l'approvazione il sito si aggiorna da solo.

La regola si trova in *Settings* → *Rules* → *Rulesets*.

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
