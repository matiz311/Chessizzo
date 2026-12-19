---
name: Chessizzo
colors:
  surface: "#14171B"
  surface-container: "#1E2228"
  surface-container-high: "#292E36"
  on-surface: "#F4F6F9"
  on-surface-variant: "#B0B9C6"
  outline: "#3A414A"
  primary: "#B7E783"
  on-primary: "#172411"
  secondary: "#96C9FF"
  tertiary: "#F6BF77"
  error: "#FF8D82"
  board-light: "#EDEFD9"
  board-dark: "#77965C"
typography:
  title-lg:
    fontFamily: system-ui
    fontSize: 22px
    fontWeight: "700"
    lineHeight: 28px
  body-md:
    fontFamily: system-ui
    fontSize: 15px
    fontWeight: "400"
    lineHeight: 23px
  label-md:
    fontFamily: system-ui
    fontSize: 13px
    fontWeight: "600"
    lineHeight: 18px
rounded:
  sm: 8px
  md: 14px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
---

## Overview

Diario di scacchi in italiano. Chi studia deve vedere insieme la scacchiera, la mossa appena giocata e la sua conseguenza. Aprire una linea alternativa conserva la posizione di ritorno nella partita.

## Colors

Sfondo grafite, superfici più chiare per la lettura, verde per le azioni principali. Il rosso segnala una perdita di valutazione importante. Affiancare sempre simboli e testo ai colori. I colori della scacchiera restano stabili.

## Typography

Testo di sistema disponibile offline. Cifre tabulari per mosse, orologi e valutazioni. Il giudizio e la notazione sono più evidenti del nome del criterio.

## Layout

Su desktop usare due colonne. Su telefono mostrare scacchiera, comandi e commento in sequenza. L’archivio è un pannello separato, chiudibile anche da tastiera.

## Components

Le righe delle alternative partono dalla posizione prima della giocata. Il grafico usa il punto di vista del Bianco. Conservare gli esempi e la verifica delle risposte nei matti in due. I pulsanti principali hanno un’area attiva di almeno 44 px su telefono.

## Do's and Don'ts

- Verificare anche la posizione iniziale, il matto, la rotazione della scacchiera e le varianti lunghe.
- Tenere le soluzioni nascoste durante gli esercizi.
- Evitare dipendenze di rete durante la lettura.
