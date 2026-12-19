"""Generate factual Italian annotations and compare alternatives before each ply."""
import json
from review import CACHE, key
import chess

names=['','pedone','cavallo','alfiere','torre','donna','re']
sq=chess.square_name

def piece(b,s):
    t=b.piece_type_at(s)
    return ('l’' if t==3 else 'la ' if t in (4,5) else 'il ')+names[t]

def explain(b,m):
    src,dst=m.from_square,m.to_square
    name=piece(b,src).capitalize()
    old=set(b.attacks(src))
    if b.is_castling(m):
        return 'L’arrocco porta il re in '+sq(dst)+' e attiva la torre in '+('f' if b.is_kingside_castling(m) else 'd')+sq(dst)[1]+'.'
    if b.is_en_passant(m):
        action=name+' cattura en passant in '+sq(dst)
    elif b.is_capture(m):
        action=name+' prende '+piece(b,dst)+' in '+sq(dst)
    else:
        action=name+' va da '+sq(src)+' a '+sq(dst)
    if m.promotion:
        action+=' e si promuove a '+names[m.promotion]
    b.push(m)
    try:
        if b.is_checkmate():
            return action+'. È matto. Nessuna mossa legale salva il re in '+sq(b.king(b.turn))+'.'
        if b.is_stalemate():
            return action+'. Stallo. Chi deve muovere è fuori scacco e non ha mosse legali.'
        new=set(b.attacks(dst))
        targets=sorted((s for s in new if b.color_at(s)==b.turn and b.piece_type_at(s)!=6),key=lambda s:-b.piece_type_at(s))
        if b.is_check():
            n=b.legal_moves.count()
            return action+' con scacco. '+('C’è una sola risposta legale.' if n==1 else f'Ci sono {n} risposte legali.')
        if targets and not b.is_pinned(not b.turn,dst):
            s=targets[0]
            other=' e '+piece(b,targets[1])+' in '+sq(targets[1]) if len(targets)>1 else ''
            return action+' e attacca '+piece(b,s)+' in '+sq(s)+other+'.'
        if any(x.to_square==dst for x in b.generate_legal_captures()):
            return action+'. Il pezzo in '+sq(dst)+' può essere preso. Controlla le possibili riprese.'
        center=sorted((new-old)&{chess.D4,chess.E4,chess.D5,chess.E5})
        if center:
            return action+'. Ora controlla '+' e '.join(map(sq,center)).replace(' e e',' ed e')+'.'
        protect=sorted(s for s in new-old if b.color_at(s)==(not b.turn) and b.piece_type_at(s)!=6)
        if protect and not b.is_pinned(not b.turn,dst):
            return action+' e difende '+piece(b,protect[0])+' in '+sq(protect[0])+'.'
        return action+'.'
    finally:
        b.pop()

def mate_now(b):
    for m in b.legal_moves:
        if b.gives_check(m):
            b.push(m)
            mate=b.is_checkmate()
            b.pop()
            if mate:
                return m

def proof(b,first):
    only=b.legal_moves.count()==1
    b.push(first)
    try:
        if b.is_checkmate():
            return ['mate',[]]
        if b.is_stalemate() and only:
            return ['draw',[]]
        answers=[]
        for reply in b.legal_moves:
            san=b.san(reply)
            b.push(reply)
            win=mate_now(b)
            if win:
                answers.append([san,b.san(win)])
            b.pop()
            if not win:
                return ['only' if only else '',[]]
        return ['two' if answers else '', answers]
    finally:
        b.pop()

def line(b,uci):
    moves=[]
    for move in uci.split():
        m=b.parse_uci(move)
        moves.append(b.san(m))
        b.push(m)
    for _ in moves:
        b.pop()
    return moves

def swing(good,bad,sign):
    if isinstance(good,int) and isinstance(bad,int):
        return (good-bad)*sign
    def status(v):
        return 0 if isinstance(v,int) else (-sign if '-' in v else sign)
    return (status(good)-status(bad))*10000

def compare(b,row,played,post):
    sign=1 if b.turn else -1
    best=row[0][0]
    options=[]
    hard=trap=None
    weight=gap=0
    score=post
    for i,(ev,moves,depth,replies) in enumerate(row):
        pv=line(b,moves)
        first=b.parse_san(pv[0])
        if first==played:
            score=ev
        tactics=sum(any(c in m for c in 'x+#=') for m in pv)
        options.append([ev,pv,depth,explain(b,first),tactics])
        if swing(best,ev,sign)>100:
            continue
        close=sum(swing(replies[0][0],r[0],-sign)<=50 for r in replies)
        complexity=tactics*2+close
        if complexity>weight and (tactics>=2 or (tactics and close>=2)):
            weight=complexity
            hard=[i,close]
        if len(replies)>1:
            loss=swing(replies[0][0],replies[1][0],-sign)
            if loss>=75 and loss>gap:
                gap=loss
                b.push(first)
                trap=[i,*[[v,line(b,u)] for v,u in replies[:2]]]
                b.pop()
    first=b.parse_san(options[0][1][0])
    exact=proof(b,first)
    loss=swing(best,score,sign)
    if b.legal_moves.count()==1:
        grade='forced'
    elif first==played or b.san(played).endswith('#'):
        grade='best'
    elif exact[0]=='mate':
        grade='miss'
    elif loss>=300:
        grade='blunder'
    elif loss>=150:
        grade='error'
    elif loss>=60:
        grade='inexact'
    else:
        grade='good'
    return dict(options=options,hard=hard,trap=trap,proof=exact,grade=grade,played=explain(b,played))

def review(game,path,nodes,main):
    data=json.loads((CACHE/(path.stem+'.json')).read_text())
    assert data['key']==key(game) and len(data['rows'])==len(main)-1,path
    b=game.board()
    reviews=[]
    for p,(m,row) in enumerate(zip(game.mainline_moves(),data['rows']),1):
        reviews.append(compare(b,row,m,nodes[main[p]][4]))
        b.push(m)
    return reviews
