"""Blender (CPU): woods.blend: collection woods_far: one still mesh of quads a kind of tree (cut in wedges round the hill), and the octahedral impostor material.
Everything that turns to the viewer turns on the GPU: in the camera's passes a quad faces the camera, in a shadow pass it faces the lamp and shows the lamp the views taken from its side.
So nothing is evaluated on a frame, any frame renders alone, and the shadows are those of real trees.      b_woods.py [--only name,name] [--out file]"""
import bpy, sys, os, math, json, numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hk, bk
from bk import E, NT, group
ROOT = hk.ROOT; DATA = os.path.join(ROOT, 'data'); TEX = os.path.join(ROOT, 'textures'); WARP = 0.35
SNOW = (0.80, 0.835, 0.89); NEEDLES = (0.034, 0.044, 0.034); BARK = (0.105, 0.088, 0.075)
def groups():
    # ---- from the unit vector toward the viewer to the three nearest views of the N x N square and their weights
    N, I, out = group('WOODS Pick', [('Dir', 'v'), ('N', 'f', 12.0), ('Sharp', 'f', 1.6)], [('A', 'v'), ('B', 'v'), ('C', 'v'), ('Weights', 'v')])
    x, y, z = N.sep(I['Dir']); z = N.mx(z, 0.0); s = N.m('ABSOLUTE', x) + N.m('ABSOLUTE', y) + z; q = z / s; u = (N.sqrt(q * (4.0 * (1.0 - WARP)) + WARP * WARP) - WARP) / (2.0 * (1.0 - WARP)); k = (1.0 - u) / (N.mx(1.0 - q, 1e-5) * s); n1 = I['N'] - 1.0
    gx = N.sat(((x + y) * k) * 0.5 + 0.5) * n1; gy = N.sat(((x - y) * k) * 0.5 + 0.5) * n1; n2 = I['N'] - 2.0; cx = N.mn(N.m('FLOOR', gx), n2); cy = N.mn(N.m('FLOOR', gy), n2); fx, fy = gx - cx, gy - cy; right = N.m('GREATER_THAN', fx, fy); out('A', N.xyz(cx, cy, 0.0)); out('B', N.xyz(cx + right, cy + (1.0 - right), 0.0)); out('C', N.xyz(cx + 1.0, cy + 1.0, 0.0))
    a, b, c = 1.0 - N.mx(fx, fy), N.m('ABSOLUTE', fx - fy), N.mn(fx, fy); a, b, c = N.m('POWER', a, I['Sharp']), N.m('POWER', b, I['Sharp']), N.m('POWER', c, I['Sharp']); t = a + b + c; out('Weights', N.xyz(a / t, b / t, c / t))
    # ---- one view: its frame, where this pixel's ray meets its plane, how far a depth of 1 shifts it
    N, I, out = group('WOODS View', [('Grid', 'v'), ('N', 'f', 12.0), ('P', 'v'), ('Ray', 'v')], [('UV', 'v'), ('Shift', 'v'), ('R', 'v'), ('U', 'v'), ('D', 'v')])
    gx, gy, _ = N.sep(I['Grid']); n1 = I['N'] - 1.0; ex, ey = gx * 2.0 / n1 - 1.0, gy * 2.0 / n1 - 1.0; r = N.mx(N.m('ABSOLUTE', ex), N.m('ABSOLUTE', ey)); u = 1.0 - r; q = u * (u * (1.0 - WARP) + WARP); k = (1.0 - q) / N.mx(r, 1e-5) * 0.5; d = N.norm(N.xyz((ex + ey) * k, (ex - ey) * k, q)); dx, dy, dz = N.sep(d); R = N.norm(N.xyz(dy * -1.0, dx, 0.0)); U = N.cross(d, R)
    a = N.dot(I['Ray'], d); t = N.dot(I['P'], d) / a * -1.0; X = I['P'] + I['Ray'] * t; out('UV', N.xyz(N.dot(X, R), N.dot(X, U), 0.0)); out('Shift', N.xyz(N.dot(I['Ray'], R) / a, N.dot(I['Ray'], U) / a, 0.0)); out('R', R); out('U', U); out('D', d)
    # ---- a tile's place on the sheet
    N, I, out = group('WOODS Tile', [('Grid', 'v'), ('N', 'f', 12.0), ('UV', 'v')], [('Sheet', 'v'), ('Inside', 'f')])
    x, y, _ = N.sep(I['UV']); out('Sheet', (I['Grid'] + N.xyz(x * 0.5 + 0.5, y * 0.5 + 0.5, 0.0)) * (1.0 / I['N'])); out('Inside', N.m('LESS_THAN', N.mx(N.m('ABSOLUTE', x), N.m('ABSOLUTE', y)), 0.995))
    # ---- which way a tree is looked at, in its own turned and stretched space (a lamp's shadow pass looks along the lamp)
    N, I, out = group('WOODS Stand', [('E', 'f', 1.0), ('Middle', 'f', 1.0)], [('M', 'v'), ('Look', 'v'), ('Local look', 'v'), ('P', 'v'), ('Ray', 'v'), ('Size', 'f'), ('Build', 'f'), ('Shadow', 'f'), ('Cos', 'f'), ('Sin', 'f')])
    g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); V = E(N, g.outputs['Incoming'], True); dist = E(N, N.node('ShaderNodeCameraData').outputs['View Distance']); sh = E(N, N.node('ShaderNodeLightPath').outputs['Is Shadow Ray']); base = N.attr('foot', vec=True); S, yaw, B = N.sep(N.attr('stand', vec=True)); M = base + N.xyz(0.0, 0.0, S * I['Middle']); look = N.norm(N.mix(N.norm(P + V * dist - M), V, sh)); c, s = N.m('COSINE', yaw), N.m('SINE', yaw)
    def local(v): x, y, z = N.sep(v); return N.xyz((x * c + y * s) / B, (y * c - x * s) / B, z)
    out('M', M); out('Look', look); out('Local look', N.norm(local(look))); out('P', local(P - M) * (1.0 / (S * I['E']))); out('Ray', local(V)); out('Size', S * I['E']); out('Build', B); out('Shadow', sh); out('Cos', c); out('Sin', s)
