# Server delle partite online

- `flow.src.js`: conduce la partita (carte, turni, vendite, bot, chi si allontana).
- `flow.js`: generato da `build.py` unendo `js/engine.js` e `flow.src.js`. È quello che usa la funzione `gioco` su Supabase, che lo legge da questo repository a un commit preciso.
- `test.mjs`: gioca centinaia di partite e controlla che nessuna vista contenga carte altrui.
