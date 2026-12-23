"""Blender: the shed's outside (with a plain lit room in it), the dry-stone wall, the gate, the posts. parts/set.blend: hill_shed, hill_wall"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hk, bk, kit
from kit import Part, board, place, rot, tube, stone, loft
from bk import E
rng = np.random.RandomState(21); ND = np.load(os.path.join(hk.DATA, 'near.npz')); CC = os.path.join(hk.TEX, 'cc0')
SEAM = [0.0366, 0.1147, 0.1929, 0.2695, 0.3467, 0.4233, 0.4995, 0.5762, 0.6533, 0.7305, 0.8081, 0.8843, 0.9609]
def bump(N, h, dist, strength=1.0, normal=None): b = N.node('ShaderNodeBump'); N.put(b.inputs['Height'], h); N.put(b.inputs['Distance'], dist); N.put(b.inputs['Strength'], strength); (normal is not None) and N.t.links.new(normal, b.inputs['Normal']); return b.outputs[0]
def snow_on(N, col, rough, amount, P, nz, lo=0.55, hi=0.8):
    n = N.noise(P, 9.0, 3.0, 0.6) - 0.5; f = N.ss(lo, hi, nz + n * 0.7) * amount; return N.mix(col, (0.84, 0.87, 0.915), f), N.mix(rough, 0.6, f), f
def wood_material(name, tint=(1, 1, 1), grey=0.55, snow=0.0, dark=1.0, haze=1.0):
    """old boards: silvered where the weather gets them, dark in the joints, arrises worn pale; the grain of a scanned plank"""
    m, N, o = bk.material(name); uv = E(N, N.node('ShaderNodeUVMap', uv_map='UVMap').outputs[0], True); d = os.path.join(CC, 'weathered_brown_planks_2k', 'weathered_brown_planks_'); c = N.tex(bk.img(d + 'diff.jpg', 'sRGB'), uv, ext='REPEAT'); rg = N.sep(N.tex(bk.img(d + 'rough.jpg'), uv, ext='REPEAT'))[0]; h = N.sep(N.tex(bk.img(d + 'displacement.jpg'), uv, ext='REPEAT'))[0]
    g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); nz = N.sep(E(N, g.outputs['Normal'], True))[2]; tone, edge = N.attr('tone'), N.attr('edge'); l = N.lum(c); silver = N.xyz(l * 1.02, l * 1.0, l * 0.97) * 1.25; w = N.sat(grey + (N.noise(P, 1.3, 3.0) - 0.5) * 0.9 + tone * 0.12); c = N.mix(c, silver, w) * tint * (dark * (1.0 + tone * 0.20)) ; c = N.mix(c, N.xyz(l, l * 0.93, l * 0.82) * 1.7, edge * 0.35)
    r = N.mix(rg, 0.85, 0.4)
    if snow: c, r, f = snow_on(N, c, r, snow, P, nz)
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], r); N.put(b.inputs['Specular IOR Level'], 0.3); nt = N.node('ShaderNodeNormalMap'); N.put(nt.inputs['Color'], N.tex(bk.img(d + 'normal.jpg'), uv, ext='REPEAT')); N.put(nt.inputs['Strength'], 1.0); N.t.links.new(bump(N, h, 0.004, 0.5, nt.outputs[0]), b.inputs['Normal']); bk.finish(N, o, b.outputs[0], haze); return m
def stone_material(name, base=(0.40, 0.375, 0.33), lichen=0.6, snow=1.0, haze=1.0, scale=1.6, tone=True, object_space=False):
    """dry limestone out in every weather: the scan's grain by box projection, pale and ochre lichen, black in the joints, snow where it can lie"""
    m, N, o = bk.material(name); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); q = E(N, N.node('ShaderNodeTexCoord').outputs['Object'], True) if object_space else P; nz = N.sep(E(N, g.outputs['Normal'], True))[2]; d = os.path.join(CC, 'worn_rock_natural_01_2k', 'worn_rock_natural_01_'); c = N.tex(bk.img(d + 'diff.jpg', 'sRGB'), q * scale, ext='REPEAT', proj='BOX'); h = N.sep(N.tex(bk.img(d + 'displacement.jpg'), q * scale, ext='REPEAT', proj='BOX'))[0]
    l = N.lum(c) / 0.36; t = N.attr('tone') if tone else 0.0; cav = N.attr('cav') if tone else 0.0; c = N.xyz(*[N.mx(l * base[i], 0.0) for i in range(3)]) * (1.0 + t * 0.28); c = N.mix(c, c * (0.80, 0.84, 0.92), N.ss(0.45, 0.7, N.noise(q, 2.3, 3.0)))
    n1 = N.noise(q, 7.0, 5.0, 0.62); v = E(N, N.vor(q + (N.noise(q, 9.0, 2.0, color=True) - (0.5, 0.5, 0.5)) * 0.10, 8.5).outputs['Distance']); L1 = N.ss(0.40, 0.30, v) * N.ss(0.50, 0.62, n1); L2 = N.ss(0.36, 0.27, E(N, N.vor(q + (3.1, 1.7, 5.3) + (N.noise(q, 14.0, 2.0, color=True) - (0.5, 0.5, 0.5)) * 0.07, 13.0).outputs['Distance'])) * N.ss(0.54, 0.62, N.noise(q + (7.0, 0.0, 0.0), 5.0, 4.0, 0.6)); gr = N.noise(q, 120.0, 2.0, 0.6)
    c = N.mix(c, N.mix((0.46, 0.47, 0.43), (0.62, 0.62, 0.57), gr), L1 * lichen); c = N.mix(c, N.mix((0.42, 0.27, 0.07), (0.58, 0.41, 0.12), gr), L2 * lichen * 0.85); c = c * (1.0 - cav * 0.55); r = 0.86
    f = 0.0
    if snow: c, r, f = snow_on(N, c, r, snow, P, nz, 0.62, 0.82)
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], r); N.put(b.inputs['Specular IOR Level'], 0.3); N.t.links.new(bump(N, h * (1.0 - f * 0.9) + (L1 + L2) * 0.18 * lichen + gr * 0.10 + N.noise(q, 38.0, 3.0, 0.6) * 0.5, 0.0052, 0.9), b.inputs['Normal']); bk.finish(N, o, b.outputs[0], haze); return m
def simple(name, col, rough=0.5, metal=0.0, emit=None, strength=0.0, haze=1.0, param=None):
    m, N, o = bk.material(name); b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], col); N.put(b.inputs['Roughness'], rough); N.put(b.inputs['Metallic'], metal)
    if emit: N.put(b.inputs['Emission Color'], emit); N.put(b.inputs['Emission Strength'], N.prm(param) * strength if param else strength)
    bk.finish(N, o, b.outputs[0], haze); return m
