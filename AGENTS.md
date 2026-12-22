# Chessizzo — guida per agenti AI

Prima di modificare il progetto leggere `README.md` e `DESIGN.md` e controllare issue e PR aperte.

## Risorse esterne

**Obbligatorio per ogni agente AI e per ogni chat, comunque siano configurati.** Prima di iniziare leggi [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md) e usa le risorse di riferimento. Per ogni richiesta registra lì, nella stessa PR o nello stesso commit, gli strumenti esterni e le repository pubbliche che hai usato, compresi quelli attivati dalla tua configurazione (istruzioni personali, memoria, skill, plugin, connettori, server MCP). Se non ne hai usati, scrivilo. Se non puoi scrivere nella repository, riporta la stessa riga nella risposta in chat.

## Decisioni di progetto da rispettare
- Il prodotto pubblicato è il singolo `index.html`, utilizzabile offline: GitHub Pages pubblica solo quel file. Non introdurre dipendenze di rete durante la lettura, framework, design system o librerie di componenti che rompano single-file/offline.
- Il design segue `DESIGN.md` del progetto (token, tipografia di sistema offline, layout telefono/desktop, accessibilità da tastiera): non sostituirlo con sistemi esterni.
- Conservare verifiche esistenti di varianti, posizioni e analisi; non dichiarare controlli non eseguiti.
- Governance generale: InitRepo (https://github.com/matiz311/InitRepo). La regola sugli strumenti AI è proposta in InitRepo PR #5, in attesa di integrazione: finché non è mergiata non va dichiarata vigente, ma questa guida ne anticipa i principi approvati dal proprietario il 20/12/2026.
- Modifiche su branch isolati e PR; merge secondo la policy InitRepo (ChatGPT integration owner per il proprietario), mai merge o push diretto su `main` da parte di altri agenti.

## Strumenti AI consigliati
- Metodo: Ponytail (codice minimo, riuso prima di scrivere) — https://github.com/DietrichGebert/ponytail
- Contesto repo: Graphify in locale (grafo AST, mai cloud; `graphify-out/` non si committa senza accordo) — https://github.com/Graphify-Labs/graphify
- Verifica UI: strumenti locali gratuiti, ad esempio Playwright in locale, verificando anche uso offline e telefono.
- Nessun upload di contenuti del progetto su servizi cloud di indicizzazione, compressione o handoff senza autorizzazione esplicita del proprietario.
- Gli strumenti non devono introdurre dipendenze, costi o deploy che il progetto non ha deciso.