def material(info, dark, name):
    n = info['N']; e, mid = info['E'], info['mid']; m, N, o = bk.material('woods_' + name); st = N.grp('WOODS Stand', E=e, Middle=mid); q = lambda k, v=False: E(N, st.outputs[k], v)
    pk = N.grp('WOODS Pick', Dir=q('Local look', True), N=float(n)); w = N.sep(E(N, pk.outputs['Weights'], True)); ims = {k: bk.img(os.path.join(TEX, 'imp_%s_%s.png' % (name, k)), 'Non-Color') for k in 'abd'}
    for i in ims.values(): i.alpha_mode = 'CHANNEL_PACKED'
    ta = 0.0; tw = 0.0; tn = None; tb = None; tb0 = 0.0
    for k, wk in zip('ABC', w):
        g = E(N, pk.outputs[k], True); v = N.grp('WOODS View', Grid=g, N=float(n), P=q('P', True), Ray=q('Ray', True)); uv, sl = E(N, v.outputs['UV'], True), E(N, v.outputs['Shift'], True); t0 = N.grp('WOODS Tile', Grid=g, N=float(n), UV=uv); h = N.sep(N.tex(ims['d'], E(N, t0.outputs['Sheet'], True)))[0] * 2.0 - 1.0; t1 = N.grp('WOODS Tile', Grid=g, N=float(n), UV=uv + sl * h); at = E(N, t1.outputs['Sheet'], True)
        c, nu = N.tex(ims['a'], at, alpha=True); cov, white, nr = N.sep(c); f = cov * E(N, t1.outputs['Inside']) * wk; ta = ta + f; tw = tw + white * f; nr, nu = nr * 2.0 - 1.0, nu * 2.0 - 1.0; nd = N.sqrt(N.mx(1.0 - nr * nr - nu * nu, 0.0)); nn = (E(N, v.outputs['R'], True) * nr + E(N, v.outputs['U'], True) * nu + E(N, v.outputs['D'], True) * nd) * f; tn = nn if tn is None else tn + nn
        b, b3 = N.tex(ims['b'], at, alpha=True); b0, b1, b2 = N.sep(b); tb0 = tb0 + b0 * f; bb = N.xyz(b1, b2, b3) * f; tb = bb if tb is None else tb + bb
    inv = 1.0 / N.mx(ta, 1e-4); white = tw * inv; c0 = tb0 * inv * 2.0 - 0.5; c1 = tb * inv * 3.0 - (1.5, 1.5, 1.5); snow, crowd, tone = N.sep(N.attr('mix', vec=True)); cs, sn, B = q('Cos'), q('Sin'), q('Build')
    nx, ny, nz = N.sep(tn); nx, ny = nx / B, ny / B; nw = N.norm(N.xyz(nx * cs - ny * sn, nx * sn + ny * cs, nz))
    # ---- light: what of the lamp reaches this point of the crown, and what of the sky
    L = N.prmv('key_dir'); lx, ly, lz = N.sep(L); Ll = N.norm(N.xyz((lx * cs + ly * sn) / B, (ly * cs - lx * sn) / B, lz)); vis = N.sat(c0 + N.dot(c1, Ll)); P = E(N, N.node('ShaderNodeNewGeometry').outputs['Position'], True); tall = (N.sep(P)[2] - N.sep(N.attr('foot', vec=True))[2]) / (q('Size') * (info['top'] / e)); wood = N.mix(1.0, N.ss(0.05, 1.0, tall, 0.10, 1.0), crowd); sky = N.sat(c0 + N.sep(c1)[2] * 0.5) * wood
    hoar = N.sat(white * snow); base = N.mix(N.xyz(*dark) * tone, SNOW, hoar); key = N.sat(N.lum(N.prmv('key_col')) * 12.0); use = N.mix(sky, vis, key); nzw = N.sep(nw)[2]
    df = N.node('ShaderNodeBsdfDiffuse'); N.put(df.inputs['Color'], base * use); N.t.links.new(nw.s, df.inputs['Normal']); ahead = N.m('POWER', N.mx(N.dot(q('Look', True), L) * -1.0, 0.0), 6.0); tr = N.node('ShaderNodeBsdfTranslucent'); N.put(tr.inputs['Color'], N.mix(N.xyz(0.030, 0.034, 0.022), (0.30, 0.32, 0.34), hoar) * (use * (1.0 + ahead * 1.7))); N.t.links.new(nw.s, tr.inputs['Normal'])
    nxw, nyw, _ = N.sep(nw); up = E(N, N.grp('HILL Sky', Dir=N.xyz(nxw, nyw, N.mx(nzw, 0.0) + 0.40)).outputs[0], True); amb = up * N.prm('amb') * (nzw * 0.5 + 0.5) + N.prmv('gr') * (0.5 - nzw * 0.5); em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], base * amb * N.mx(sky - use, 0.0))
    s1 = N.node('ShaderNodeAddShader'); N.t.links.new(df.outputs[0], s1.inputs[0]); N.t.links.new(tr.outputs[0], s1.inputs[1]); s2 = N.node('ShaderNodeAddShader'); N.t.links.new(s1.outputs[0], s2.inputs[0]); N.t.links.new(em.outputs[0], s2.inputs[1]); bk.finish(N, o, s2.outputs[0], 1.0, alpha=1.0 - N.m('POWER', 1.0 - N.sat(ta), dense_of(name)))
    # ---- the quad: turned to whoever looks; moved a crown's half toward the lamp's side, so that no tree stands in its own shadow
    look = q('Look', True); vx, vy, vz = N.sep(look); rt = N.norm(N.xyz(vy * -1.0, vx, 0.0)); upv = N.cross(look, rt); cx, cy, _ = N.sep(N.attr('UVMap', vec=True)); sh = q('Shadow'); cx, cy = cx * 2.0 - 1.0, cy * 2.0 - 1.0; hw = N.mix(min(info['wide'] * 1.03, 1.0), 1.0, sh) * B; lo, hi = max(info['lo'] * 1.02, -1.0), min(info['hi'] * 1.02, 1.0); v_ = N.mix((cy * 0.5 + 0.5) * (hi - lo) + lo, cy, sh); size = q('Size'); toward = N.sat(N.dot(look, L) * 3.0 + 0.5) * 2.0 - 1.0; go = N.mix(toward * (info['wide'] * 0.9), -0.10, sh) * B
    disp = q('M', True) + (rt * (cx * hw) + upv * v_ + look * go) * size - E(N, N.node('ShaderNodeNewGeometry').outputs['Position'], True); N.t.links.new(disp.s, o.inputs['Displacement']); m.displacement_method = 'DISPLACEMENT'; m.max_vertex_displacement = 40.0; m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = True; m.use_backface_culling = False; return m
