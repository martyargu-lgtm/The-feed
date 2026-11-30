import json, base64, struct, numpy as np
def load(path):
    b = base64.b64decode(json.load(open(path))[0]); nv, nf, fl = struct.unpack_from('<3i', b, 0)
    assert fl & 4
    o = 12; q = np.frombuffer(b, '<f4', 6, o); o += 24
    al = lambda n: (n + 3) & ~3
    P = np.frombuffer(b, '<i2', nv*3, o).reshape(-1,3).astype(np.float64); o += al(nv*6)
    N = np.frombuffer(b, 'i1', nv*4, o).reshape(-1,4); o += nv*4
    U = np.frombuffer(b, '<u2', nv*2, o).reshape(-1,2).astype(np.float64); o += nv*4
    o += nv*8
    I = np.frombuffer(b, '<u2', nf*3, o).reshape(-1,3)
    pos = q[:3] + (P + 32768) / 65535 * q[3:6]
    return pos, N[:, :3] / 127, U / 65535, I.astype(np.int64)
