"""Generate and cache MultiPV analysis for each played position."""
import hashlib
import json
import os
from concurrent.futures import ProcessPoolExecutor
import chess.engine, chess.pgn
from sync import ROOT, GAMES

CACHE=ROOT/'analisi'
CONFIG='sf19-4x70000-3x10000-v1'
ENGINE=os.getenv('ENGINE','node_modules/stockfish/bin/stockfish-19-single.js')

def key(game):
    sequence=' '.join(m.uci() for m in game.mainline_moves())
    return hashlib.sha256((CONFIG+sequence).encode()).hexdigest()

def search(engine,b,nodes,count,size):
    if b.is_game_over():
        return []
    info=engine.analyse(b,chess.engine.Limit(nodes=nodes),multipv=count,game=object())
    rows=[]
    for r in info:
        if not r.get('pv'):
            continue
        score=r['score'].white()
        ev=score.score() if not score.is_mate() else '#'+str(score.mate())
        rows.append([ev,' '.join(m.uci() for m in r['pv'][:size]),r['depth']])
    return rows

def analyze(path):
    with path.open() as f:
        game=chess.pgn.read_game(f)
    assert not game.errors
    out=CACHE/(path.stem+'.json')
    if out.exists() and json.loads(out.read_text())['key']==key(game):
        return
    b=game.board()
    engine=chess.engine.SimpleEngine.popen_uci(['node',ENGINE])
    rows=[]
    try:
        for main in game.mainline_moves():
            options=search(engine,b,70000,4,6)
            assert options,(path,b.fen())
            for option in options:
                b.push_uci(option[1].split()[0])
                option.append([r[:2] for r in search(engine,b,10000,3,3)])
                b.pop()
            rows.append(options)
            b.push(main)
    finally:
        engine.quit()
    out.write_text(json.dumps(dict(key=key(game),rows=rows),separators=(',',':'))+'\n')
    print(path.name,len(rows),flush=True)

if __name__=='__main__':
    CACHE.mkdir(exist_ok=True)
    with ProcessPoolExecutor(max_workers=int(os.environ.get('REVIEW_WORKERS','2'))) as pool:
        list(pool.map(analyze,sorted(GAMES.glob('*.pgn'),key=lambda p:-p.stat().st_size)))