def dense_of(nm): return 1.0 if nm[:4] in ('spru', 'near', 'pine') else 1.3 if nm.startswith('thorn') else 1.8                # the twigs too fine for the capture
def dark_of(nm, info): return NEEDLES if info['needles'] else (0.12, 0.105, 0.098) if nm.startswith('birch') else BARK
def plant(nm, info, mat, foot, S, yaw, build, mix, col, wedges=8):
    """the quads of one kind of tree: still meshes, the nearest first, one a wedge of the land; each corner knows its tree's foot, size, turn and build"""
    x, y = foot[:, 0], foot[:, 1]; o = np.argsort(np.hypot(x, y)); foot, S, yaw, build, mix = foot[o], S[o], yaw[o], build[o], mix[o]; x, y = x[o], y[o]; a = np.arctan2(x, -y); rt = np.column_stack([-np.cos(a), -np.sin(a), 0 * a]); mid = foot + np.column_stack([0 * x, 0 * x, S * info['mid']]); c = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)], float)
    V = mid[:, None] + rt[:, None] * (c[None, :, 0, None] * (S * build * info['E'] * info['wide'])[:, None, None]) + np.array([0, 0, 1.0]) * (c[None, :, 1, None] * (S * info['E'])[:, None, None]); wedge = np.floor(((a + 0.3927) / (2 * math.pi) % 1.0) * wedges).astype(int) % wedges; out = []
    for s in range(wedges):
        j = np.nonzero(wedge == s)[0]
        if not len(j): continue
        rep = lambda q: np.repeat(q[j], 4, 0); out.append(bk.mesh_np('woods_%s_%d' % (nm, s), V[j].reshape(-1, 3), np.arange(4 * len(j)).reshape(-1, 4), dict(foot=rep(foot), stand=rep(np.column_stack([S, yaw, build])), mix=rep(mix)), uv=np.tile(c * 0.5 + 0.5, (len(j), 1)), mat=mat, col=col, smooth=False))
    return out
