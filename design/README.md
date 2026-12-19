# Interfaccia di Chessizzo

[DESIGN.md](../DESIGN.md) descrive i colori, gli spazi e la gerarchia visiva. Il progetto usa la specifica [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md) e include i valori esportati in [web/tokens.css](../web/tokens.css). Il file HTML contiene tutto ciò che serve per giocare e consultare le analisi offline.

## Riferimenti importati per la revisione

- [Impeccable](https://github.com/pbakaus/impeccable/blob/46fe6de8d5e75961bf8c950f2b6126ca9044c7a6/.agents/skills/impeccable/reference/polish.md) di Paul Bakaus. Copia della [guida alla rifinitura](impeccable/polish.md), [licenza Apache 2.0](impeccable/LICENSE) e [avvisi del progetto originale](impeccable/NOTICE.md). Per questa interfaccia controllare soprattutto la leggibilità delle mosse e il passaggio dalla partita alla variante e ritorno.
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/8e8e3f93225267bf1e3fc11809c111a8e289f943/src/ui-ux-pro-max/data/ux-guidelines.csv) di Next Level Builder. [Selezione di 13 indicazioni](ui-ux-pro-max/ux-guidelines.csv) su controlli touch, contrasto, tastiera, riduzione dei movimenti e finestre modali. Numerazione originale e [licenza MIT](ui-ux-pro-max/LICENSE).

Questi materiali sono riferimenti per chi lavora sull’interfaccia. Non vengono caricati nella pagina, eseguiti come agenti o installati globalmente.

## Aggiornamento

Dalla radice del progetto, dopo una modifica ai valori in DESIGN.md, verificare ed esportare con la CLI 0.5.0. Per la build occorrono le dipendenze Python descritte nel README.

```sh
npx --yes --package=@google/design.md@0.5.0 designmd lint DESIGN.md
npx --yes --package=@google/design.md@0.5.0 designmd export DESIGN.md --format css-vars > web/tokens.css
python tools/build.py
node tools/check.cjs
```

## Verifica visiva e funzionale

1. Aprire una partita con entrambi gli orientamenti. A 320, 390, 768 e 1366 px controllare che le case siano quadrate e che il giudizio rimanga leggibile.
2. Filtrare l’archivio, aprire una partita e passare al prossimo errore. Verificare che la mossa appartenga a Matteo e che la valutazione resti dal punto di vista del Bianco.
3. Provare una linea alternativa con mouse, tocco e tastiera. Con Esc tornare alla mossa iniziale e controllare che la scacchiera sia di nuovo interattiva.
4. Controllare le lezioni Van Geet e le prove di matto senza mostrare la soluzione. Verificare anche la pagina dei progressi con filtri senza risultati.
5. Con la riduzione del movimento attiva, verificare che la barra della valutazione si aggiorni senza transizioni. Simbolo e nome del giudizio devono distinguere gli esiti anche in scala di grigi.
