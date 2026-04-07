# Wodle Solver

Questo repository contiene un solver automatico per "Wodle" che, in passato, funzionava sul sito della 3 e risolveva il gioco in modo automatico.

Attenzione: il gioco probabilmente non esiste più sul sito della 3, quindi lo strumento potrebbe non essere più utilizzabile senza adattamenti.

Come funzionava (breve):
- Simulava ogni parola del dizionario come possibile soluzione.
- Rivalutava i precedenti tentativi rispetto a quell'ipotesi.
- Se le valutazioni coincidevano con i risultati del gioco, la parola rimaneva candidata.
- Le parole candidate venivano ordinate per entropia (numero di lettere uniche) e popolarità.

Note sulla privacy:
- Lo strumento non raccoglie, memorizza né trasmette dati personali.

Stato del progetto:
- Il codice è fornito "as-is" e potrebbe richiedere modifiche se il gioco tornasse online o se si volesse adattarlo ad altri siti.

File principali nel repository:
- [filter.py](filter.py)
- [solver.js](solver.js)
- [manifest.json](manifest.json)