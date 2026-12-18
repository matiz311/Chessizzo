"""Update Matteo's public archive. Only finished orthodox games, no chats or videos."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
import argparse, io, re, sys, os
import chess, chess.engine, chess.pgn

PLAYER = "matteocannizzo"
ROOT = Path(__file__).resolve().parents[1]
GAMES = ROOT / "partite"
NODES = 35000
API = f"https://api.chess.com/pub/player/{PLAYER}/games"
HEADERS = {"User-Agent": "Chessizzo/1.0 (https://github.com/matiz311/Chessizzo)"}

def fetch(url):
    with urlopen(Request(url, headers=HEADERS), timeout=55) as resp:
        return resp.read().decode("utf-8-sig")

def archives():
    import json
    months = json.loads(fetch(API + "/archives"))["archives"]
    for url in reversed(sorted(months)):
        month = url[-7:]
        if not re.fullmatch(r"20\d\d/\d\d",month) or month < "2026/12":
            continue
        if not args.all and month < latest:
            break
        data = fetch(API + "/" + month + "/pgn")
        if "[Event " not in data:
            raise ValueError(f"Archivio non leggibile per {month}")
        yield data

def moves(g):
    return list(g.mainline_moves())

def merge_notes(game, manual):
    if moves(game) != moves(manual) or game.headers['Result'] != manual.headers['Result']:
        raise ValueError("Video e PGN non corrispondono")
    def copy(dst, src):
        dst.comments.extend(src.comments)
        for v in src.variations:
            child = dst.variation(v.move) if dst.has_variation(v.move) else dst.add_variation(v.move)
            copy(child, v)
    copy(game, manual)
    game.headers["Review"] = "Commento didattico"

def analyse(game, engine):
    b = game.board()
    game.headers["Annotator"] = f"Stockfish 19 WASM / {NODES} nodi per posizione"
    variation = []
    for i, n in enumerate([game, *game.mainline()]):
        if n.move:
            b.push(n.move)
        if b.is_game_over():
            score = chess.engine.Mate(0) if b.is_checkmate() else chess.engine.Cp(0)
            n.set_eval(chess.engine.PovScore(score,b.turn))
            continue
        r = engine.analyse(b, chess.engine.Limit(nodes=NODES), game=object())
        n.set_eval(r["score"], depth=r["depth"])
        if n.variations and r.get("pv") and not n.has_variation(r["pv"][0]):
            variation.append((n,r["pv"][:5]))
    for parent, pv in variation:
        v = parent.add_variation(pv[0])
        v.comments.append("Linea di Stockfish 19.")
        for m in pv[1:]:
            v = v.add_variation(m)

def run():
    global latest
    GAMES.mkdir(exist_ok=True)
    links=set()
    latest="2026/12"
    for path in GAMES.glob("*.pgn"):
        with path.open() as f:
            h=chess.pgn.read_headers(f)
        links.add(h["Link"])
        latest=max(latest,h.get("EndDate",h["UTCDate"])[:7].replace(".","/"))
    # Always revisit the preceding month to pick up delayed records at a boundary.
    y,m=map(int,latest.split("/"))
    latest=f"{y if m>1 else y-1}/{m-1 if m>1 else 12:02}"
    notes={}
    for file in args.notes:
        with open(file) as f:
            g=chess.pgn.read_game(f)
        notes[(g.headers["White"],g.headers["Black"],tuple(moves(g)))]=g
    engine = None
    try:
        for data in ([Path(args.file).read_text()] if args.file else archives()):
            source=io.StringIO(data)
            while game:=chess.pgn.read_game(source):
                h=game.headers
                link=h.get("Link","")
                if link in links or h["Result"]=="*" or h.get("Variant","Standard") not in ("Standard","Chess") or h.get("SetUp")=="1":
                    continue
                if game.errors or PLAYER not in (h["White"].lower(),h["Black"].lower()) or not re.fullmatch(r"https://www.chess.com/game/(live|daily)/[a-zA-Z0-9-]+",link):
                    raise ValueError(f"Partita non valida {link}")
                date=datetime.strptime(h['UTCDate']+' '+h['UTCTime'],'%Y.%m.%d %H:%M:%S')
                if date.year*100+date.month<202612:
                    continue
                path=GAMES / (date.strftime('%Y%m%d-%H%M%S-') + link.split('/')[-1][:12] + '.pgn')
                if path.exists():
                    raise ValueError("ID duplicato")
                for k in list(h):
                    if k not in 'White Black Result Event Site Date Round UTCDate UTCTime EndDate EndTime Link TimeControl Termination ECO ECOUrl WhiteElo BlackElo'.split():
                        del h[k]
                for n in [game,*game.mainline()]:
                    clock=n.clock()
                    n.comments.clear()
                    if clock is not None:
                        n.set_clock(clock)
                key=(h["White"],h["Black"],tuple(moves(game)))
                if key in notes:
                    merge_notes(game,notes.pop(key))
                print(path.name,h['White'],h['Black'],flush=True)
                if engine is None:
                    engine=chess.engine.SimpleEngine.popen_uci(["node",os.getenv('ENGINE','node_modules/stockfish/bin/stockfish-19-single.js')])
                analyse(game,engine)
                raw=game.accept(chess.pgn.StringExporter(columns=100))+"\n"
                check=chess.pgn.read_game(io.StringIO(raw))
                if check.errors or moves(game)!=moves(check):
                    raise ValueError("Esportazione PGN non valida")
                path.write_text(raw)
                links.add(link)
        if notes:
            raise ValueError("Partite commentate non abbinate")
    finally:
        if engine:
            engine.quit()

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument('--file')
    p.add_argument('--notes',nargs='*',default=[])
    p.add_argument('--all',action='store_true')
    args=p.parse_args()
    run()
