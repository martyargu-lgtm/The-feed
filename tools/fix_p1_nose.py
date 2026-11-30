# Avatar biondo (p1): sul dorso del naso la texture ha macchie grigie (residui dei naselli degli occhiali).
# Si rende il viso di fronte (proiezione ortografica), si ridipinge la zona del naso con la pelle (cv2.inpaint)
# e si riscrivono i colori nei texel corrispondenti; la maschera della pelle (canale R) copre la zona ridipinta.
# uso: python3 tools/fix_p1_nose.py   (da eseguire una sola volta: modifica p1_tex.jpg e p1_mask.png)
import sys, numpy as np, cv2
from PIL import Image
sys.path.insert(0, __import__('os').path.dirname(__file__))
from mesh_quant import load
M = 'assets/models/'
pos, nrm, uv, I = load(M + 'p1_rig.json')
tex = np.asarray(Image.open(M + 'p1_tex.jpg').convert('RGB')).copy(); T = tex.shape[0]
mask = np.asarray(Image.open(M + 'p1_mask.png').convert('RGB')).copy(); MT = mask.shape[0]
X0, X1, Y0, Y1 = -0.07, 0.07, 1.40, 1.53; W = 2100; H = int(W * (Y1 - Y0) / (X1 - X0))
zb = np.full((H, W), -9.0); tid = np.full((H, W), -1); bu = np.zeros((H, W, 2))
c = pos[I].mean(1)
for t in np.where((c[:, 0] > X0 - .01) & (c[:, 0] < X1 + .01) & (c[:, 1] > Y0 - .01) & (c[:, 1] < Y1 + .01) & (c[:, 2] > 0))[0]:
    A = pos[I[t]]; P = np.c_[(A[:, 0] - X0) / (X1 - X0) * W, (Y1 - A[:, 1]) / (Y1 - Y0) * H]
    x0, y0 = np.maximum(np.floor(P.min(0)).astype(int), 0); x1, y1 = np.ceil(P.max(0)).astype(int); x1 = min(x1, W - 1); y1 = min(y1, H - 1)
    if x1 < x0 or y1 < y0: continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    v0 = P[1] - P[0]; v1 = P[2] - P[0]; den = v0[0] * v1[1] - v1[0] * v0[1]
    if abs(den) < 1e-12: continue
    px = xs - P[0][0]; py = ys - P[0][1]; l1 = (px * v1[1] - v1[0] * py) / den; l2 = (v0[0] * py - px * v0[1]) / den; l0 = 1 - l1 - l2
    m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6); z = l0 * A[0, 2] + l1 * A[1, 2] + l2 * A[2, 2]
    Ys = (ys - .5).astype(int); Xs = (xs - .5).astype(int); up = m & (z > zb[Ys, Xs])
    zb[Ys[up], Xs[up]] = z[up]; tid[Ys[up], Xs[up]] = t
    U = l0[..., None] * uv[I[t, 0]] + l1[..., None] * uv[I[t, 1]] + l2[..., None] * uv[I[t, 2]]; bu[Ys[up], Xs[up]] = U[up]
ok = tid >= 0
tx = np.clip((bu[..., 0] * T).astype(int), 0, T - 1); ty = np.clip(((1 - bu[..., 1]) * T).astype(int), 0, T - 1)
img = np.full((H, W, 3), 255, np.uint8); img[ok] = tex[ty[ok], tx[ok]]
s = W / 700   # coordinate misurate sull'immagine 700 px
fix = np.zeros((H, W), np.uint8)
cv2.ellipse(fix, (int(379 * s), int(335 * s)), (int(50 * s), int(78 * s)), 0, 0, 360, 255, -1)   # dorso del naso, tra le lenti
cv2.ellipse(fix, (int(160 * s), int(478 * s)), (int(14 * s), int(18 * s)), 0, 0, 360, 255, -1)   # segno grigio sulla guancia
# esclude la montatura degli occhiali (grigia e davanti): resta com'è
r, g_, b = [img[..., i].astype(int) for i in range(3)]
yy, xx = np.mgrid[0:H, 0:W]
frame = (r - b < 35) & (r < 215) & ((yy < 262 * s) | (xx < 333 * s) | (xx > 427 * s))   # solo ponte e lenti: i naselli sotto il ponte si ridipingono
fix[frame] = 0; fix[~ok] = 0
# colore di riempimento: la pelle che sta intorno (pixel non grigi nella fascia del naso), con sfumatura ai bordi
skin = ok & ~((r - b < 45)) & (cv2.dilate(fix, np.ones((int(40 * s), int(40 * s)), np.uint8)) > 0) & (fix == 0)
col = np.median(img[skin], axis=0)
soft = cv2.GaussianBlur((fix > 0).astype(np.float32), (0, 0), 7 * s / 3)[..., None]
done = (img * (1 - soft) + col * soft).astype(np.uint8)
grey = (r - b < 45)   # dentro la zona: tutto ciò che è grigio diventa pelle piena
done[(fix > 0) & grey] = col.astype(np.uint8)
done = np.where((fix > 0)[..., None], cv2.GaussianBlur(done, (0, 0), 2 * s / 3), done)
sel = fix > 0
tex[ty[sel], tx[sel]] = done[sel]
# texel di bordo non coperti dal campionamento: si allarga la correzione di 1 texel
hit = np.zeros((T, T), np.uint8); hit[ty[sel], tx[sel]] = 255
ring = cv2.dilate(hit, np.ones((3, 3), np.uint8)) & ~hit
fill = cv2.inpaint(tex, ring, 2, cv2.INPAINT_TELEA); tex[ring > 0] = fill[ring > 0]
mk = cv2.resize(cv2.dilate(hit, np.ones((3, 3), np.uint8)), (MT, MT), interpolation=cv2.INTER_AREA)
mask[mk > 0, 0] = 255
Image.fromarray(tex).save(M + 'p1_tex.jpg', quality=92)
Image.fromarray(mask).save(M + 'p1_mask.png', optimize=True)
img2 = img.copy(); img2[sel] = done[sel]
Image.fromarray(np.vstack([img, img2])[::3, ::3]).save('/home/claude/work/nose_before_after.png')
print('texel corretti:', int(hit.sum() / 255))