def main():
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; opt = lambda k, d: A[A.index(k) + 1] if k in A else d; bk.reset(); bk.sky_groups(); groups(); W = bk.collection('woods_far'); D = dict(np.load(os.path.join(DATA, 'places.npz'))); have = lambda k: all(os.path.exists(os.path.join(p_, 'imp_%s%s' % (k, e_))) for p_, e_ in ((DATA, '.json'), (TEX, '_a.png'), (TEX, '_b.png'), (TEX, '_d.png'))); stand_in = dict(oak_b='oak', alder='ash', near_c='near_a')
    for k in stand_in:
        if not have(k): D['name'][D['name'] == k] = stand_in[k]; print(k, 'not captured yet:', stand_in[k], 'stands in')
    names = sorted(set(D['name'].tolist())); only = opt('--only', ''); total = 0
    for nm in names:
        if (only and nm not in only.split(',')) or not have(nm): print('no views of', nm); continue
        info = json.load(open(os.path.join(DATA, 'imp_%s.json' % nm))); m = D['name'] == nm; mat = material(info, dark_of(nm, info), nm); plant(nm, info, mat, np.column_stack([D[k][m] for k in 'xyz']), D['h'][m] / info['top'], D['yaw'][m], D['build'][m], np.column_stack([D[k][m] for k in ('snow', 'crowd', 'tone')]), W); total += m.sum(); print('%-9s %6d trees' % (nm, m.sum()))
    p = opt('--out', os.path.join(ROOT, 'woods.blend')); bpy.ops.wm.save_as_mainfile(filepath=p, compress=False); bpy.ops.file.make_paths_relative(); bpy.ops.wm.save_as_mainfile(filepath=p, compress=False); print('WOODS OK', total, 'trees', len(W.objects), 'objects', len(bpy.data.materials), 'materials', round(os.path.getsize(p) / 1e6), 'MB')
if __name__ == '__main__': main()
