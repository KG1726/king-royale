# King Royale

Il gioco di carte King contro tre bot, come app installabile sul telefono.
Non serve nessun programma per costruirla: sono file pronti, basta metterli online.

## Cosa c'è nella cartella

| File | A cosa serve |
|---|---|
| `index.html` | La pagina dell'app |
| `css/style.css` | Tutta la grafica (Versione 2, più le opzioni di aspetto) |
| `js/engine.js` | Le regole del gioco e l'intelligenza dei bot |
| `js/app.js` | Schermate, profilo, King Points, ELO, sigilli, modalità |
| `manifest.webmanifest` | Nome, icona e colori dell'app installata |
| `sw.js` | Fa funzionare l'app anche senza rete dopo la prima apertura |
| `icons/` | Le icone dell'app |

## Metterla online

Serve un indirizzo `https://`, altrimenti il telefono non permette di installarla.
Il modo più rapido, da computer:

1. Apri `app.netlify.com/drop` nel browser.
2. Trascina dentro questa cartella intera.
3. Ricevi un indirizzo che finisce con `netlify.app`: quella è la tua app.

Per tenerla e aggiornarla nel tempo conviene creare un account gratuito su Netlify.
Vanno bene anche Firebase Hosting, Cloudflare Pages, Vercel o GitHub Pages: sono solo file statici.

## Installarla

Funziona su telefono, tablet e computer: la disposizione si adatta da sola allo schermo.

- **Android, telefono o tablet (Chrome)**: apri l'indirizzo, poi menu ⋮ e "Installa app" oppure "Aggiungi a schermata Home".
- **iPhone e iPad (Safari)**: apri l'indirizzo, tocca Condividi e poi "Aggiungi alla schermata Home".
- **Computer Windows, Mac o Linux (Chrome o Edge)**: apri l'indirizzo e clicca l'icona di installazione nella barra dell'indirizzo, oppure menu e "Installa King Royale".

L'app si apre in una finestra sua, con la sua icona, e funziona anche senza rete.
Su un telefono tenuto in orizzontale compare l'invito a ruotarlo: lo schermo sarebbe troppo basso per il tavolo.

## Aggiornarla

1. Sostituisci i file con quelli nuovi.
2. In `sw.js` cambia la riga `const VERSION='king-royale-1';` in `king-royale-2` (e così via).
   Senza questo passaggio i telefoni continuano a mostrare la versione vecchia.
3. Rimetti online la cartella.

## Cosa c'è e cosa manca

Presente: King (13 mani), Partita Lampo, Doppio King, Doppio King a scelta, Super King,
Arcade a 100 livelli, Torneo a 16, Tutorial, Scommessa, Decreto Reale, Chiamata del Sovrano,
King Points, ELO, titoli, 18 sigilli, suoni, opzioni di aspetto.

Non ancora: gioco online con altre persone, account, classifica, negozio.
I progressi sono salvati solo sul telefono su cui si gioca.

## Nota sui caratteri

I caratteri (Space Grotesk e Inter) vengono scaricati da Google Fonts.
Senza rete, alla prima apertura l'app usa i caratteri del telefono: funziona lo stesso, cambia solo l'aspetto delle scritte.
