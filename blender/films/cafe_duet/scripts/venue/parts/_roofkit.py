"""_roofkit.py: what a Chinese hall's roof is made of, each piece modelled once and set many times: bracket sets with slotted blocks and slotted arms (Qing rules, counted in KB), rafters, glazed tiles, ridge courses, bells.
Measures and outlines: _rooflayout.py. Pages: roof_glaze, roof_paint (assets/pages/roof_pages.py), roof_beasts (assets/roof). Film: everything; GAME: fewer facets, no hidden faces; VR: outlines and colour only."""
use('_rooflayout')
import json
HEADN = 1 if VR else 2 if GAME else 4
RND = random.Random(77)
def _pg(page, k):      # the film reads the 4K page, the light levels the 2K one
    return next(f for f in [os.path.join(PG, f'{page}_{k}{q}.png') for q in (('_1k', '_2k', '') if VR else ('_2k', '') if GAME else ('',))] if os.path.exists(found(f)))

# ================================================================================================ materials
def glazed(name='roof_glaze', page='roof_glaze', gain=1.16):
    """green lead glaze: the drawn page, every tile its own tone (a few are later replacements in another green), and in the film what weather does to a whole roof: dust, moss in the shade and towards the eaves, rain streaks"""
    s = Shade(name); u = s.uv(); p = lambda k, d: s.image(_pg(page, k), u, d); c, o = p('colour', False), p('orm', True); t = s.tone(); ro = s.rgb(o, 1); k = s.mix(1., c, s.stops(t, *[(q, tuple(v * gain for v in w)) for q, w in ((0., (.66, .74, .66)), (.30, (.82, .88, .80)), (.62, (1., 1., .96)), (.90, (1.16, 1.12, .98)), (.945, (.62, .86, .98)), (.985, (1.55, 1.22, .72)))]), 'MULTIPLY')      # gain: a dusk scene swallows half of a true green glaze; k = s.mix(s.sub(1., s.rgb(o, 0)), k, s.mix(1., k, (.34, .30, .24), 'MULTIPLY'))
    if not GAME:
        x = s.pos(); n = s.xyz(s.nrm(), 2); big = s.noise(.55, x, 4.); fine = s.noise(9., x, 5., .62); streak = s.noise(3.2, x, 3., stretch=(1., 1., .16)); dust = s.mul(s.span(s.add(s.mul(big, .8), s.mul(fine, .55)), .58, .86), s.span(n, .35, .95, 0., .55)); k = s.mix(dust, k, s.mix(fine, (.105, .090, .064), (.17, .15, .115))); ro = s.lerp(dust, ro, .80); moss = s.mul(s.span(s.add(s.mul(s.noise(.8, x, 4.), 1.), s.mul(fine, .35)), .70, .84), s.span(n, .3, .9)); k = s.mix(s.mul(moss, .75), k, s.mix(fine, (.020, .034, .010), (.062, .078, .020))); ro = s.lerp(moss, ro, .92); k = s.mix(s.mul(s.span(streak, .52, .72), .30), k, s.mix(1., k, (.42, .42, .38), 'MULTIPLY'))
    return s.set(color=k, rough=ro, normal=s.relief(p('normal', True)), coat=0. if GAME else .25, coat_rough=.10, spec=.55)
def painted_wood(name, page, dust=.45, vary=.16, tint=None): return pagedr(name, page, dust, vary, tint)
def pagedr(name, page, dust=.45, vary=.16, tint=None):
    """like kit.paged, with 2K pages in the light levels, dust lying on what looks up and soot under it"""
    s = Shade(name); u = s.uv(); p = lambda k, d: s.image(_pg(page, k), u, d); c, o = p('colour', False), p('orm', True); n = s.xyz(s.nrm(), 2); k = s.mix(1., c, s.span(s.tone(), 0., 1., 1 - vary, 1 + vary, smooth=False), 'MULTIPLY'); k = s.mix(1., k, tint, 'MULTIPLY') if tint else k; k = s.mix(.6, k, s.rgb(o, 0), 'MULTIPLY'); ro = s.rgb(o, 1)
    if not GAME: f = s.noise(7., detail=4.); d = s.mul(s.span(n, .45, 1., 0., dust), s.span(f, .25, .75, .5, 1.)); k = s.mix(d, k, (.155, .130, .100)); ro = s.lerp(d, ro, .92); k = s.mix(s.mul(s.span(s.noise(1.1, detail=3.), .45, .75), .28), k, s.mix(1., k, (.45, .40, .36), 'MULTIPLY'))
    return s.set(color=k, normal=s.relief(p('normal', True)), rough=ro, metal=s.rgb(o, 2))
def bronze(name='roof_bronze'):
    """cast bronze a hundred winters old: brown, green where water stands and runs, bright where metal strikes metal"""
    s = Shade(name); x = s.obj(); a = s.noise(22., x, 9., .65); r = s.noise(9., x, 6., stretch=(1., 1., .22)); v = s.span(s.add(s.mul(a, .7), s.mul(r, .55)), .62, .80); n = s.xyz(s.nrm(), 2); v = s.max(v, s.mul(s.span(n, .4, .9), .7)); k = s.mix(v, s.mix(a, (.085, .048, .022), (.20, .115, .045)), s.mix(s.noise(60., x, 5.), (.045, .115, .085), (.125, .235, .175)))
    return s.set(color=k, rough=s.lerp(v, .38, .85), metal=s.lerp(v, 1., .1), normal=s.bump(s.add(a, s.mul(v, .5)), .0025, strength=.5))
_M = {}
def M_(k):
    if k not in _M: _M[k] = dict(PAINT=lambda: pagedr('roof_paint', 'roof_paint', .5, .13), GLAZE=glazed, BEAM=lambda: pagedr('roof_beam', 'roof_beam', .5, .08), BEAST=lambda: glazed('roof_beasts', 'roof_beasts', 1.34), BRONZE=bronze, ROOFRED=lambda: paged('roof_red', 'trim', dust=.5, vary=.16, tint=(.80, .66, .62)) if not GAME else pagedr('roof_red', 'roof_red', .5, .16, (.80, .66, .62)), LIME=lambda: mat('roof_lime', (.30, .27, .22), .92, 0., .25, .08, 30., vary=.1))[k]()
    return _M[k]

