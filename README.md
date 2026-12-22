# Chessizzo

Diario di scacchi di **matteocannizzo**. Partite pubbliche di Chess.com da dicembre 2026 con valutazioni, varianti e posizioni da riprovare.

**[Apri la scacchiera](https://matiz311.github.io/Chessizzo/)** · [Scarica la versione offline](https://github.com/matiz311/Chessizzo/raw/refs/heads/main/index.html) · [Indice delle partite](ARCHIVIO.md) · [PGN](partite/) · [Sincronizzazione](https://github.com/matiz311/Chessizzo/actions/workflows/archivio.yml)

La [pubblicazione su GitHub Pages](https://github.com/matiz311/Chessizzo/actions/workflows/pages.yml) verifica le varianti e pubblica il solo file `index.html` dopo ogni sincronizzazione riuscita, quando la pagina viene aggiornata direttamente su main o su avvio manuale. Per giocare offline apri il file scaricato in un browser recente. Per aggiornare la copia offline scaricala di nuovo.

## [Van Geet · 1.Cc3](https://matiz311.github.io/Chessizzo/#van-geet/1)

Sedici posizioni guidate per allenare il controllo del centro, la ripresa dei pedoni e lo sviluppo. Ogni domanda cerca una mossa con uno scopo preciso. Le continuazioni mostrate sono esempi, non risposte obbligate. Il capitolo raccoglie automaticamente le partite di Matteo col Bianco che iniziano con 1.Cc3, anche quando il PGN indica una trasposizione. Il collegamento alla lezione compare quando la sequenza delle mosse coincide con quella dell’esercizio.

Lezioni e riscontri sono in `web/van-geet.json`. Le linee vengono validate con python-chess e chess.js. Riferimenti per l’apertura e le risposte pratiche del Nero su [Lichess](https://lichess.org/opening/Van_Geet_Opening/Nc3) e [Chess.com](https://www.chess.com/openings/Van-Geet-Opening-1...d5).

## Studio di una partita

1. Scegli un avversario nell’archivio. Sul telefono tocca l’icona dell’archivio in alto a destra. Cerca per nome, data, apertura o codice ECO.
2. Usa le frecce o scegli una mossa. Il grafico porta direttamente alla posizione indicata. I numeri positivi favoriscono il Bianco. M indica matto, con segno negativo se vince il Nero.
3. **Posizione chiave** mostra la scacchiera prima della decisione di Matteo. Apri **Varianti** per esplorare le alternative, incluse quelle annidate. La freccia avanti continua la linea scelta. **Torna in partita** recupera la giocata originale.
4. Tocca un pezzo e poi la destinazione per provare una mossa legale. Le prove libere restano sul dispositivo fino al ritorno alla linea salvata. Solo la linea della partita ha tempi e valutazioni registrati.
5. **Prossimo errore** salta alla successiva mossa di Matteo classificata come errore, errore grave o matto mancato. Il comando **Primo errore** riporta al primo caso della partita.
6. Da tastiera, usa Tab per entrare nella scacchiera, le frecce per spostarti e Invio per selezionare partenza e arrivo. Fuori dalla scacchiera le frecce destra e sinistra percorrono la linea. Esc chiude il confronto.
7. Il PGN esportato usa i simboli internazionali. La scacchiera mostra la notazione italiana.

## Analisi mossa per mossa

Ogni mossa giocata, anche dell’avversario, ha un commento. Le note didattiche dei PGN hanno precedenza sulle descrizioni ricavate dalla posizione. Il confronto parte dalla posizione precedente alla mossa. Tocca una delle quattro schede per seguire le frecce e riprodurre le linee. Le prove libere non richiedono un motore e non ricevono un voto.

- **Migliore** mostra la prima linea di [Stockfish](https://github.com/official-stockfish/Stockfish) e permette di confrontare fino a quattro candidate con una ricerca MultiPV da 70.000 nodi totali per posizione. Il grafico usa i valori del PGN a 35.000 nodi.
- **Più complessa** assegna due punti per ogni mossa tattica nelle prime sei semimosse e un punto per ogni risposta entro mezzo pedone dalla prima. Servono due mosse tattiche o una con più difese vicine.
- **Più insidiosa** confronta la prima e la seconda risposta, cercando lo scarto più alto a partire da 0,75 pedoni o un cambio di esito di matto. Per ogni candidata esamina fino a tre risposte con 10.000 nodi totali.
- **Prova matematica** verifica con [python-chess](https://python-chess.readthedocs.io/en/latest/core.html) e chess.js se la prima scelta dà matto in una o in due contro tutte le difese, oppure è l’unica mossa legale. Una mossa obbligata può anche perdere.

Complessità e insidiosità sono stime tra le candidate entro un pedone dalla prima con lo stesso esito di matto previsto. Una mossa può ricoprire più ruoli. Le soglie dei giudizi sono consultabili in **Criteri analisi**. Le analisi sono indipendenti dai giudizi di Chess.com.

### Allenamento del 19 dicembre

Riparti da [hectoox](https://matiz311.github.io/Chessizzo/#van-geet/13), [Ai-de-n](https://matiz311.github.io/Chessizzo/#van-geet/14) e [MercedesMelb](https://matiz311.github.io/Chessizzo/#van-geet/15). L’ultimo esercizio riguarda la [difesa di f2](https://matiz311.github.io/Chessizzo/#van-geet/16). Per le note di questa sessione sono state ricontrollate 14 posizioni con due linee e 450.000 nodi. La classifica a profondità diversa può cambiare.

## Progressi

Con almeno dieci partite nei filtri, la pagina confronta le ultime cinque con le cinque precedenti. Il conteggio dei matti in una esamina tutte le mosse legali di Matteo e conta ogni posizione una sola volta, anche con più soluzioni. Seleziona un matto mancato per provarlo direttamente sulla scacchiera. Ogni mossa che dà matto è accettata.

Filtra per mese, ritmo e colore. I dati sono mostrati in ordine di inizio, con orario italiano e ora legale automatica. Prima mossa e classificazione finale di apertura possono divergere per trasposizione. Il rating proviene dal PGN di ciascuna partita. La partita giornaliera è separata dalle rapide.

Il conteggio dei cali confronta la valutazione prima e dopo ciascuna mossa di Matteo, dal suo punto di vista. Conta i peggioramenti di almeno 150 centesimi di pedone dopo aver limitato le stime a ±1000 e assegnato ±1000 al matto. Il rapporto è normalizzato su 100 mosse di Matteo. È una misura descrittiva interna, sensibile alla profondità e alle posizioni già vinte o perse. Non misura la precisione ufficiale di Chess.com. Meglio confrontare campioni ampi dello stesso ritmo.

## Dati e analisi

- [Archivio PGN di Chess.com](https://api.chess.com/pub/player/matteocannizzo/games/archives) e [documentazione PubAPI](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it). Solo partite standard pubbliche concluse con posizione iniziale ordinaria. Nessun video né notifica del telefono. Data e ora di inizio dai tag UTC. Tempi individuali da clk quando disponibili nelle partite live.
- [Stockfish 19 WASM](https://github.com/nmrugg/stockfish.js) a 35.000 nodi per posizione, una linea per posizione, fino a cinque semimosse alternative quando la prima scelta differisce dalla giocata. Le note didattiche e le varianti già annotate vengono mantenute. Stime a profondità diversa possono variare.
- L’importatore identifica ogni partita dal link di Chess.com e lascia invariati i PGN esistenti. Per le nuove partite produce valutazioni e varianti automatiche. La scacchiera seleziona un momento da rivedere privilegiando un matto in una mancato e i cali di valutazione. Le note discorsive sulle 13 partite iniziali sono state aggiunte separatamente.
- Controllo pianificato alle 04:21 e 16:21 UTC. I tempi dipendono dalla pubblicazione su Chess.com e dalla coda di GitHub Actions. [GitHub può sospendere le pianificazioni dopo 60 giorni di inattività](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

## Riproduzione locale

Python 3.12 e Node.js 22. Dalla radice del progetto eseguire

```sh
python -m pip install -r requirements.txt
npm install --ignore-scripts --no-save --no-audit --no-fund stockfish@19.0.2
python tools/sync.py
python tools/review.py
python tools/build.py
node tools/check.cjs
```

Per ricostruire la pagina dai PGN e dalla cache in `analisi/` basta eseguire il comando di build con la dipendenza Python installata. La build valida tutte le mosse delle varianti e della linea principale. Per verificare tutti i mesi da dicembre 2026 usare `python tools/sync.py --all`. Dopo una modifica alle mosse eseguire di nuovo il confronto e la build. La sincronizzazione non sovrascrive le annotazioni.

## Interfaccia

[DESIGN.md](DESIGN.md) raccoglie i criteri visivi. Le [risorse di progettazione](design/README.md) includono le indicazioni su accessibilità, verifiche e aggiornamento dei colori del sito. La pagina continua a funzionare offline senza caricare script, stili o caratteri da servizi esterni.

## Componenti

Pezzi SVG di [Cburnett](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces) tramite [python-chess](https://python-chess.readthedocs.io/en/latest/svg.html), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), con identificatori adattati. Regole locali con [chess.js 1.4.0](https://github.com/jhlywa/chess.js) in bundle IIFE, [licenza BSD](web/chess.LICENSE). Stockfish viene eseguito in fase di importazione.

Agenti AI: prima di iniziare leggete [AGENTS.md](AGENTS.md) e [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md).