def iron_material():
    m, N, o = bk.material('hill_iron'); q = E(N, N.node('ShaderNodeTexCoord').outputs['Object'], True); d = os.path.join(CC, 'rust_coarse_01_2k', 'rust_coarse_01_'); c = N.tex(bk.img(d + 'diff.jpg', 'sRGB'), q * 2.5, ext='REPEAT', proj='BOX'); n = N.ss(0.42, 0.62, N.noise(q, 9.0, 4.0, 0.6)); b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], N.mix((0.075, 0.075, 0.08), c * 0.75, n)); N.put(b.inputs['Roughness'], N.mix(0.45, 0.85, n)); N.put(b.inputs['Metallic'], N.mix(0.85, 0.1, n)); N.t.links.new(bump(N, N.noise(q, 60.0, 3.0), 0.002, 0.7), b.inputs['Normal']); bk.finish(N, o, b.outputs[0]); return m
def ice_glass():
    m, N, o = bk.material('hill_icicle'); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], (0.90, 0.95, 0.98)); N.put(b.inputs['Roughness'], 0.06); N.put(b.inputs['IOR'], 1.31); N.put(b.inputs['Transmission Weight'], 0.86); N.t.links.new(bump(N, N.noise(P * (1.0, 1.0, 0.35), 90.0, 2.0), 0.002, 0.5), b.inputs['Normal']); m.surface_render_method = 'DITHERED'; m.use_raytrace_refraction = True; bk.finish(N, o, b.outputs[0], None); return m
def glass_material():
    """old panes: a little frost grown in from the corners, the room's light behind"""
    m, N, o = bk.material('hill_pane'); uv = E(N, N.node('ShaderNodeUVMap', uv_map='UVMap').outputs[0], True); x, y, _ = N.sep(uv); ex = N.mn(N.mn(x, 1.0 - x), 1.0); ey = N.mn(y, 1.0 - y); P = E(N, N.node('ShaderNodeNewGeometry').outputs['Position'], True); e = N.mn(ex, ey * 0.8 + y * 0.25); fr = N.ss(0.20, 0.0, e + (N.noise(P, 26.0, 5.0, 0.65, dist=1.2) - 0.5) * 0.30); tr = N.node('ShaderNodeBsdfTransparent'); N.put(tr.inputs[0], (0.93, 0.95, 0.94)); gl = N.node('ShaderNodeBsdfGlossy'); N.put(gl.inputs['Roughness'], 0.05); fz = N.node('ShaderNodeFresnel'); fz.inputs[0].default_value = 1.45; a = N.node('ShaderNodeMixShader'); N.t.links.new(fz.outputs[0], a.inputs[0]); N.t.links.new(tr.outputs[0], a.inputs[1]); N.t.links.new(gl.outputs[0], a.inputs[2])
    d = N.node('ShaderNodeBsdfDiffuse'); N.put(d.inputs[0], (0.82, 0.87, 0.92)); t = N.node('ShaderNodeBsdfTranslucent'); N.put(t.inputs[0], (0.85, 0.88, 0.9)); ad = N.node('ShaderNodeMixShader'); ad.inputs[0].default_value = 0.6; N.t.links.new(d.outputs[0], ad.inputs[1]); N.t.links.new(t.outputs[0], ad.inputs[2]); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], fr * 0.72); N.t.links.new(a.outputs[0], mx.inputs[1]); N.t.links.new(ad.outputs[0], mx.inputs[2]); m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = True; bk.finish(N, o, mx.outputs[0], None); return m
def emit_ob(name, part, mats, col, parent=None, smooth_deg=40):
    V, F, U, A = part.get(); ob = bk.mesh_np(name, V, F, {k: v for k, v in A.items() if k != 'mat'}, uv=U, mat=None, col=col); me = ob.data
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    if 'mat' in A: me.polygons.foreach_set('material_index', A['mat'][F[:, 0]].astype(np.int32))
    me.validate(); me.set_sharp_from_angle(angle=math.radians(smooth_deg))
    if parent: ob.parent = parent
    return ob