# ================================================================================================ shapes with a page on them
def solid(name, V, F, UV, m, sharp=.5, smooth=True):
    """points, faces and one uv a face corner (page millimetres already divided)"""
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(map(float, p)) for p in V], [], F); d.materials.append(m); d.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(UV, 'f4').reshape(-1)); d.polygons.foreach_set('use_smooth', [smooth] * len(F)); smooth and d.set_sharp_from_angle(angle=sharp); o = bpy.data.objects.new(name, d); col.objects.link(o); return o
def puv(x, y): return x / PAINT_W, 1 - y / PAINT_H
def guv(x, y): return x / GLAZE_W, 1 - y / GLAZE_H
def inset(P, d):
    P = np.asarray(P, float); e = np.roll(P, -1, 0) - P; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12); n = np.stack([-e[:, 1], e[:, 0]], 1); m = n + np.roll(n, 1, 0); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9); return P + m * (d / np.maximum((m * n).sum(1, keepdims=True), .45))
def member(P, t, c, name='arm', ch=.0025, line=True, see=(-1, 1)):
    """a sawn, painted timber: outline P (x, z in KB, counterclockwise), t thick along y, colour c ('b' or 'g'). On both faces a pale and a dark line follow the edge, whatever its shape"""
    P = np.asarray(P, float) * KB; n = len(P); s = np.r_[0, np.cumsum(np.linalg.norm(np.roll(P, -1, 0) - P, axis=1))] * 1000; u0 = RND.random() * PAINT_W; V, F, W = [], [], []; h = t / 2; xz = lambda Q, y: [(q[0], y, q[1]) for q in Q]
    ly = PAINT['line_' + c][0]; ry, rh = PAINT['rim_' + c]; fy, fh = PAINT['field_' + c]; fz0 = P[:, 1].min() * 1000; fo = RND.uniform(4, max(5, fh - 6 - (P[:, 1].max() * 1000 - fz0))); fu = lambda q: puv(u0 + q[0] * 1000, fy + fh - fo - (q[1] * 1000 - fz0)); lw = 9.5
    def ring(a, b, ya, yb, ua, ub, flip):      # quads between two loops of n points; ua, ub: page y of the two borders
        i0 = len(V); V.extend(xz(a, ya)); V.extend(xz(b, yb))
        for i in range(n):
            j = (i + 1) % n
            if GAME and a is b and min(P[i, 1], P[j, 1]) > .98 * KB: continue      # nobody looks at the top of an arm
            q = [i0 + i, i0 + j, i0 + n + j, i0 + n + i]; w = [puv(u0 + s[i], ua), puv(u0 + s[i + 1], ua), puv(u0 + s[i + 1], ub), puv(u0 + s[i], ub)]; F.append(q[::-1] if flip else q); W.extend(w[::-1] if flip else w)
    if VR: ax, ay, aw, ah = ARM[c]; zr = max(1e-6, P[:, 1].max() - P[:, 1].min()); u1 = ax + 6 + RND.random() * max(0., aw - 12 - np.ptp(P[:, 0]) * 1000); fu = lambda q: puv(u1 + min(aw - 12, (q[0] - P[:, 0].min()) * 1000), ay + ah - (q[1] - P[:, 1].min()) / zr * ah)
    def cap(Q, y, flip): i0 = len(V); V.extend(xz(Q, y)); q = list(range(i0, i0 + n)); w = [fu(p) for p in Q]; F.append(q if flip else q[::-1]); W.extend(w if flip else w[::-1])
    ry, rh = (ry, rh) if t < .062 else (fy, fh); m0, m1 = ry + rh / 2 - t * 500, ry + rh / 2 + t * 500
    see = see if GAME else (-1, 1)      # see: which faces anybody can see (light levels only)
    if VR: ring(P, P, -h, h, m0, m1, True); [cap(P, sg * h, sg < 0) for sg in see]; return solid(name, V, F, W, M_('PAINT'))
    if GAME: ch = 0.
    ring(P, P, -h + ch, h - ch, m0, m1, True)
    for sg in see:
        a = inset(P, ch) if ch else P; b = inset(P, ch + lw / 1000)
        if ch: ring(P, a, sg * (h - ch), sg * h, ly, ly + 1.0, sg > 0)
        ring(a, b, sg * h, sg * h, ly + 1.0, ly + 1. + lw, sg > 0); cap(b, sg * h, sg < 0)
    return solid(name, V, F, W, M_('PAINT'), .45)
