# Simulação do MENACE (Donald Michie, 1961).
# Uso: python3 menace.py            -> caixa vazia é reabastecida com 1 conta por jogada
#      python3 menace.py --estrito  -> caixa vazia: MENACE desiste (regra original)
import random, functools, json, sys
ESTRITO = '--estrito' in sys.argv
LINES=[(0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6)]
def winner(b):
    for a,c,d in LINES:
        if b[a]!=' ' and b[a]==b[c]==b[d]: return b[a]
    return 'D' if ' ' not in b else None
R=[6,3,0,7,4,1,8,5,2]; F=[2,1,0,5,4,3,8,7,6]
SYMS=[]
p=list(range(9))
for _ in range(4):
    SYMS.append(p[:]); SYMS.append([p[i] for i in F]); p=[p[i] for i in R]
def canon(b):
    best=None
    for s in SYMS:
        t=''.join(b[i] for i in s)
        if best is None or t<best[0]: best=(t,s)
    return best
# conta caixas: posições com X (MENACE, começa) a jogar, sem vencedor, com >1 casa livre, a menos de simetria
seen=set()
def explore(b,turn):
    w=winner(b)
    if w: return
    if turn=='X':
        if b.count(' ')>1: seen.add(canon(b)[0])
    for i in range(9):
        if b[i]==' ':
            nb=b[:i]+turn+b[i+1:]; explore(nb,'O' if turn=='X' else 'X')
explore(' '*9,'X')
print("caixas:",len(seen), file=sys.stderr)
@functools.lru_cache(None)
def minimax(b,turn):
    w=winner(b)
    if w=='X': return 1
    if w=='O': return -1
    if w=='D': return 0
    vals=[minimax(b[:i]+turn+b[i+1:],'O' if turn=='X' else 'X') for i in range(9) if b[i]==' ']
    return max(vals) if turn=='X' else min(vals)
def perfect_O(b):
    moves=[i for i in range(9) if b[i]==' ']
    best=min(minimax(b[:i]+'O'+b[i+1:],'X') for i in moves)
    return random.choice([i for i in moves if minimax(b[:i]+'O'+b[i+1:],'X')==best])
def random_O(b): return random.choice([i for i in range(9) if b[i]==' '])
INIT={0:4,2:3,4:2,6:1}
def run(opp,games,seed):
    random.seed(seed); boxes={}; hist=[]
    for g in range(games):
        b=' '*9; used=[]; res=None
        while True:
            free=b.count(' ')
            if free==1:
                i=b.index(' ')
            else:
                key,s=canon(b)
                if key not in boxes:
                    n=INIT[9-free]
                    # uma entrada por jogada distinta (a menos de simetria) na posição canônica
                    moves={}
                    for j in range(9):
                        if key[j]==' ':
                            nb=key[:j]+'X'+key[j+1:]; moves.setdefault(canon(nb)[0],j)
                    boxes[key]={j:n for j in moves.values()}
                box=boxes[key]
                tot=sum(box.values())
                if tot==0:
                    if ESTRITO: res='O'; break
                    for jj in box: box[jj]=1
                    tot=len(box)
                r=random.uniform(0,tot); acc=0
                for j,c in box.items():
                    acc+=c
                    if r<=acc: break
                used.append((key,j)); i=s[j]
            b=b[:i]+'X'+b[i+1:]
            w=winner(b)
            if w: res=w; break
            b2=list(b); o=opp(b); b=b[:o]+'O'+b[o+1:]
            w=winner(b)
            if w: res=w; break
        d={'X':3,'D':1,'O':-1}[res]
        for key,j in used: boxes[key][j]=max(0,boxes[key][j]+d)
        hist.append(res)
    return hist,len(boxes)
out={}
for name,opp,games in [('perfeito',perfect_O,500),('aleatorio',random_O,2000)]:
    curves=[]
    for seed in range(20):
        h,nb=run(opp,games,seed); curves.append(h)
    blk=20 if name=='perfeito' else 100
    rows=[]
    for k in range(0,games,blk):
        seg=[c[k:k+blk] for c in curves]; n=sum(len(x) for x in seg)
        rows.append({'ate':k+blk,'vit':round(100*sum(x.count('X') for x in seg)/n,1),'emp':round(100*sum(x.count('D') for x in seg)/n,1),'der':round(100*sum(x.count('O') for x in seg)/n,1)})
    out[name]=rows
print(json.dumps(out))
