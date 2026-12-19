"""Rebuild the self-contained reader and the GitHub game index from the PGNs."""
import base64, gzip, json, re
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from pathlib import Path
import chess, chess.pgn, chess.svg
from coach import review, explain
from sync import PLAYER, ROOT, GAMES

ROME=ZoneInfo("Europe/Rome")
WEB=ROOT/'web'

def opening(h):
    url=h.get("ECOUrl","")
    name=url.split("/")[-1].split("?")[0] if "/openings/" in url else h.get("Opening","Non classificata")
    name=re.split(r"-\d+\.",name)[0].replace("-"," ")
    return {"Van Geet Opening Reversed Nimzowitsch Napoleon Attack":"Van Geet · attacco Napoleone",
            "Pirc Defense Modern Defense Geller System":"Pirc · sistema Geller",
            "Nimzowitsch Defense Declined":"Nimzowitsch rifiutata",
            "Four Knights Game Spanish Variation Classical Variation":"Quattro cavalli · spagnola classica",
            "Alekhines Defense":"Difesa Alekhine","Pirc Defense":"Difesa Pirc",
            "Queens Pawn Opening Mikenas Defense":"Pedone di donna · difesa Mikenas",
            "Van Geet Opening":"Apertura Van Geet","Van t Kruijs Opening":"Apertura Van ’t Kruijs",
            "Queens Pawn Opening":"Pedone di donna","French Defense Normal Variation":"Francese · variante normale",
            "Alekhines Defense Scandinavian Variation":"Alekhine · variante scandinava" ,"Van Geet Opening Reversed Nimzowitsch Variation":"Van Geet · Nimzowitsch inversa",
            "Undefined":"Apertura irregolare","Indian Game":"Partita indiana"}.get(name,name)

def read(path):
    raw=path.read_text()
    with path.open() as f:
        game=chess.pgn.read_game(f)
        assert not game.errors and chess.pgn.read_game(f) is None, path
    h=game.headers
    dt=datetime.strptime(h['UTCDate']+' '+h['UTCTime'],'%Y.%m.%d %H:%M:%S').replace(tzinfo=timezone.utc)
    white=h['White'].lower()==PLAYER
    assert white or h['Black'].lower()==PLAYER
    assert re.fullmatch(r"https://www.chess.com/game/(live|daily)/[a-zA-Z0-9-]+",h["Link"])
    board=game.board()
    assert board.fen()==chess.STARTING_FEN
    nodes=[]
    main=[]
    mates=[]
    def visit(n, parent, live):
        idx=len(nodes)
        san=''
        if n.move:
            assert n.move in board.legal_moves, path
            san=board.san(n.move)
            detail=explain(board,n.move) if not live else ""
            board.push(n.move)
        note=" ".join(re.sub(r"\[%[^]]*\]","",c).strip() for c in n.comments).strip()
        if not live and (not note or note=="Linea di Stockfish 19."):
            note=(note+" "+detail).strip()
        ev=None
        if live:
            main.append(idx)
            if board.turn==white and n.variations:
                winning=[board.san(m) for m in board.legal_moves if board.gives_check(m) and board.san(m).endswith('#')]
                if winning:
                    mates.append([idx, n.variations[0].san() in winning, winning])
            assert n.eval() is not None, (path,idx)
            s=n.eval().white()
            ev=s.score() if not s.is_mate() else '#'+str(s.mate())
            if board.is_checkmate():
                ev='#' if board.turn==chess.BLACK else '-#'
        children=[]
        nodes.append([san,parent,board.ply(),note,ev,n.clock(),children])
        for i,v in enumerate(n.variations):
            children.append(visit(v,idx,live and i==0))
        if n.move:
            board.pop()
        return idx
    visit(game,None,True)
    outcome=game.end().board().outcome()
    assert not outcome or outcome.result()==h['Result'],path
    assert len(main)>1
    result={'1-0':1,'0-1':-1,'1/2-1/2':0}[h['Result']]*(1 if white else -1)
    return dict(coach=review(game,path,nodes,main), mates=mates,focus=int(h.get('Focus','0')),theme=h.get('Theme',''),id=path.stem,stamp=dt.isoformat(),local=dt.astimezone(ROME).strftime("%d/%m/%Y %H:%M:%S"),
                names=[h['White'],h['Black']],ratings=[h.get('WhiteElo','–'),h.get('BlackElo','–')],
                white=white,score=result,tc=h['TimeControl'],eco=h.get('ECO','—'),opening=opening(h),
                url=h['Link'],end=h.get('Termination',''),review=bool(h.get('Review')),nodes=nodes,main=main,pgn=raw)

def build():
    games=sorted((read(p) for p in GAMES.glob('*.pgn')),key=lambda g:g['stamp'],reverse=True)
    assert games and len(set(g['url'] for g in games))==len(games)
    md=['# Partite di Matteo','', 'Orari di inizio in Italia. Il risultato è sempre dal punto di vista di Matteo. Le varianti si possono rigiocare nella [scacchiera scaricabile](https://github.com/matiz311/Chessizzo/raw/refs/heads/main/index.html).', '',
        '| Inizio | Avversario | Colore | Esito | Ritmo | Apertura | Mosse | Analisi |','|---|---|---|---|---|---|---:|---|']
    for g in games:
        opp=g['names'][int(g['white'])]
        assert re.fullmatch(r"[a-zA-Z0-9_-]+",opp)
        clock=g['tc']
        if clock=='600':clock='10 min'
        if clock=='1/259200':clock='3 giorni'
        md.append(f"| {g['local']} | [{opp}]({g['url']}) | {'Bianco' if g['white'] else 'Nero'} | {['Patta','Vinta','Persa'][g['score']]} | {clock} | {g['eco']} · {g['opening']} | {len(g['main'])//2} | [PGN](partite/{g['id']}.pgn) |")
    (ROOT/'ARCHIVIO.md').write_text('\n'.join(md)+'\n')
    data=json.dumps(games,separators=(',',':'),ensure_ascii=False).encode()
    payload=base64.b64encode(gzip.compress(data,mtime=0)).decode()
    pieces=''.join(re.sub(r'id="[^"]+"',f'id="piece{k}"',v,count=1) for k,v in chess.svg.PIECES.items())
    lessons=json.loads((WEB/'van-geet.json').read_text())
    for lesson in lessons:
        b=chess.Board()
        assert lesson['start'].startswith('Nc3 ') and len(lesson['start'].split())%2==0
        for m in (lesson['start']+' '+lesson['line']).split():
            move=b.parse_san(m)
            assert m==b.san(move),m
            b.push(move)
    template=(WEB/'page.html').read_text()
    for k,v in {'LESSONS':json.dumps(lessons,ensure_ascii=False).replace('<',r'\u003c'),'PIECES':pieces,'DATA':payload,'STYLE':(WEB/'tokens.css').read_text()+(WEB/'style.css').read_text()+(WEB/'review.css').read_text(),
                'ENGINE':"/*"+(WEB/'chess.LICENSE').read_text()+"*/\n"+(WEB/'chess.min.js').read_text(),
                'SCRIPT':(WEB/'app.js').read_text().replace('/* REVIEW */',(WEB/'review.js').read_text())}.items():
        assert '@@'+k+'@@' in template
        template=template.replace('@@'+k+'@@',v)
    (ROOT/'index.html').write_text(template)
    print(len(games),'partite',sum(len(g['main'])-1 for g in games),'semimosse',sum(len(n[6])-1 for g in games for n in g['nodes'] if n[6]),'varianti')
if __name__=="__main__":
    build()