def dou(wx, wy, h, slot, c, sx=1., sy=1., name='block'):
    """a bearing block (sizes in KB): hollowed foot, waist, and ears left standing round the slot the arms lie in. slot: 'x' (an arm along x lies in it), 'y', 'xy', '' (none)"""
    wx, wy, h, sx, sy = (q * KB for q in (wx, wy, h, sx, sy)); V, F, W = [], [], []; ly = PAINT['line_' + c][0]; fy, fh = PAINT['field_' + c]; u0 = RND.random() * 1200; top = h if not slot else .6 * h
    rows = [(.76, 0.), (.80, .2), (1., .4), (1., top / h)] if not GAME else [(.78, 0.), (1., .4), (1., 1.)] if wx > .15 or (not VR and wx > .09) else [(.80, 0.), (1., 1.)]
    if GAME: top = h
    def face(q, z0, z1, w):      # a side panel with its lines: q = 4 corners, outer borders carry the line page
        V.extend(q); i = len(V) - 4; F.append((i, i + 1, i + 2, i + 3)); W.extend(w)
    fld = (lambda x, z: puv(u0 + x * 1000, fy + 40 + (h - z) * 1000)) if not VR else (lambda x, z: puv(ARM[c][0] + 200 + (u0 % 300) + x * 1000, ARM[c][1] + ARM[c][3] * (1 - z / h)))
    for j in range(len(rows) - 1):
        (r0, z0), (r1, z1) = rows[j], rows[j + 1]; z0, z1 = z0 * h, z1 * h
        for k in range(4):
            a, b = [(-1, -1), (1, -1), (1, 1), (-1, 1)][k], [(1, -1), (1, 1), (-1, 1), (-1, -1)][k]; p = lambda e, r, z: (e[0] * wx / 2 * r, e[1] * wy / 2 * r, z); L = (wx if k % 2 == 0 else wy) / 2; face([p(a, r0, z0), p(b, r0, z0), p(b, r1, z1), p(a, r1, z1)], z0, z1, [fld(-L * r0, z0), fld(L * r0, z0), fld(L * r1, z1), fld(-L * r1, z1)])
    if not GAME: V.extend([(e[0] * wx / 2 * .76, e[1] * wy / 2 * .76, 0) for e in ((-1, 1), (1, 1), (1, -1), (-1, -1))]); i = len(V) - 4; F.append((i, i + 1, i + 2, i + 3)); W.extend([fld(q[0], .02) for q in V[-4:]])
    if not GAME: V.extend([(-wx / 2, -wy / 2, top), (wx / 2, -wy / 2, top), (wx / 2, wy / 2, top), (-wx / 2, wy / 2, top)]); i = len(V) - 4; F.append((i, i + 1, i + 2, i + 3)); W.extend([fld(-wx / 2, h), fld(wx / 2, h), fld(wx / 2, h - .03), fld(-wx / 2, h - .03)])      # what one sees of its top
    if slot and not GAME:      # the ears
        X_ = [(-wx / 2, wx / 2)] if slot == 'x' else [(-wx / 2, -sy / 2), (sy / 2, wx / 2)]; Y_ = [(-wy / 2, wy / 2)] if slot == 'y' else [(-wy / 2, -sx / 2), (sx / 2, wy / 2)]
        for x0, x1 in X_:
            for y0, y1 in Y_:
                i = len(V); V.extend([(x, y, z) for z in (top, h) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
                for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)): F.append([i + e for e in q]); W.extend([fld((V[i + e][0] + V[i + e][1]), V[i + e][2]) for e in q])
    if not GAME:      # the painted line: a thin skin of quads along the borders of the four faces
        e_ = .0006; lw = .0085
        def strip(a, b, c_, d):
            i = len(V); V.extend([a, b, c_, d]); F.append((i, i + 1, i + 2, i + 3)); L = (Vector(b) - Vector(a)).length * 1000; W.extend([puv(u0, ly + .8), puv(u0 + L, ly + .8), puv(u0 + L, ly + 8.6), puv(u0, ly + 8.6)])
        for k in range(4):
            n_ = Vector([(0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)][k]); t_ = Vector([(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0)][k]); H_ = (wy if k % 2 == 0 else wx) / 2; L = (wx if k % 2 == 0 else wy) / 2; at = lambda u, z, r=1.: tuple(n_ * (H_ * r + e_) + t_ * u + Vector((0, 0, z)))
            strip(at(-L, .4 * h), at(L, .4 * h), at(L - lw, .4 * h + lw), at(-L + lw, .4 * h + lw))
            open_ = (slot == 'xy') or (slot == 'y' and k % 2 == 0) or (slot == 'x' and k % 2 == 1); s_ = (sy if k % 2 == 0 else sx) / 2
            for g in (-1, 1):
                q = [at(g * L, .4 * h), at(g * L, h), at(g * (L - lw), h - lw), at(g * (L - lw), .4 * h + lw)]; strip(*(q if g > 0 else [q[1], q[0], q[3], q[2]]))
                if open_: q = [at(g * L, h), at(g * s_, h), at(g * s_, h - lw), at(g * (L - lw), h - lw)]; strip(*(q if g > 0 else [q[1], q[0], q[3], q[2]]))
            if not open_: strip(at(L, h), at(-L, h), at(-L + lw, h - lw), at(L - lw, h - lw))
    return solid(name, V, F, W, M_('PAINT'), .5)

# ================================================================================================ bracket sets
ZB = [1.2 * KB + 2 * KB * i for i in range(4)]; DGH = 9.2 * KB; TH = KB * 1.0
def _at(o, x=0., y=0., z=0., rz=0.): o.location = (x, y, z); o.rotation_euler.z = rz; return o
def bracket(name, a='g', col_=False):
    """one set: big block; first layer: an arm outward and one along the wall; second: the beak and three arms; third: the locust head and arms at five lines; fourth: the cloud head. Outward is -y. a: colour of the arms, the blocks take the other. col_: over a column, with broad members and the head of the great beam"""
    b = 'b' if a == 'g' else 'g'; P = []; q = KB; w = 1.5 if col_ else 1.; O = -math.pi / 2; add = lambda o: P.append(o)
    add(_at(dou(3.4 if col_ else 3., 3., 2., 'xy', b, 1., w)))
    sheng = lambda x, y, z, n=1.3, sl='x', d=1.48: add(_at(dou(n, d, 1., sl, b), x * q, y * q, z + 1.4 * q))
    z = ZB[0]; add(_at(member(qiao(3.), TH * w, a, 'qiao'), 0, 0, z, O)); add(_at(member(arm_full(6.2), TH, a, 'gong'), 0, 0, z)); [sheng(x, 0, z) for x in (-2.45, 2.45) if not VR]; [add(_at(dou(1.8 if not col_ else 2.3, 1.48, 1., 'xy', b, 1., w), 0, y * q, z + 1.4 * q)) for y in (-3., 3.)]
    z = ZB[1]; B = head_inner(6.6, 1.4, 1.5) + beak(6.); add(_at(member(B, TH * w, a, 'ang'), 0, 0, z, O)); add(_at(member(arm_full(9.2), TH, a, 'gong'), 0, 0, z)); [sheng(x, 0, z) for x in (-3.95, 3.95) if not VR]
    vis = lambda y: (-1,) if y < 0 else (1,)      # arms before the wall line are seen from outside, those behind it from inside
    for y in (-3., 3.): add(_at(member(arm_single(6.2), TH, a, 'gong', see=vis(y)), 0, y * q, z)); [sheng(x, y, z) for x in (-2.45, 2.45)]
    [add(_at(dou(1.8 if not col_ else 2.3, 1.48, 1., 'xy', b, 1., w), 0, y * q, z + 1.4 * q)) for y in (-6., 5.9)]
    z = ZB[2]; add(_at(member([(-6.9, .7), (-6.4, 0.)] + locust(6.) + [(-6.4, 2.), (-6.9, 1.4)], TH * w, a, 'locust'), 0, 0, z, O))
    for y in (-3., 3.): add(_at(member(arm_single(9.2), TH, a, 'gong', see=vis(y)), 0, y * q, z)); [sheng(x, y, z) for x in (-3.95, 3.95)]
    for y in (-6., 5.9): add(_at(member(arm_single(7.2), TH, a, 'gong', see=vis(y)), 0, y * q, z)); [sheng(x, y, z) for x in (-2.95, 2.95)]
    z = ZB[3]
    if col_:      # the great beam's head comes through: a pointed, faceted head
        add(_at(member([(-9.5, 0.), (6.6, 0.), (7.6, .35), (9.6, .95), (10.4, 1.6), (9.6, 2.3), (7.6, 2.9), (7.5, 2.02), (-9.5, 2.02)], TH * 3.2, a, 'beamhead'), 0, 0, z, O))
    else: add(_at(member([(-6., 0.), (5.4, 0.), (5.4, 1.98), (-6., 1.98)] + cloudhead(6.)[1:], TH, a, 'mayetou'), 0, 0, z, O))
    bpy.context.view_layer.update(); join(P, name)
