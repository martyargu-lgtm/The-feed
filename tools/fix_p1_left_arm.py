# p1 (avatar biondo): il braccio sinistro (x > 0) non era legato alle ossa del braccio (pesi sul busto).
# Si copiano i pesi dal lato destro specchiato (ossa 5→7 spalla, 6→8 gomito), solo sui vertici collegati al braccio.
import json, base64, struct
import numpy as np
from scipy.spatial import cKDTree
from collections import deque
path = '/home/claude/the-feed/assets/models/p1_rig.json'
raw = json.load(open(path)); b = bytearray(base64.b64decode(raw[0]))
nv, nf, fl = struct.unpack('<3i', b[:12])
o = 12; q = np.frombuffer(bytes(b[o:o+24]), '<f4'); o += 24
al = lambda n: (n + 3) & ~3
P = np.frombuffer(bytes(b[o:o+nv*6]), '<i2').reshape(-1,3); o += al(nv*6)
o += nv*4
UV = np.frombuffer(bytes(b[o:o+nv*4]), '<u2').reshape(-1,2) / 65535; o += nv*4
oJ = o; J = np.frombuffer(bytes(b[o:o+nv*4]), 'u1').reshape(-1,4).copy(); o += nv*4
oW = o; W = np.frombuffer(bytes(b[o:o+nv*4]), 'u1').reshape(-1,4).copy(); o += nv*4
F = np.frombuffer(bytes(b[o:o+nf*6]), '<u2').reshape(-1,3)
pos = q[:3] + (P.astype(np.float64) + 32768) / 65535 * q[3:6]
dom = J[np.arange(nv), W.argmax(1)]
right = np.where(pos[:,0] < -0.03)[0]
tree = cKDTree(pos[right] * [-1, 1, 1])
left = np.where((pos[:,0] > 0.03) & (pos[:,1] > 0.5) & (pos[:,1] < 1.35))[0]
d, k = tree.query(pos[left]); src = right[k]
MAP = {5: 7, 6: 8}
from PIL import Image
tex = np.asarray(Image.open('/home/claude/the-feed/assets/models/p1_tex.jpg').convert('RGB')).astype(float); TH, TW, _ = tex.shape
col = tex[np.clip(((1 - UV[:,1]) * TH).astype(int), 0, TH-1), np.clip((UV[:,0] * TW).astype(int), 0, TW-1)]
skin = (col[:,0] - col[:,1]) > 40   # pelle (braccio, mano) e non stoffa del vestito

cand = {}
for v, s, dist in zip(left, src, d):
    if dist < 0.02 and dom[s] in MAP and (skin[v] or pos[v][1] > 1.05): cand[int(v)] = int(s)

adj = [set() for _ in range(nv)]
for a, b2, c in F: adj[a] |= {int(b2), int(c)}; adj[b2] |= {int(a), int(c)}; adj[c] |= {int(a), int(b2)}
C = set(cand); comp = {}; cid = 0
for v in C:
    if v in comp: continue
    st = [v]; comp[v] = cid
    while st:
        u = st.pop()
        for n in adj[u]:
            if n in C and n not in comp: comp[n] = cid; st.append(n)
    cid += 1
# componenti agganciate al vestito (lati lunghi verso vertici bassi non del braccio): escluse
badc = {comp[v] for v in C for n in adj[v] if n not in C and pos[n][1] < pos[v][1] - 0.08}
print('componenti escluse', len(badc), 'su', cid)
changed = 0
for v, s in cand.items():
    if comp[v] in badc: continue
    J[v] = [MAP.get(int(j), int(j)) for j in J[s]]; W[v] = W[s]; changed += 1
print('corretti', changed)
# pelle del braccio rimasta senza corrispondenza: prende i pesi del vertice corretto più vicino
done_v = np.array([v for v in cand if comp[v] not in badc])
t2 = cKDTree(pos[done_v])
rest = np.where(skin & (pos[:,0] > 0.1) & (pos[:,1] > 0.55) & (pos[:,1] < 1.1))[0]
rest = np.array([v for v in rest if int(v) not in cand])
if len(rest):
    dd, kk = t2.query(pos[rest]); n2 = 0
    for v, k2, d2 in zip(rest, kk, dd):
        if d2 < 0.05: J[v] = J[done_v[k2]]; W[v] = W[done_v[k2]]; n2 += 1
    print('pelle aggiunta', n2, 'su', len(rest))
# punte delle dita (texture vicina al vestito): si uniscono alla mano se condividono un triangolo con il braccio
def armw(v): return sum(W[v, i] for i in range(4) if J[v, i] in (7, 8)) / 255
for it in range(20):
    grown = 0
    for f in F:
        a = [armw(int(v)) for v in f]
        if max(a) < 0.5: continue
        for v, w in zip(f, a):
            v = int(v)
            if w < 0.2 and pos[v][0] > 0.12 and 0.56 < pos[v][1] < 1.0:
                src_v = int(f[int(np.argmax(a))]); J[v] = J[src_v]; W[v] = W[src_v]; grown += 1
    print('dita unite', grown)
    if not grown: break
b[oJ:oJ+nv*4] = J.tobytes(); b[oW:oW+nv*4] = W.tobytes()
json.dump([base64.b64encode(bytes(b)).decode()], open(path, 'w'))