def shed(col, wood, woodd, iron, snowm):
    root = bpy.data.objects.new('shed_root', None); col.objects.link(root); z0 = float(ND['z_shed']) - 0.33; root.location = (hk.SHED[0], hk.SHED[1], z0); root.rotation_euler.z = hk.SHED_ROT; root.empty_display_size = 0.3
    L, W, e, ridge, sill = hk.SHED_L, hk.SHED_W, 2.64, 3.55, 0.30; l, w = L / 2, W / 2; pit = math.atan2(ridge - e, w); wl = Part(); tr = Part(); FZ = 0.33                                      # FZ: the snow's height on the sill
    # weatherboards, course by course, broken round the openings; door and window set by their distance over the outside ground
    op = {('f'): [(hk.DOOR_U - 0.56, hk.DOOR_U + 0.56, 0.28, 0.28 + hk.DOOR_H + 0.12), (hk.WIN_U - hk.WIN_W / 2 - 0.09, hk.WIN_U + hk.WIN_W / 2 + 0.09, FZ + hk.WIN_Z - 0.06, FZ + hk.WIN_Z + hk.WIN_H + 0.09)]}
    def course_wall(face, half, off, M, zmax):
        z = 0.12; ex = 0.165
        while z < (ridge if zmax else e) - 0.02:
            hw = half if z + ex <= e or not zmax else max(0.0, (ridge - (z + ex * 0.35)) / math.tan(pit)); segs = [(-hw, hw)]
            for (a, b, za, zb) in op.get(face, []):
                if z + ex > za + 0.02 and z < zb - 0.02: segs = [s for (p, q) in segs for s in ((p, min(q, a)), (max(p, b), q)) if s[1] - s[0] > 0.02]
            for p, q in segs:
                if q - p < 0.05: continue
                cut = [p] + sorted(rng.uniform(p + 0.7, q - 0.7, 1).tolist() if q - p > 2.6 else []) + [q]
                for a, b in zip(cut[:-1], cut[1:]): V, F, U, A = board(b - a - 0.004, ex + 0.035, 0.021, 0.004, rng, 0.005, SEAM); V = place(V, rot('x', math.radians(90 - 7.5)), (a + 0.002, 0, z + ex / 2 + rng.normal() * 0.003)); V[:, 1] -= off + 0.012 + rng.uniform(0, 0.004); wl.add(place(V, M), F, U, **A)
            z += ex
    course_wall('f', l, w, np.eye(3), False); course_wall('b', l, w, rot('z', math.pi), False); course_wall('l', w, l, rot('z', -math.pi / 2), True); course_wall('r', w, l, rot('z', math.pi / 2), True)
    def stick(p, q, wd, th, part=tr, up=(0, 0, 1), r=0.006, **k):
        p, q = np.array(p, float), np.array(q, float); x = q - p; Ln = np.linalg.norm(x); x /= Ln; zc = np.array(up, float); y = np.cross(zc, x); y /= np.linalg.norm(y); zc = np.cross(x, y); V, F, U, A = board(Ln, wd, th, r, rng, 0.003, SEAM); part.add(place(V, np.stack([x, y, zc], 1), p), F, U, **A, **k)
    for sx in (-1, 1):
        for sy in (-1, 1): stick((sx * (l + 0.012), sy * (w + 0.035), 0.0), (sx * (l + 0.012), sy * (w + 0.035), e + 0.02), 0.11, 0.045, up=(0, sy, 0)); stick((sx * (l + 0.035), sy * (w + 0.0), 0.0), (sx * (l + 0.035), sy * (w + 0.0), e + 0.02), 0.11, 0.045, up=(sx, 0, 0))
    # roof: rafters' feet, boards, verge
    ov, ovg = 0.34, 0.30
    for s in (-1, 1):
        for x in np.linspace(-l + 0.05, l - 0.05, 8): stick((x, 0, ridge - 0.07), (x, s * (w + ov - 0.03), e - 0.07 - (ov - 0.03) * math.tan(pit)), 0.055, 0.10, up=(0, 0, 1))
        for k in range(9): t = (k + 0.5) / 9 * (w + ov); stick((-l - ovg, s * t, ridge - t * math.tan(pit) + 0.012), (l + ovg, s * t, ridge - t * math.tan(pit) + 0.012), (w + ov) / 9 / math.cos(pit) + 0.02, 0.022, up=(0, s * math.sin(pit), math.cos(pit)))
        for x in (-l - ovg - 0.012, l + ovg + 0.012): stick((x, 0, ridge - 0.085), (x, s * (w + ov - 0.02), e - 0.085 - (ov - 0.02) * math.tan(pit)), 0.17, 0.026, up=(1, 0, 0))
    # door frame, window casing, sash
    du, dw, dh, ds = hk.DOOR_U, hk.DOOR_W, hk.DOOR_H, 0.30; yf = -w - 0.045
    for s in (-1, 1): stick((du + s * (dw / 2 + 0.045), yf, 0.05), (du + s * (dw / 2 + 0.045), yf, ds + dh + 0.10), 0.09, 0.05, up=(0, -1, 0)); stick((du + s * (dw / 2 + 0.012), -w + 0.02, 0.05), (du + s * (dw / 2 + 0.012), -w + 0.02, ds + dh + 0.02), 0.13, 0.024, up=(s, 0, 0))
    stick((du - dw / 2 - 0.12, yf - 0.004, ds + dh + 0.06), (du + dw / 2 + 0.12, yf - 0.004, ds + dh + 0.06), 0.11, 0.055, up=(0, -1, 0)); stick((du - dw / 2 - 0.05, -w - 0.03, ds - 0.03), (du + dw / 2 + 0.05, -w - 0.03, ds - 0.03), 0.20, 0.05)
    wu, ww, wh, wz = hk.WIN_U, hk.WIN_W, hk.WIN_H, FZ + hk.WIN_Z
    for s in (-1, 1): stick((wu + s * (ww / 2 + 0.045), yf, wz - 0.03), (wu + s * (ww / 2 + 0.045), yf, wz + wh + 0.09), 0.09, 0.045, up=(0, -1, 0)); stick((wu + s * (ww / 2 - 0.02), -w - 0.0, wz), (wu + s * (ww / 2 - 0.02), -w - 0.0, wz + wh), 0.05, 0.045, up=(0, -1, 0), r=0.004)
    stick((wu - ww / 2 - 0.12, yf - 0.004, wz + wh + 0.05), (wu + ww / 2 + 0.12, yf - 0.004, wz + wh + 0.05), 0.10, 0.05, up=(0, -1, 0)); stick((wu - ww / 2 - 0.13, -w - 0.075, wz - 0.045), (wu + ww / 2 + 0.13, -w - 0.075, wz - 0.045), 0.15, 0.045)
    for z in (wz + 0.025, wz + wh - 0.025): stick((wu - ww / 2, -w, z), (wu + ww / 2, -w, z), 0.05, 0.045, up=(0, -1, 0), r=0.004)
    nx, nz_ = 5, 3; px, pz = [wu - ww / 2 + 0.045 + (ww - 0.09) * i / nx for i in range(nx + 1)], [wz + 0.05 + (wh - 0.10) * i / nz_ for i in range(nz_ + 1)]
    for x in px[1:-1]: stick((x, -w, wz + 0.04), (x, -w, wz + wh - 0.04), 0.024 if abs(x - wu) > 0.25 else 0.024, 0.036, up=(0, -1, 0), r=0.006)
    for z in pz[1:-1]: stick((wu - ww / 2 + 0.03, -w, z), (wu + ww / 2 - 0.03, -w, z), 0.024, 0.034, up=(0, -1, 0), r=0.006)
    pn = Part()
    for i in range(nx):
        for j in range(nz_): t = rng.normal(size=2) * 0.0016; pn.add([(px[i], -w + 0.004 + t[0], pz[j]), (px[i + 1], -w + 0.004 - t[0], pz[j]), (px[i + 1], -w + 0.004 + t[1], pz[j + 1]), (px[i], -w + 0.004 - t[1], pz[j + 1])], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    emit_ob('shed_boards', wl, wood, col, root); emit_ob('shed_frame', tr, woodd, col, root); emit_ob('shed_panes', pn, glass_material(), col, root)
    # the door: five planks, three ledges, a brace, strap hinges, a latch worn bright; its origin is the hinge line
    dr = Part(); xs = np.cumsum([0] + (np.array([0.19, 0.205, 0.18, 0.20, 0.185]) / 0.96 * dw).tolist())
    for a, b in zip(xs[:-1], xs[1:]): V, F, U, A = board(dh - 0.012 - rng.uniform(0, 0.006), b - a - 0.004, 0.027, 0.005, rng, 0.003, SEAM); dr.add(place(V, np.stack([[0, 0, 1], [1, 0, 0], [0, 1, 0]], 1).astype(float), ((a + b) / 2, 0, 0.006)), F, U, **A, mat=0)
    def ds_(p, q, wd, th, up, mat=0, r=0.005): h = Part(); stick(p, q, wd, th, h, up, r); V, F, U, A = h.get(); dr.add(V, F, U, **A, mat=mat)
    for z in (0.22, 0.98, 1.72): ds_((0.03, 0.026, z), (dw - 0.03, 0.026, z), 0.14, 0.026, (0, 1, 0))
    ds_((0.09, 0.027, 0.30), (dw - 0.10, 0.027, 0.91), 0.12, 0.025, (0, 1, 0)); ds_((0.09, 0.027, 1.06), (dw - 0.10, 0.027, 1.65), 0.12, 0.025, (0, 1, 0))
    for z in (0.22, 1.72):
        x = np.linspace(-0.045, 0.66, 14); wd = np.interp(x, [-0.045, 0.05, 0.55, 0.62, 0.66], [0.028, 0.026, 0.017, 0.026, 0.002]); R = [[(a, -0.0145, z - b), (a, -0.0195, z - b * 0.8), (a, -0.0195, z + b * 0.8), (a, -0.0145, z + b)] for a, b in zip(x, wd)]; V, F = loft(np.array(R)); dr.add(V, F, None, mat=1); V, F = tube([(-0.010, -0.020, z - 0.045), (-0.010, -0.020, z + 0.045)], 0.012, 12); dr.add(V, F, None, mat=1)
        for a in (0.08, 0.24, 0.42, 0.585): V, F = stone((0.018, 0.010, 0.018), rng, 5, 2.4, 0.05, 0); dr.add(V + np.array([a, -0.0205, z]), F, None, mat=1)
    t = np.linspace(0, math.pi, 13); V, F = tube(np.stack([np.full(13, dw - 0.085), -0.018 - 0.045 * np.sin(t) ** 0.7, 0.98 + 0.085 * np.cos(t)], 1), 0.0085, 10); dr.add(V, F, None, mat=2)
    V, F = stone((0.05, 0.007, 0.25), rng, 7, 6, 0.01, 0); dr.add(V + np.array([dw - 0.085, -0.0165, 0.98]), F, None, mat=1)
    door = emit_ob('shed_door', dr, [wood_material('hill_wood_door', (0.92, 0.80, 0.66), 0.28, 0.0), iron, simple('hill_iron_worn', (0.42, 0.40, 0.37), 0.28, 1.0)], bk.collection('hill_door'), root); door.parent = None; h_ = hk.shed_local(du - dw / 2, -w - 0.030); door.location = (h_[0], h_[1], z0 + ds); door.rotation_euler.z = hk.SHED_ROT; door['shut'] = float(hk.SHED_ROT)                                  # its own place in the world: a shot appends it alone
    # the room: plain boards, a floor, a bench, a shelf, a hanging lamp; only what the window and the open door can show
    rm = Part(); I = 0.10
    def slab(a, b, mat=0): a, b = np.array(a, float), np.array(b, float); V, F = kit.cube_sphere(3); rm.add((V * 0.5 + 0.5) * (b - a) + a, F, (V[:, [0, 2]] * 0.5 + 0.5) * [1.0, 0.07] + [0, 0.5], mat=mat, tone=rng.uniform(-1, 1))
    def boards(a, b, z0, z1, out, gable=False):                       # a boarded lining from a to b (plan points), its face toward `out`; an end wall's courses shorten under the rafters
        a, b = np.array(a, float), np.array(b, float); Ln = np.linalg.norm(b - a); x = np.array([*((b - a) / Ln), 0.0]); n = np.array([*out, 0.0]); z = z0
        if Ln < 0.02 or z1 - z0 < 0.02: return
        while z < z1 - 0.01:
            h = min(rng.uniform(0.15, 0.19), z1 - z); k_ = min(1.0, (ridge - 0.10 - (z + h)) / math.tan(pit) / w) if gable else 1.0
            if k_ < 0.06: break
            a_, b_ = (a * [1, k_], b * [1, k_]) if gable else (a, b); V, F, U, A = board(np.linalg.norm(b_ - a_), h - 0.004, 0.03, 0.004, rng, 0.0, SEAM, step=2.0); M = np.stack([x, [0, 0, 1.0], np.cross(x, [0, 0, 1.0])], 1); rm.add(place(V, M, (a_[0], a_[1], z + h / 2)) + n * 0.02, F, U, **A, mat=0); z += h
        zt = min(z1, e - 0.08) if gable else z1; p = np.array([[*a, z0 - 0.02], [*b, z0 - 0.02], [*b, zt], [*a, zt]]) - n * 0.03; q = p - n * 0.05; rm.add(np.vstack([p, q]), [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], None, mat=1, tone=0.0)
    boards((l, w - I), (-l, w - I), 0.28, e - 0.03, (0, -1)); boards((-l + I, w), (-l + I, -w), 0.28, ridge - 0.12, (1, 0), True); boards((l - I, -w), (l - I, w), 0.28, ridge - 0.12, (-1, 0), True)
    for k in range(24): y_ = -w + 0.04 + (k + 0.5) * (2 * w - 0.06) / 24; V, F, U, A = board(L - 0.03, (2 * w - 0.06) / 24 - 0.004, 0.035, 0.004, rng, 0.001, SEAM, step=2.0); rm.add(V + np.array([-l + 0.015, y_, 0.268]), F, U, **A, mat=1)
    a, b, c, d_ = du - dw / 2 - 0.04, du + dw / 2 + 0.04, wu - ww / 2, wu + ww / 2; Y0, Y1 = -w + 0.012, -w + I
    for x0, x1, z0_, z1_ in ((-l, a, 0.28, e - 0.03), (b, c, 0.28, e - 0.03), (d_, l, 0.28, e - 0.03), (a, b, ds + dh + 0.03, e - 0.03), (c, d_, 0.28, wz - 0.01), (c, d_, wz + wh + 0.01, e - 0.03)): boards((x0, Y1 - 0.03), (x1, Y1 - 0.03), z0_, z1_, (0, 1))
    slab((0.0, -w + I, FZ + 0.72), (2.35, -w + 0.78, FZ + 0.78), 1)
    for x in (0.10, 2.25): slab((x - 0.04, -w + 0.62, 0.28), (x + 0.04, -w + 0.70, FZ + 0.72), 1)
    slab((-0.4, w - 0.42, 1.55), (2.4, w - I, 1.59), 1); slab((-2.2, w - 0.42, 1.25), (-0.9, w - I, 1.29), 1)
    for k in range(26): x = rng.uniform(-2.1, 2.3); sh = 1.59 if x > -0.35 else 1.29; (x < -0.9 or x > -0.35) and slab((x - rng.uniform(0.03, 0.08), w - 0.36, sh), (x + rng.uniform(0.03, 0.08), w - 0.16, sh + rng.uniform(0.08, 0.30)), int(rng.randint(1, 4)))
    for k in range(7): x = 0.35 + k * 0.27; slab((x - 0.012, w - 0.125, 1.95 - rng.uniform(0.18, 0.42)), (x + 0.012 + rng.uniform(0, 0.03), w - I, 1.98), 3)
    for s in (-1, 1): V, F, U, A = board(L - 0.02, (w + 0.05) / math.cos(pit), 0.03, 0.004, rng, 0.0, SEAM); rm.add(place(V, rot('x', -s * pit), (-l + 0.01, s * (w / 2 + 0.01), (ridge + e) / 2 - 0.075)), F, U, mat=0, tone=0.0)
    emit_ob('shed_room', rm, [wood_material('hill_wood_room', (1.0, 0.72, 0.46), 0.0, 0.0, 1.5), wood_material('hill_wood_dark', (0.75, 0.52, 0.36), 0.0, 0.0, 1.0), simple('hill_room_tin', (0.30, 0.22, 0.13), 0.6), simple('hill_room_tool', (0.10, 0.085, 0.07), 0.45, 0.4)], col, root)
    lm = Part(); V, F = tube([(0.55, 0.2, ridge - 0.25), (0.55, 0.2, 2.19)], 0.006, 6); lm.add(V, F, None, mat=0); V, F = loft(np.array([[(0.55 + r_ * math.cos(a_), 0.2 + r_ * math.sin(a_), z) for a_ in np.arange(20) / 20 * 2 * math.pi] for r_, z in ((0.03, 2.20), (0.05, 2.18), (0.19, 2.06), (0.195, 2.05), (0.185, 2.052), (0.045, 2.165))]), True, False); lm.add(V, F, None, mat=0); V, F = kit.cube_sphere(7); V = V / np.linalg.norm(V, axis=1)[:, None]; lm.add(V * 0.042 + np.array([0.55, 0.2, 2.045]), F, None, mat=1)
    lo = emit_ob('shed_lamp_shade', lm, [simple('hill_shade', (0.05, 0.07, 0.055), 0.4), simple('hill_bulb', (1, .8, .5), 0.5, 0, (1.0, 0.56, 0.22), 60.0, param='shed')], col, root); lo.visible_shadow = False
    for nm in ('shed_room', 'shed_boards'):                            # nothing of the walls may stand out through the roof
        q_ = np.array([v.co[:] for v in bpy.data.objects[nm].data.vertices]); up_ = float((q_[:, 2] - (ridge - np.abs(q_[:, 1]) * math.tan(pit))).max()); print('ROOF', nm, 'highest point against the roof boards %+.3f m' % up_, 'OK ' if up_ < 0.09 else 'Error: through the roof')
    # snow on the roof: one quilt, thick, its lip hanging past the eaves, thin round the warm pipe
    nu, prof = 220, []; T0 = 0.30; t = np.linspace(-1, 1, 121); half = w + ov
    pipe = np.array([1.75, 0.62]); X = np.linspace(-l - ovg - 0.15, l + ovg + 0.15, nu); rows = []
    for x in X:
        en = min(1.0, max(0.0, (l + ovg + 0.15 - abs(x)) / 0.20)); en = math.sqrt(1 - (1 - en) ** 2); lip = 0.13 + 0.055 * float(hk.noise(np.array([x / 0.9]), np.array([3.3]))[0]) * 1.6; ss_ = t * (half + lip); ab = np.abs(ss_); base = ridge - ab * math.tan(pit) + 0.03; n1 = 0.05 * hk.noise(x / 1.1 + 5, ss_ / 0.9) + 0.022 * hk.noise(x / 0.34, ss_ / 0.4 + 9); th = (T0 + n1) * (0.88 + 0.12 * np.exp(-(ab / 0.5) ** 2)); end = np.clip((half + lip - ab) / 0.24, 0, 1); th = th * np.sqrt(1 - (1 - end) ** 2) * en; dp = np.hypot(x - pipe[0], ss_ - pipe[1]); th = th * hk.ss(0.10, 0.52, dp) + 0.0
        crest = 0.10 * np.exp(-(ss_ / 0.22) ** 2); z = base + th - crest * en; sag = 0.11 * hk.ss(half - 0.10, half + 0.13, ab) * (0.7 + 0.9 * hk.noise(x / 0.6 + 3, np.sign(ss_) * 4.0)); top = np.stack([np.full_like(ss_, x), ss_, z - sag], 1); bot = np.stack([np.full_like(ss_, x), ss_, base - 0.012 - sag * 1.35 - 0.02 * hk.ss(half - 0.05, half + 0.1, ab)], 1); rows.append(np.vstack([top, bot[::-1]]))
    V, F = loft(np.array(rows)[:, ::-1], True, False); so = bk.mesh_np('shed_roof_snow', V, F, mat=snowm, col=col); so.parent = root
    # snow on the sill, the door's head, the muntins
    sp = Part()
    def ledge(p, q, wd, th):
        p, q = np.array(p, float), np.array(q, float); n = max(6, int(np.linalg.norm(q - p) / 0.03)); s = np.linspace(0, 1, n); a_ = np.linspace(0, math.pi, 9); R = []
        for k in range(n): h = th * (0.75 + 0.9 * hk.noise(s[k] * np.linalg.norm(q - p) / 0.23 + p[0] * 3, p[2] * 5.0)) * min(1, math.sqrt(max(0.0, 1 - (1 - min(s[k], 1 - s[k]) / 0.06) ** 2)) if min(s[k], 1 - s[k]) < 0.06 else 1); c = p + (q - p) * s[k]; R.append([c + np.array([0, -wd / 2 * math.cos(b_), max(h, 0.001) * math.sin(b_) ** 0.7]) for b_ in a_])
        V, F = loft(np.array(R), True, True); sp.add(V, F)
    ledge((wu - ww / 2 - 0.12, -w - 0.085, wz - 0.022), (wu + ww / 2 + 0.12, -w - 0.085, wz - 0.022), 0.12, 0.055); ledge((du - dw / 2 - 0.12, yf - 0.006, ds + dh + 0.114), (du + dw / 2 + 0.12, yf - 0.006, ds + dh + 0.114), 0.052, 0.03); ledge((wu - ww / 2 - 0.12, yf - 0.006, wz + wh + 0.098), (wu + ww / 2 + 0.12, yf - 0.006, wz + wh + 0.098), 0.05, 0.03)
    for z in pz[1:-1]:
        for i in range(nx): (rng.rand() < 0.8) and ledge((px[i] + 0.016, -w - 0.017, z + 0.011), (px[i + 1] - 0.016, -w - 0.017, z + 0.011), 0.026, rng.uniform(0.007, 0.018))
    for i in range(nx): ledge((px[i] + 0.012, -w - 0.018, pz[0] - 0.002), (px[i + 1] - 0.012, -w - 0.018, pz[0] - 0.002), 0.034, 0.026)
    V, F, U, A = sp.get(); so = bk.mesh_np('shed_ledge_snow', V, F, mat=snowm, col=col); so.parent = root
    # icicles along the front eave, grown in families
    ic = Part(); x = -l - 0.2
    while x < l + 0.2:
        fam = 0.5 + 0.9 * hk.noise(np.array([x / 0.8]), np.array([2.0]))[0]; ln = max(0.02, rng.gamma(2.0, 0.085) * (fam + 0.45)); ln = min(ln, 0.42); over = abs(x - hk.DOOR_U) < 0.75; ln = min(ln, 0.10 + 0.05 * rng.rand()) if over else ln; n = 9 + int(ln * 40); s = np.linspace(0, 1, n); r_ = (0.0045 + 0.034 * ln ** 0.75) * (1 - s) ** 0.72 * (1 + 0.09 * np.sin(s * ln * 420 + rng.uniform(0, 6))) + 0.0012 * (s < 0.995); y_ = -(half + 0.085); zt = ridge - (half + 0.085) * math.tan(pit) - 0.055
        P = np.stack([x + 0.006 * hk.noise(s * 3 + x * 9, s * 0 + 1.0), y_ + 0.01 * s * rng.normal() + 0.0 * s, zt - ln * s + 0.045 * (1 - s) ** 4], 1); V, F = tube(P, r_, 10); (not over or rng.rand() < 0.5) and ic.add(V, F); x += rng.gamma(2.2, 0.036) + 0.014
    emit_ob('shed_icicles', ic, ice_glass(), col, root, 180)
    # the pipe and its hat
    pp = Part(); zr = ridge - pipe[1] * math.tan(pit); a_ = np.arange(28) / 28 * 2 * math.pi; R = lambda r_, z, x=0.0: [(pipe[0] + x + r_ * math.cos(b), pipe[1] + r_ * math.sin(b), z) for b in a_]
    V, F = loft(np.array([R(0.066, zr - 0.35), R(0.066, zr + 0.30), R(0.069, zr + 0.302), R(0.071, zr + 0.31), R(0.069, zr + 0.318), R(0.0655, zr + 0.32, 0.004), R(0.0655, zr + 1.02, 0.012), R(0.067, zr + 1.024, 0.012), R(0.0665, zr + 1.03, 0.012), R(0.061, zr + 1.028, 0.012), R(0.061, zr + 0.75, 0.01)]), True, False); pp.add(V, F)
    V, F = loft(np.array([R(0.30, zr - 0.12), R(0.22, zr - 0.035), R(0.10, zr + 0.055), R(0.072, zr + 0.10), R(0.068, zr + 0.105)]), True, False); pp.add(V, F); V, F = loft(np.array([R(0.118, zr + 1.105, 0.012), R(0.120, zr + 1.108, 0.012), R(0.119, zr + 1.112, 0.012), R(0.065, zr + 1.15, 0.012), R(0.012, zr + 1.185, 0.012)]), True, True); pp.add(V, F)
    for k in range(3): b = k * 2.09 + 0.4; V, F = tube([(pipe[0] + 0.012 + 0.064 * math.cos(b), pipe[1] + 0.064 * math.sin(b), zr + 0.96), (pipe[0] + 0.012 + 0.09 * math.cos(b), pipe[1] + 0.09 * math.sin(b), zr + 1.115)], 0.004, 6); pp.add(V, F)
    emit_ob('shed_pipe', pp, iron, col, root); em = bpy.data.objects.new('shed_smoke_from', None); em.location = (pipe[0] + 0.012, pipe[1], zr + 1.09); em.parent = root; em.empty_display_size = 0.1; col.objects.link(em)
    # the lamp's real light
    ld = bpy.data.lights.new('shed_lamp', 'POINT'); ld.color = (1.0, 0.56, 0.24); ld.energy = 95.0; ld.shadow_soft_size = 0.045; ld.shadow_maximum_resolution = 0.012; ld.use_custom_distance = True; ld.cutoff_distance = 16.0; lo_ = bpy.data.objects.new('shed_lamp', ld); lo_.location = (0.55, 0.2, 2.02); lo_.parent = root; bk.collection('hill_shed_light', col).objects.link(lo_); return root
def wall(col, stonem, snowm, wood, iron):
    P = Part(); S = Part(); core = Part(); H = 0.64
    for nm, sg in (('wallA', 1), ('wallB', -1)):
        W_ = ND[nm]; c, gz, sz = W_[:, :2], W_[:, 2], W_[:, 3]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; Lm = min(s[-1], 46.0); at = lambda q: (np.array([np.interp(q, s, c[:, 0]), np.interp(q, s, c[:, 1])]), np.array([np.interp(q, s, T[:, 0]), np.interp(q, s, T[:, 1])]), float(np.interp(q, s, gz)))
        q = np.linspace(0, Lm, int(Lm / 0.5)); R = []
        for k in q: p, t, z = at(k); n = np.array([-t[1], t[0]]); R.append([(*(p + n * 0.13), z - 0.3), (*(p + n * 0.10), z + H - 0.06), (*(p - n * 0.10), z + H - 0.06), (*(p - n * 0.13), z - 0.3)])
        V, F = loft(np.array(R)); core.add(V, F); fall = lambda k: 1 - 0.30 * max(0.0, float(hk.noise(np.array([k / 5.2 + 3 * sg]), np.array([4.4]))[0])) * 2
        for side in (-1, 1):
            z = -0.10; row_ = 0
            while z < H - 0.04:
                h = rng.uniform(0.085, 0.165) * (1.15 - 0.35 * z / H); k = rng.uniform(-0.10, 0.0)
                while k < Lm:
                    far = k > 24; w_ = np.clip(rng.gamma(6, 0.045), 0.13, 0.55) * (1.25 if far else 1.0); dp = rng.uniform(0.17, 0.24); p, t, z0 = at(k + w_ / 2); n = np.array([-t[1], t[0]]); a = math.atan2(t[1], t[0])
                    if z + h * 0.6 < H * fall(k): V, F = stone((w_ - 0.004, dp, h + 0.004), rng, 5 if far else 7, rng.uniform(3.6, 6.0), 0.10, 3); bat = 0.205 - 0.075 * z / H + rng.normal() * 0.010; V = place(V, rot('z', a + rng.normal() * 0.05) @ rot('x', rng.normal() * 0.05) @ rot('y', rng.normal() * 0.045)); yl = np.abs(V[:, 1]) / dp; P.add(V + np.array([*(p + n * side * (bat - dp * 0.22)), z0 + z + h / 2]), F, None, tone=rng.uniform(-1, 1), cav=np.clip(1.15 - 2.3 * np.maximum(np.abs(V @ np.array([math.cos(a), math.sin(a), 0])) / w_ * 0 + (V @ np.array([n[0], n[1], 0]) * side) / dp + 0.35, 0), 0, 1))
                    k += w_ + rng.uniform(0.0, 0.012)
                z += h; row_ += 1
        k = 0.02
        while k < Lm: w_ = rng.uniform(0.07, 0.15); p, t, z0 = at(k + w_ / 2); a = math.atan2(t[1], t[0]); hh = rng.uniform(0.19, 0.27); V, F = stone((w_ - 0.004, rng.uniform(0.30, 0.38), hh), rng, 5 if k > 24 else 7, rng.uniform(3, 5), 0.13, 3); P.add(place(V, rot('z', a) @ rot('y', 0.16 + rng.normal() * 0.09)) + np.array([*p, z0 + H * fall(k) + hh / 2 - 0.05]), F, None, tone=rng.uniform(-1, 1), cav=0.0); k += w_ * 0.98
        # what lies along its top: one soft roll, thin where a cope stone stands proud, fallen away here and there
        q = np.arange(0.0, Lm, 0.035); m = 23; b = np.linspace(-1, 1, m); R = []
        for k in q:
            p, t, z0 = at(k); n = np.array([-t[1], t[0]]); nn = hk.noise(np.array([k / 0.62 + 9 * sg]), np.array([1.0]))[0]; n2 = hk.noise(np.array([k / 0.16 + 9 * sg]), np.array([6.0]))[0]; n3 = hk.noise(np.array([k / 2.7 + sg]), np.array([8.0]))[0]; th = max(0.0, 0.105 + 0.10 * nn + 0.030 * n2 + 0.05 * n3); en = min(1, k / 0.2 + 0.05, (Lm - k) / 0.2 + 0.05); th *= math.sqrt(max(0, 1 - (1 - en) ** 2)); hw = (0.185 + 0.035 * nn + 0.02 * n2) * (0.4 + 0.6 * min(1, th / 0.09)); top = z0 + H * fall(k) + 0.165 + 0.02 * n2
            off = 0.012 * n3; R.append([(*(p + n * (hw * x + off)), top + th * (1 - abs(x) ** 2.6) ** 0.62 - 0.055 * abs(x) ** 3 + 0.010 * hk.noise(np.array([k / 0.11]), np.array([x * 2.2]))[0]) for x in b] + [(*(p + n * (hw * x * 0.9 + off)), top - 0.075 - 0.02 * abs(x)) for x in b[::-1]])
        V, F = loft(np.array(R), True, True); S.add(V, F)
    emit_ob('wall_stones', P, stonem, col, None, 180); emit_ob('wall_core', core, simple('hill_wall_core', (0.03, 0.028, 0.025), 1.0), col); V, F, U, A = S.get(); bk.mesh_np('wall_snow', V, F, mat=snowm, col=col)
    # posts: rough-dressed monoliths; the taller, on the +X side, carries the herm
    gz = float(ND['z_gate']); u = hk.WALL_DIR; a = math.atan2(u[1], u[0])
    for nm, sg, h, wd in (('gate_post_tall', 1, 1.22, 0.31), ('gate_post', -1, 1.06, 0.27)):
        c = hk.GATE + u * sg * (hk.GATE_W / 2 + wd / 2); n = 26; g = np.linspace(-1, 1, 11); pr = np.array([(x, -1) for x in g[:-1]] + [(1, y) for y in g[:-1]] + [(-x, 1) for x in g[:-1]] + [(-1, -y) for y in g[:-1]]); th = np.arctan2(pr[:, 1], pr[:, 0]); r_ = 1 / (np.abs(np.cos(th)) ** 7 + np.abs(np.sin(th)) ** 7) ** (1 / 7); base = np.stack([np.cos(th) * r_, np.sin(th) * r_], 1) * wd / 2; zz = np.r_[np.linspace(-0.45, h - 0.03, n), h - 0.012, h - 0.003, h]; ins = np.r_[np.ones(n), 0.965, 0.90, 0.80]; R = []
        for z, i in zip(zz, ins): q = base * i * (1.05 - 0.05 * z / h); k = 1 + 0.045 * hk.noise(q[:, 0] * 6 + 7 * sg, q[:, 1] * 6 + z * 4.3) + 0.022 * hk.noise(q[:, 0] * 17 + z * 15, q[:, 1] * 17 - z * 9); R.append(np.column_stack([q * k[:, None], np.full(len(q), z)]))
        V, F = loft(np.array(R)); p = Part(); p.add(place(V, rot('z', a)) + np.array([*c, gz]), F, None, tone=0.2, cav=0.0); emit_ob(nm, p, stonem, col, None, 180); print(nm, 'top centre', (*c, gz + h))
        if sg < 0: tm = np.linspace(-1, 1, 15); R = [[((wd / 2 - 0.012) * x * (1 - abs(y) ** 3) ** 0.33 * 1.0, (wd / 2 - 0.012) * y, h - 0.02 + max(0.0, 0.12 * (1 - abs(x) ** 2.4) ** 0.6 * (1 - abs(y) ** 2.4) ** 0.6 + 0.012 * hk.noise(np.array([x * 1.5]), np.array([y * 1.5]))[0])) for y in tm] for x in tm]; V, F = loft(np.array(R), False, False); cp = place(V, rot('z', a)) + np.array([*c, gz]); bk.mesh_np('gate_post_snow', cp, F, mat=snowm, col=col)
    # the gate stands open, its foot frozen in
    hc = hk.GATE - u * (hk.GATE_W / 2 - 0.015); root = bpy.data.objects.new('gate_hinge', None); root.location = (*hc, gz); root.rotation_euler.z = a + math.radians(-97); root.empty_display_size = 0.2; col.objects.link(root); G = Part(); GS = Part(); Lg = 1.16
    def st(p, q, wd, th, up, mat=0, r=0.006): p, q = np.array(p, float), np.array(q, float); x = q - p; Ln = np.linalg.norm(x); x /= Ln; zc = np.array(up, float); y = np.cross(zc, x); y /= np.linalg.norm(y); zc = np.cross(x, y); V, F, U, A = board(Ln, wd, th, r, rng, 0.004, SEAM); G.add(place(V, np.stack([x, y, zc], 1), p), F, U, **A, mat=mat)
    st((0.05, 0, 0.04), (0.05, 0, 1.10), 0.085, 0.07, (0, 1, 0)); st((Lg, 0, 0.06), (Lg, 0, 1.02), 0.075, 0.06, (0, 1, 0)); bars = (0.14, 0.32, 0.50, 0.70, 0.94)
    for z in bars: st((0.05, 0.0, z), (Lg + 0.01, 0.0, z - 0.012), 0.078, 0.024, (0, 1, 0))
    st((0.08, -0.028, 0.14), (Lg - 0.03, -0.028, 0.90), 0.07, 0.022, (0, 1, 0))
    for z in (0.22, 0.90): x = np.linspace(-0.03, 0.46, 9); V, F = loft(np.array([[(k, 0.036, z - 0.018), (k, 0.041, z - 0.015), (k, 0.041, z + 0.015), (k, 0.036, z + 0.018)] for k in x])); G.add(V, F, None, mat=1); V, F = tube([(-0.035, 0.03, z - 0.05), (-0.035, 0.03, z + 0.05)], 0.011, 10); G.add(V, F, None, mat=1)
    for z in bars:
        n = 40; s = np.linspace(0, 1, n); b_ = np.linspace(0, math.pi, 9); R = []
        for k in s: h = max(0.0015, (0.030 if z > 0.9 else 0.014) * (1.0 + 1.7 * hk.noise(np.array([k * 5 + z * 9]), np.array([z * 4]))[0])) * min(1, min(k, 1 - k) / 0.03 + 0.03); R.append([(0.09 + (Lg - 0.10) * k, -0.013 * math.cos(q) * (1.1 if z > 0.9 else 1.0), z + 0.037 - 0.012 * k + h * math.sin(q) ** 0.6) for q in b_])
        V, F = loft(np.array(R)); GS.add(V, F)
    emit_ob('gate', G, [wood, iron], col, root); V, F, U, A = GS.get(); o = bk.mesh_np('gate_snow', V, F, mat=snowm, col=col); o.parent = root
def herm(col, mat, snowm):
    u = hk.WALL_DIR; c = hk.GATE + u * (hk.GATE_W / 2 + 0.31 / 2); z = float(ND['z_gate']) + 1.22 - 0.03; back = hk.PATHC[int(9.0 / 0.05)] - hk.GATE; a = math.atan2(back[1], back[0]) - math.pi / 2; d = np.load(os.path.join(hk.DATA, 'herm.npz')); ob = bk.mesh_np('herm', d['v'], d['f'], dict(cav=d['cav'], edge=d['edge'], tone=np.zeros(len(d['v']))), mat=mat, col=col); ob.location = (*c, z); ob.rotation_euler.z = a
    d = np.load(os.path.join(hk.DATA, 'herm_snow.npz')); s = bk.mesh_np('herm_snow', d['v'], d['f'], mat=snowm, col=col); s.location = ob.location; s.rotation_euler = ob.rotation_euler; print('herm at', tuple(ob.location), 'faces the shed along', back)
if __name__ == '__main__':
    bk.reset(); bk.sky_groups(); wood = wood_material('hill_wood', (0.95, 0.88, 0.80), 0.60, 0.9, 1.7, haze=None); woodd = wood_material('hill_wood_trim', (0.80, 0.70, 0.60), 0.40, 0.9, 1.5, haze=None); iron = iron_material(); snowm = bk.snow_material('hill_snow_lying', near=False, haze=None); shed(bk.collection('hill_shed'), wood, woodd, iron, snowm); wall(bk.collection('hill_wall'), stone_material('hill_stone', haze=None), snowm, wood, iron)
    for o in bpy.data.objects:
        if o.type == 'MESH': print(o.name, len(o.data.polygons))
    H_ = bk.collection('hill_herm'); herm(H_, stone_material('hill_herm', (0.46, 0.43, 0.375), 0.8, 0.0, scale=2.2, object_space=True, haze=None), snowm); bk.save('set.blend'); print('SET OK')