def corner_set(name, a='g'):
    """the set over a corner column, outward to +x and -y. Every arm that runs along one wall turns into an outward member of the other; a third row of members runs out under the corner beam on the diagonal, 1.414 times as far"""
    b = 'b' if a == 'g' else 'g'; P = []; q = KB; add = lambda o: P.append(o); D = -math.pi / 4; r2 = math.sqrt(2); add(_at(dou(3.4, 3.4, 2., 'xy', b, 1., 1.)))
    sheng = lambda x, y, z, sl='x', rz=0., n=1.3: add(_at(dou(n, 1.48, 1., sl, b), x * q, y * q, z + 1.4 * q, rz)); big = lambda x, y, z, rz=0., n=1.7: add(_at(dou(n, n, 1., 'xy', b), x * q, y * q, z + 1.4 * q, rz))
    along = lambda outl, off, z, nm: (add(_at(member(outl, TH, a, nm), 0, -off * q, z)), add(_at(member([(x, zz) for x, zz in outl], TH, a, nm), off * q, 0, z, -math.pi / 2)))      # along wall 1 (outward -y, running in from -x) and wall 2 (outward +x, running in from +y)
    L = lambda half: _mir(_head(half) + [(half - 1.35, 1.4), (half - 1.35, 2.)])      # the end that lies along the wall
    Ls = lambda half: _mir(_head(half) + [(half - 1.35, 1.4), (half - 1.5, 1.14), (1.2, 1.14), (.9, 1.4), (.7, 2.)])
    diag = lambda outl, z, nm, t=1.5: add(_at(member(outl, TH * t, a, nm), 0, 0, z, D))
    z = ZB[0]; along(L(3.1) + _head(3.6, 1.6) + [(2., 1.4), (2., 2.)], 0, z, 'gong'); diag(qiao(3. * r2), z, 'xieqiao')
    sheng(-2.45, 0, z); sheng(0, 2.45, z, 'y'); [big(x, y, z) for x, y in ((3., 0), (0, -3.))]; big(3., -3., z, D)
    z = ZB[1]; along(L(4.6) + beak(6.), 0, z, 'ang'); along(Ls(3.1) + beak(6.), 3., z, 'ang'); diag(head_inner(4.4) + beak(6. * r2, 1.05), z, 'xieang')
    sheng(-3.95, 0, z); sheng(0, 3.95, z, 'y'); sheng(-2.45, -3., z); sheng(3., 2.45, z, 'y'); [big(x, y, z) for x, y in ((6., 0), (6., -3.), (0, -6.), (3., -6.))]; big(6., -6., z, D)
    z = ZB[2]; along(_mir([(4.6, 0.), (4.6, 2.)]) + locust(6.), 0, z, 'locust'); along(Ls(4.6) + locust(6.), 3., z, 'locust'); along(Ls(3.6)[1:] + _head(9.6) + [(8.25, 1.4), (8.1, 1.14), (6.9, 1.14), (6.6, 1.4)], 6., z, 'gong'); diag(head_inner(4.4) + beak(7.35 * r2, .85), z, 'youang')
    sheng(-3.95, -3., z); sheng(3., 3.95, z, 'y'); sheng(-2.95, -6., z); sheng(6., 2.95, z, 'y'); sheng(8.95, -6., z); sheng(6., -8.95, z, 'y'); big(6., -6., z, D)
    bpy.context.view_layer.update(); join(P, name)
def gejia():
    """a small set between two beams: a pier cut as a lotus leaf, a block, an arm, three blocks (3.6 KB + the pier)"""
    leaf = [(-4.4, 0.), (4.4, 0.), (4.5, .5), (4.0, 1.0), (3.2, 1.05), (2.7, 1.5), (1.9, 1.7), (1.5, 2.0), (-1.5, 2.0), (-1.9, 1.7), (-2.7, 1.5), (-3.2, 1.05), (-4.0, 1.0), (-4.5, .5)]; q = KB; h0 = ZB[3] / q - 5.36; P = [_at(member([(-3.4, 0.), (3.4, 0.), (3.4, h0), (-3.4, h0)], 2.4 * TH, 'b', 'plinth')), _at(member(leaf, 2 * TH, 'g', 'leafpier'), 0, 0, h0 * q), _at(dou(2.6, 2.6, 1.6, 'x', 'b'), 0, 0, (h0 + 2) * q), _at(member(arm_single(6.2), TH, 'g', 'gong'), 0, 0, (h0 + 2.96) * q)] + [_at(dou(1.3, 1.48, 1., '', 'b'), x * q, 0, (h0 + 4.36) * q) for x in (-2.45, 2.45)]; bpy.context.view_layer.update(); join(P, 'gejia')

# ================================================================================================ rafters: the head at p, the tail at q (points of the underside line), n = up
def eye_uv(k): return EYES[k % 6]
def rafter(p, q, r=.045, name='rafter', plain=False):
    """round: red above, green below, an eye painted on its end"""
    p, q = Vector(p), Vector(q); d = (q - p); L = d.length; d /= L; sd = Vector((0, 0, 1)).cross(d).normalized(); up = d.cross(sd).normalized(); n = 4 if VR else 5 if GAME else 12
    if VR:      # a slim ribbon with a keel; only the eave rafters have an end one can see
        V = [tuple(p + sd * r + up * r), tuple(p + up * .1 * r), tuple(p - sd * r + up * r), tuple(q + sd * r + up * r), tuple(q + up * .1 * r), tuple(q - sd * r + up * r)]; y, h = PAINT['rafter']; u0 = RND.random() * PAINT_W; L_ = L * 1000; F = [(0, 3, 4, 1), (1, 4, 5, 2)]; W = [puv(u0, y + h * .45), puv(u0 + L_, y + h * .45), puv(u0 + L_, y + h * .98), puv(u0, y + h * .98), puv(u0, y + h * .98), puv(u0 + L_, y + h * .98), puv(u0 + L_, y + h * .45), puv(u0, y + h * .45)]
        if not plain:
            ex, ey = EYES[(rafter.k % 2) * 3 + RND.choice((0, 1))]; rafter.k += 1; i = len(V); s_ = r * .96
            for j in range(6): a = math.tau * j / 6 + .5; V.append(tuple(p + up * r + (sd * math.cos(a) + up * math.sin(a)) * s_)); W.append(None)
            W = W[:8]; F.append(tuple(i + j for j in range(5, -1, -1))); W += [puv(ex - 47 * math.cos(math.tau * j / 6 + .5), ey - 47 * math.sin(math.tau * j / 6 + .5)) for j in range(5, -1, -1)]
        return solid(name, V, F, W, M_('PAINT'), .9)
    c0, c1 = p + up * r, q + up * r; V, F, W = [], [], []; y, h = PAINT['rafter']; u0 = RND.random() * PAINT_W; ch = 0. if GAME else .003; R_ = [(c0, r - ch, 0.)] + ([(c0 + d * ch, r, ch)] if ch else []) + [(c1, r, L)]
    for c, rr, _ in R_: V += [tuple(c + (sd * math.cos(a) + up * math.sin(a)) * rr) for a in [math.tau * i / n + math.pi / n for i in range(n)]]
    vv = lambda i: y + h * (.5 - .5 * math.sin(math.tau * i / n + math.pi / n))      # red above, green below
    for j in range(len(R_) - 1):
        for i in range(n): k = (i + 1) % n; F.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i)); a, b = puv(0, vv(i))[1], puv(0, vv(i + 1))[1]; s0, s1 = (u0 + R_[j][2] * 1000) / PAINT_W, (u0 + R_[j + 1][2] * 1000) / PAINT_W; W += [(s0, a), (s0, b), (s1, b), (s1, a)]
    ex, ey = EYES[(rafter.k % 2) * 3 + RND.choice((0, 0, 1, 1, 2))]; rafter.k += 1; ex, ey = (400 + RND.uniform(0, 100), PAINT['field_g'][0] + 80) if plain else (ex, ey); F.append(tuple(range(n - 1, -1, -1))); W += [puv(ex - 47 * math.cos(math.tau * i / n + math.pi / n), ey - 47 * math.sin(math.tau * i / n + math.pi / n)) for i in range(n - 1, -1, -1)]; return solid(name, V, F, W, M_('PAINT'), .7)
rafter.k = 0
def flying(P, ac, w=.075, H=(.078, .078, .016), name='flying'):
    """square, lying on the back of the round one: P = three points of its underside (head, bend, tail), ac = the way across (along the eave). A gilt sign on its end"""
    if VR: P = [P[0], Vector(P[1]) + (Vector(P[1]) - Vector(P[0])).normalized() * .15, P[2]]      # one straight piece that dives into the boards
    ac = Vector(ac).normalized() * w / 2; ac = -ac if (Vector(P[1]) - Vector(P[0])).cross(ac).z > 0 else ac; V, F, W = [], [], []; y, h = PAINT['rafter']; u0 = RND.random() * PAINT_W; s = [0., (Vector(P[1]) - Vector(P[0])).length, (Vector(P[1]) - Vector(P[0])).length + (Vector(P[2]) - Vector(P[1])).length]; fy = PAINT['field_g'][0] + 60
    for p, hh in zip(P, H): p = Vector(p); V += [tuple(p - ac), tuple(p + ac), tuple(p + ac + Vector((0, 0, hh))), tuple(p - ac + Vector((0, 0, hh)))]
    for j in range(1 if VR else 2):
        a, b = j * 4, j * 4 + 4; s0, s1 = (u0 + s[j] * 1000), (u0 + s[j + 1] * 1000)
        for i, (v0, v1) in enumerate(((fy, fy + 75), (y + h * .92, y + h * .12), (y + 8, y + 40), (y + h * .12, y + h * .92))):
            if VR and i == 2: continue
            k = (i + 1) % 4; F.append((a + i, b + i, b + k, a + k)); W += [puv(s0, v0), puv(s1, v0), puv(s1, v1), puv(s0, v1)]
    x, yy = SIGNS[RND.choice((0, 0, 1, 1, 3, 4, 4, 5, 7, 2, 6))]; e = 1.5; F.append((0, 1, 2, 3)); W += [puv(x + e, yy + 84 - e), puv(x + 84 - e, yy + 84 - e), puv(x + 84 - e, yy + e), puv(x + e, yy + e)]; return solid(name, V, F, W, M_('PAINT'), .5)

# ================================================================================================ glazed tiles. Local axes: x across, y up the roof, z out of it; y = 0 is the front edge
def cover(i, name=None, broken=0, clean=0.):
    """a half round cover tile, a little wider in front, laid on two beds of lime"""
    x0, y0 = COVER[i]; w, h = COVER_S; x0 += w * clean; w *= 1 - 2 * clean; n = 12; V, F, W = [], [], []; R_ = ((-.001, RCOV - .0025), (.0035, RCOV), (TL * .5, RCOV * .985), (TL + .012, RCOV * .955)); J = random.Random(100 + i); cut = [J.uniform(0, .05) * (J.random() < .6) if broken else 0. for _ in range(n + 1)]
    for j, (y, r) in enumerate(R_):
        for k in range(n + 1): a = math.pi * k / n; q = 1.05 if k in (0, n) else 1.; V.append((-r * math.cos(a) * q, y + (cut[k] if j < 2 else 0.), .010 + r * math.sin(a) * 1.02 - (.028 if k in (0, n) else 0.)))
    for j in range(len(R_) - 1):
        for k in range(n): F.append((j * (n + 1) + k, j * (n + 1) + k + 1, (j + 1) * (n + 1) + k + 1, (j + 1) * (n + 1) + k)); Y0, Y1 = h - R_[j][0] / TL * h, h - R_[j + 1][0] / TL * h; W += [guv(x0 + w * k / n, min(Y0, h - 1) + y0), guv(x0 + w * (k + 1) / n, min(Y0, h - 1) + y0), guv(x0 + w * (k + 1) / n, max(Y1, 2) + y0), guv(x0 + w * k / n, max(Y1, 2) + y0)]
    i0 = len(V); V += [(-(RCOV - .014) * math.cos(math.pi * k / n), .002 + cut[k], .010 + (RCOV - .014) * math.sin(math.pi * k / n)) for k in range(n + 1)]      # the thickness one sees in front
    for k in range(n): F.append((k, i0 + k, i0 + k + 1, k + 1)); W += [guv(x0 + w * k / n, y0 + h - 2), guv(x0 + w * k / n, y0 + h - 12), guv(x0 + w * (k + 1) / n, y0 + h - 12), guv(x0 + w * (k + 1) / n, y0 + h - 2)]
    o = solid(name or f'cover{i}', V, F, W, M_('GLAZE'), .9); join([o], name or f'cover{i}')
PE = .094      # how much of a pan tile one sees
def pan(i):
    """a shallow pan tile: its front edge lies on the back of the next lower one"""
    x0, y0 = PAN[i]; w, h = PAN_S; n = 6; V, F, W = [], [], []; hw = .073; zz = lambda x: .034 * (x / .098) ** 2; uu = lambda q: x0 + w * (.19 + .62 * q); R_ = ((.0, .0065), (.0025, .0135), (PE * 1.25, .0005))
    for y, z in R_: V += [((-1 + 2 * k / n) * hw, y, zz((-1 + 2 * k / n) * hw) + z) for k in range(n + 1)]
    V += [((-1 + 2 * k / n) * hw, .002, zz((-1 + 2 * k / n) * hw) - .004) for k in range(n + 1)]; P_ = [h - 5, h - 1.5, 6]
    for j in range(2):
        for k in range(n): a = j * (n + 1) + k; F.append((a, a + 1, a + n + 2, a + n + 1)); u0, u1 = uu(k / n), uu((k + 1) / n); W += [guv(u0, y0 + P_[j]), guv(u1, y0 + P_[j]), guv(u1, y0 + P_[j + 1]), guv(u0, y0 + P_[j + 1])]
    for k in range(n): a = 3 * (n + 1) + k; F.append((a, a + 1, k + 1, k)); u0, u1 = uu(k / n), uu((k + 1) / n); W += [guv(u0, y0 + h - 14), guv(u1, y0 + h - 14), guv(u1, y0 + h - 5), guv(u0, y0 + h - 5)]
    o = solid(f'pan{i}', V, F, W, M_('GLAZE'), .6); join([o], f'pan{i}')
def painted_beam(a, b, h, t, name='greatbeam', ch=.018):
    """a great beam from a to b (points of its underside's middle), its edges broken; both faces painted true to size: an end piece of 1 m at each end, between them the long field"""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; d /= L; n = Vector((d.y, -d.x, 0)); hx_ = min(1., L / 2); m = max(1, round((L - 2 * hx_) / .5)) if L > 2.05 else 0; cuts = [(0., 0., True)] + [(hx_, 1000. * hx_, True)] + [(hx_ + (L - 2 * hx_) * (i + 1) / m, None, False) for i in range(m)] + [(L, 0., True)]
    sec = [(t / 2, ch), (t / 2, h - ch), (t / 2 - ch, h), (-t / 2 + ch, h), (-t / 2, h - ch), (-t / 2, ch), (-t / 2 + ch, 0.), (t / 2 - ch, 0.)]; V, F, W = [], [], []; ex, ey, ew, eh = BEAM['end']; mx, my, mw, mh = BEAM['mid']; ux, uy, uw, uh = BEAM['under']; bu = lambda x, y: (x / BEAM_W, 1 - y / BEAM_H); S_ = [c[0] for c in cuts]
    for s_ in S_: V += [tuple(a + d * s_ + n * o + Vector((0, 0, z))) for o, z in sec]
    zy = lambda z, y0, hh: y0 + hh - 1 - (z / h) * (hh - 2)
    for i in range(len(S_) - 1):
        s0, s1 = S_[i], S_[i + 1]
        if i == 0: u0, u1, yy = 1., 1000. * hx_ - 1, ey
        elif i == len(S_) - 2: u0, u1, yy = 1000. * hx_ - 1, 1., ey
        else: u0 = mx + 500. * ((i - 1) % 2) + (0 if (i - 1) % 2 else 1); u1 = u0 + 499; yy = my
        for j in range(8):
            if GAME and j in (1, 2, 3): continue
            k = (j + 1) % 8; q, e = 8 * i, 8 * i + 8; f = (q + j, e + j, e + k, q + k); z0, z1 = sec[j][1], sec[k][1]
            if j in (0, 1, 7): v0, v1 = zy(z0, yy, eh), zy(z1, yy, eh); w = [bu(u0, v0), bu(u1, v0), bu(u1, v1), bu(u0, v1)]
            elif j in (3, 4, 5): v0, v1 = zy(z0, yy, eh), zy(z1, yy, eh); w = [bu(u0, v0), bu(u1, v0), bu(u1, v1), bu(u0, v1)]
            else: o0, o1 = sec[j][0] * 1000, sec[k][0] * 1000; x0, x1 = (s0 * 1000) % 1000, (s0 * 1000) % 1000 + (s1 - s0) * 1000; r = uh / (t * 1000); w = [bu(x0, uy + uh / 2 + o0 * r), bu(x1, uy + uh / 2 + o0 * r), bu(x1, uy + uh / 2 + o1 * r), bu(x0, uy + uh / 2 + o1 * r)]
            F.append(f); W += w
    for q, fl in ((0, True), (8 * (len(S_) - 1), False)): f = [q + j for j in range(8)]; w = [bu(1010 + (o + t / 2) * 900, 100 + z * 400) for o, z in sec]; F.append(f if fl else f[::-1]); W += w if fl else w[::-1]
    return solid(name, V, F, W, M_('BEAM'), .6)
def cap(i, nail=True):
    """the round end of an eave row with its relief, and the glazed cap over the nail that holds the row"""
    cx, cy = CAPS[i]; n = 8 if VR else 12 if GAME else 40; R_ = CAP_R / 1000 - .003; prof = [(R_, .017), (R_ + .001, .004), (R_ - .002, 0.), (.0595, -.0005), (.0560, .0045), (.0, .0038)] if not GAME else [(R_, .012), (R_, 0.), (.0, .0)]; V, F, W = [], [], []; zc = .010
    for r, y in prof[:-1]: V += [(r * math.cos(math.tau * k / n), y - .012, zc + r * math.sin(math.tau * k / n)) for k in range(n)]
    V.append((0, prof[-1][1] - .012, zc)); m = len(prof) - 1; pu = lambda r, k: guv(cx + r * 1000 * math.cos(math.tau * k / n), cy - r * 1000 * math.sin(math.tau * k / n))
    for j in range(m - 1):
        for k in range(n): l_ = (k + 1) % n; F.append((j * n + k, j * n + l_, (j + 1) * n + l_, (j + 1) * n + k)); W += [pu(prof[j][0], k), pu(prof[j][0], k + 1), pu(prof[j + 1][0], k + 1), pu(prof[j + 1][0], k)]
    for k in range(n): F.append(((m - 1) * n + k, (m - 1) * n + (k + 1) % n, m * n)); W += [pu(prof[m - 1][0], k), pu(prof[m - 1][0], k + 1), guv(cx, cy)]
    e = [solid('cap', V, F, W, M_('GLAZE'), .7)]
    if nail and not GAME: e.append(glz(lathe([(.020, 0), (.0215, .006), (.0205, .026), (.016, .040), (.009, .049), (.001, .052)] if not GAME else [(.021, 0), (.018, .036), (.004, .052)], M_('GLAZE'), (0, .085, .010 + RCOV * 1.0 - .002), 14, 'nailcap')))
    bpy.context.view_layer.update(); join(e, f'cap{i}' if nail else f'endcap{i}')
def glz(o):
    """gives a small turned or bent piece a calm place on the glaze page, true to size"""
    d = o.data; w = d.uv_layers['uv'].data; x, y, a, b = PLAIN; dx, dy = RND.uniform(10, a - 200), RND.uniform(4, 12)
    for l_ in d.loops: c = d.vertices[l_.vertex_index].co; w[l_.index].uv = guv(x + dx + (c.x + c.y) * 700 % 180, y + dy + abs(c.z) * 700 % 50)
    return o
def drip(i):
    """a drip tile: the pan's end with its hanging tongue"""
    x0, y0 = DRIPS[i]; O = np.array(drip_outline()); O = O if not GAME else O[[0, 1, 3, 5, 7, 8, 9, 11, 13, 15, 16, 21]] if len(O) >= 26 else O; n = len(O); t = .012; tilt = .16; V = [(x, -.004 - tilt * z * .6, z + .012) for x, z in O]; V += [(x, y + t, z) for x, y, z in V[:n]]; pu = lambda x, z: guv(x0 + 127 + x * 1000, y0 + 46 - z * 1000); F, W = [], []; q = O[::-1] if False else O; a = np.sum(O[:, 0] * np.roll(O[:, 1], -1) - np.roll(O[:, 0], -1) * O[:, 1]); idx = list(range(n)) if a > 0 else list(range(n - 1, -1, -1))
    F.append(idx); W += [pu(*O[k]) for k in idx]
    if GAME: o = solid('drip', V[:n], F, W, M_('GLAZE'), .5); join([o], f'drip{i}'); return
    F.append([n + k for k in idx[::-1]]); W += [guv(PLAIN[0] + 100 + O[k][0] * 500, PLAIN[1] + 40 - O[k][1] * 300) for k in idx[::-1]]
    for k in range(n): j = (k + 1) % n; f = (k, n + k, n + j, j); f = f if a > 0 else f[::-1]; F.append(f); W += [guv(PLAIN[0] + 20 + 12 * k + (4 if e in (n + j, j) else 0) * 3, PLAIN[1] + 20 + (0 if e < n else 11)) for e in f]
    o = solid('drip', V, F, W, M_('GLAZE'), .5); join([o], f'drip{i}')
MAKE.update({f'cover{i}': (lambda i=i: cover(i)) for i in range(5)}); MAKE.update({f'pan{i}': (lambda i=i: pan(i)) for i in range(10)}); MAKE.update({f'cap{i}': (lambda i=i: cap(i)) for i in range(6)}); MAKE.update({f'endcap{i}': (lambda i=i: cap(i, False)) for i in range(6)}); MAKE.update({f'drip{i}': (lambda i=i: drip(i)) for i in range(3)})
MAKE.update(cover_clean=lambda: cover(1, 'cover_clean', 0, .16), cover_broken=lambda: cover(2, 'cover_broken', 1), cover_broken2=lambda: cover(4, 'cover_broken2', 1), gejia=gejia, set_g=lambda: bracket('set_g', 'g'), set_b=lambda: bracket('set_b', 'b'), setcol=lambda: bracket('setcol', 'g', True), setcorner=lambda: corner_set('setcorner', 'g'))
def tongues(pts, a, b, name, region, seg=.30, t=.012):
    """the thin tongue tiles that stand on both sides under a ridge and close it against the tile rows; between them it is hollow (lime and rubble). a, b = (half width, height) of their foot and top"""
    P = np.array([tuple(p) for p in pts], float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, round(s[-1] / seg)); at = lambda u: Vector([float(np.interp(u, s, P[:, i])) for i in range(3)]); ry, rh = region
    for i in range(n):
        q = [s[-1] * i / n + .0015, s[-1] * (i + 1) / n - .0015]; u0 = 300 * RND.randrange(4) + 3; ul = min((q[1] - q[0]) * 1000, 294); yy = lambda z: ry + rh - 2 - (z - a[1]) * min(1000., (rh - 4) / (b[1] - a[1]))
        for g in (1, -1):
            V, F, W = [], [], []
            for u in q: c = at(u); d = at(min(u + .05, s[-1])) - at(max(u - .05, 0.)); sd = Vector((d.y, -d.x, 0)).normalized() * g; V += [tuple(c + sd * a[0] + Vector((0, 0, a[1]))), tuple(c + sd * b[0] + Vector((0, 0, b[1]))), tuple(c + sd * (b[0] - t) + Vector((0, 0, b[1]))), tuple(c + sd * (a[0] - t) + Vector((0, 0, a[1])))]
            fs = [(0, 4, 5, 1)] + ([] if GAME else [(1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (3, 0, 1, 2), (4, 7, 6, 5)]); V, fs = (V, fs) if not GAME else ([V[k] for k in (0, 1, 4, 5)], [(0, 2, 3, 1)])
            for f in fs: F.append(f if g > 0 else f[::-1]); w = [guv(u0 + ul * (v >= (2 if GAME else 4)), yy(b[1] if v % (2 if GAME else 4) in ((1,) if GAME else (1, 2)) else a[1])) for v in f]; W += w if g > 0 else w[::-1]
            solid(name, V, F, W, M_('GLAZE'), .5)
def lime(pts, w, z0, z1, seg=.30, name='limeband', bulge=.0075):
    """the rough band of lime mortar squeezed out between two courses of a ridge (its picture: the mortar at the foot of the cover tiles)"""
    P = np.array([tuple(p) for p in pts], float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, round(s[-1] / seg)); at = lambda u: Vector([float(np.interp(u, s, P[:, i])) for i in range(3)]); k = 6 if not GAME else 1; V, F, W = [], [], []
    for i in range(n):
        u0, u1 = s[-1] * i / n, s[-1] * (i + 1) / n
        for g in (1, -1):
            b = len(V); x0, y0 = COVER[RND.choice((0, 1, 2, 4))]
            for e in range(k + 1):
                u = u0 + (u1 - u0) * e / k; c = at(u); d = at(min(u + .05, s[-1])) - at(max(u - .05, 0.)); sd = Vector((d.y, -d.x, 0)).normalized() * g; r = RND.gauss(0, .0016) if not GAME else 0.; V += [tuple(c + sd * (w - .004) + Vector((0, 0, z0 + r))), tuple(c + sd * (w + bulge + r) + Vector((0, 0, (z0 + z1) / 2 + r * .6))), tuple(c + sd * (w - .006) + Vector((0, 0, z1 + r * .5)))]
            for e in range(k):
                for j in range(2): q = b + e * 3 + j; f = (q, q + 3, q + 4, q + 1); t0, t1 = y0 + 6 + 286 * e / k, y0 + 6 + 286 * (e + 1) / k; a0, a1 = x0 + 2 + 6 * j, x0 + 8 + 6 * j; uv = [guv(a0, t0), guv(a0, t1), guv(a1, t1), guv(a1, t0)]; F.append(f if g > 0 else f[::-1]); W += uv if g > 0 else uv[::-1]
    return solid(name, V, F, W, M_('GLAZE'), .9)
def course(pts, prof, name, region, seg=.6, gap=.0, side=None, jit=.0015, k0=0):
    """one course of a ridge along pts (3D points on its foot line), laid of single pieces seg long with a joint between. prof = (half width, height) from below; region = (page y, height) of the strip its face is mapped to"""
    P = np.array([tuple(p) for p in pts], float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, round(s[-1] / seg)); at = lambda u: Vector([float(np.interp(u, s, P[:, i])) for i in range(3)]); prof = [(float(a), float(b) - .0009 * k0) for a, b in prof]; al = np.r_[0, np.cumsum([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(prof, prof[1:])])]; ry, rh = region; m = len(prof); r = []
    for i in range(n):
        a, b = s[-1] * i / n + gap / 2, s[-1] * (i + 1) / n - gap / 2; k = max(1, round((b - a) / (.32 if not GAME else .7))); V, F, W = [], [], []; j_ = Vector((RND.gauss(0, jit), RND.gauss(0, jit), RND.gauss(0, jit * .25))); u0 = 600 * ((i + k0) % 2) + 4 if seg > .4 else 300 * RND.randrange(4) + 3; ul = min((b - a) * 1000, 592 if seg > .4 else 294)
        for e in range(k + 1):
            u = a + (b - a) * e / k; c = at(u); t = (at(min(u + .05, s[-1])) - at(max(u - .05, 0.))); sd = Vector((t.y, -t.x, 0)).normalized()
            for sg in (-1, 1): V += [tuple(c + j_ + sd * sg * w_ + Vector((0, 0, z_))) for w_, z_ in prof]
        for e in range(k):
            for g in range(2):
                for q in range(m - 1): v0 = (e * 2 + g) * m + q; v1 = v0 + 2 * m; f = (v0, v1, v1 + 1, v0 + 1); f = f if g == 1 else f[::-1]; uu = {0: u0 + ul * e / k, 1: u0 + ul * (e + 1) / k}; yy = lambda q_: ry + rh - al[q_] * min(1000., rh / al[-1]); w = [guv(uu[0], yy(q)), guv(uu[1], yy(q)), guv(uu[1], yy(q + 1)), guv(uu[0], yy(q + 1))]; F.append(f); W += w if g == 1 else w[::-1]
            v0, v1 = e * 2 * m, (e + 1) * 2 * m; F.append((v0 + m - 1, v0 + 2 * m - 1, v1 + 2 * m - 1, v1 + m - 1)); W += [guv(u0, ry + 2), guv(u0 + 10, ry + 2), guv(u0 + 10, ry + 12), guv(u0, ry + 12)]
        for e, fl in ((0, False), (k, True)):      # the two ends
            v0 = e * 2 * m; f = [v0 + q for q in range(m)] + [v0 + m + q for q in range(m - 1, -1, -1)]; f = f if fl else f[::-1]; F.append(f); W += [guv(PLAIN[0] + 60 + 300 * (V[v][2] - V[v0][2]), PLAIN[1] + 30 + 300 * ((v - v0) % m) / m * .2) for v in f]
        r.append(solid(name, V, F, W, M_('GLAZE'), .5))
    return r
