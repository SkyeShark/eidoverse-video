"""table.py: the table for two, where they were married: a round rosewood table, two drum stools, a crackle-ware pot, a rose cup and a jade cup that do not match, one candle. The candle stands between the cups, a little behind them, so that its
light comes through their lips and through the steam. Names other scripts use: rose_cup, jade_cup (middle of a cup = where its steam begins: ROSE_AT, JADE_AT, the tea stands at TEA_Z above the table top), table_candle (anim.burn)"""
use('_fire'); use('_tealayout')
WARE = np.load(os.path.join(PG, 'ware.npz')); zt = ZTOP
def ware(piece, part, m, film, game, vr, name=None):
    """a piece of the tea set at the fineness of this level: (rows, columns)"""
    P, N, U = (WARE[f'{piece}_{part}_{k}'] for k in 'P N UV'.split()); a, b = lv(film, game, vr); r = np.unique(np.round(np.linspace(0, len(P) - 1, a)).astype(int)); c = np.round(np.linspace(0, P.shape[1] - 1, b + 1)).astype(int); return grid(name or f'{piece}_{part}', P[r][:, c], m, N[r][:, c], U[r][:, c])
def set_down(o, at, turn=0., tip=(0., 0.), z=0.): o.location = (at[0], at[1], zt + z); o.rotation_euler = (*tip, turn); return keep(o)

# ---- the pot
POT_M = glazed('glaze_crackle', 'pot', (.0, .0, .0), WATTS, FLAME, coat=.30); g_ = POT_TURN
pot = melt([ware('pot', 'body', POT_M, (74, 128), (26, 40), (14, 20)), ware('pot', 'spout', POT_M, (84, 48), (26, 16), (14, 10)), ware('pot', 'handle', POT_M, (96, 32), (34, 12), (18, 8))], 'pot'); set_down(pot, POT_AT, g_); lid = ware('pot', 'lid', POT_M, (66, 96), (22, 36), (12, 18), 'pot_lid'); set_down(lid, POT_AT, g_ + 1.3, (.006, .004), .00012)

# ---- the cups
def cup(who, at, turn, through, z0):
    """saucer, cup and tea"""
    m = glazed(f'glaze_{who}', who, through, WATTS, FLAME, coat=.4); sa = ware(who, 'saucer', m, (44, 108), (16, 36), (8, 18)); set_down(sa, at, turn + .4); c = ware(who, 'cup', m, (84, 144), (26, 48), (14, 24), f'{who}_cup'); set_down(c, at, turn, z=z0); P = WARE[f'{who}_cup_P']; k = int(np.argmax(P[:, ::8, 2].mean(1))); inn = P[k:]      # the inner wall, from the lip down
    lvl = TEA_Z[who]; n = 72 if not GAME else 24 if not VR else 14; t = np.linspace(0, math.tau, n + 1); j = np.round(np.linspace(0, P.shape[1] - 1, n + 1)).astype(int); zz = inn[:, j, 2]; rr = np.hypot(inn[:, j, 0], inn[:, j, 1]); edge = np.array([np.interp(-(lvl + .0011), -zz[:, i], rr[:, i]) for i in range(n + 1)]); prof = lambda i, r: np.interp(-r, -rr[:, i], zz[:, i])
    u = np.r_[1., .993, .985, .974, .960, .935, .90, .82, .70, .55, .38, .20, .0] if not GAME else np.r_[1., .985, .95, .8, .5, 0.] if not VR else np.r_[1., .95, .6, 0.]; R_ = edge[None] * u[:, None]; z_ = lvl + .0013 * np.exp(-(edge[None] - R_) / .00105); deep = np.stack([np.maximum(z_[:, i] - prof(i, R_[:, i]), 0) for i in range(n + 1)], 1); o = grid(f'{who}_tea', np.stack([R_ * np.cos(t), R_ * np.sin(t), z_], -1), TEA_M, attrs=dict(deep=deep)); set_down(o, at, turn, z=z0); return c
TEA_M = tea_mat('tea'); cup('rose', ROSE_AT, .35, (1., .58, .44), CUP_Z); cup('jade', JADE_AT, 0., (.36, .48, .19), CUP_Z)

# ---- the candle on its iron dish
def chamberstick(x, y, z):
    """a low pan beaten out of one sheet, its rim rolled outward, a ring for a finger riveted to it"""
    h1, h2 = Hum(5, lz=.02), Hum(9, (2, 3, 5, 9, 14), .4); n = lv(96, 28, 14); prof = round_edges([(.0005, .0012), (.030, .0010), (.034, .0002), (.042, .0004), (.0505, .0044), (.0555, .0098), (.0580, .0106), (.0590, .0093), (.0578, .0082), (.0588, .0104), (.0575, .0120), (.0550, .0115), (.0498, .0060), (.0420, .0022), (.0300, .0017), (.0005, .0017)], .0012, 4)
    o = around(prof, fx('IRON'), 'dish', n, warp=lambda t, r, z_: (r * (1 + .006 * h2(t) * (r > .02)), z_ + .0007 * h1(t) * np.clip((r - .035) / .02, 0, 1)), attrs=dict(wear=np.array([.75 if r > .0545 else .12 for r, _ in prof])[:, None])); a = math.radians(262); c_ = Vector((math.cos(a), math.sin(a), 0)); parts_ = [o]; s_ = Vector((-c_.y, c_.x, 0))
    P = [c_ * r + Vector((0, 0, q)) for r, q in ((.050, .0066), (.0575, .0120), (.0640, .0152), (.0725, .0158), (.0800, .0118), (.0790, .0066), (.0735, .0056), (.0705, .0078))]; R_ = flow([p for p in P], n=5); st = tube([Vector(p) for p in R_], [.0034] * len(R_), fx('IRON'), 'lug', smooth=False, n=lv(12, 6, 4)); parts_.append(st); ring = [c_ * (.0905 + .0150 * math.cos(b)) + s_ * .0150 * math.sin(b) + Vector((0, 0, .00655 - .00415 * math.cos(b))) for b in np.linspace(0, math.tau, lv(40, 16, 10), endpoint=False)]; parts_.append(tube(ring, .0024, fx('IRON'), 'ring', True, n=lv(12, 6, 4)))
    if not VR:
        for q in (-.0052, .0052): r_ = around([(.0001, .0022), (.0014, .0021), (.0026, .0012), (.0030, 0.)][::-1], fx('IRON'), 'rivet', lv(16, 8, 6), attrs=dict(wear=.8)); r_.location = c_ * .0535 + s_ * q * .5 + Vector((0, 0, .0104)); parts_.append(r_)
    for q in parts_: q.location += Vector((x, y, z))
    return parts_
chamberstick(*CANDLE_AT, zt); candle2((*CANDLE_AT, zt + .0017), .0195, CANDLE_H, 'table_candle', WATTS, seed=22, foot=1.62, drips=13, lean=(.012, -.018))
if not VR: g_l = lamp((CANDLE_AT[0], CANDLE_AT[1], zt + CANDLE_H * .80), (1, .235, .060), .30, .024, 'table_candle_glow_light'); own_light([g_l], []); g_l.data.use_shadow = False; g_l.data.specular_factor = 0.; g_l.data.volume_factor = 0.      # the glowing wax itself lights the pan and the wood close by

# ---- wax that fell when somebody carried the candle to the table: drops flattened on the wood, the way they came
def wax_drops():
    q = np.random.default_rng(12); G = []; n, m = lv(22, 9, 0), lv(6, 3, 0)
    for i, (x, y, r) in enumerate(((.052, .026, .0034), (.071, -.004, .0026), (.078, -.012, .0015), (.096, -.052, .0031), (.121, -.098, .0022), (.128, -.106, .0012), (-.062, .118, .0029), (.150, -.160, .0026))[:lv(8, 5, 0)]):
        t = np.linspace(0, math.tau, n + 1)[None]; h = Hum(300 + i, (1, 2, 3), .6); u = np.linspace(1, 0, m)[:, None]; R_ = r * (1 + .14 * h(t)) * np.maximum(u, .02); P = np.stack([R_ * np.cos(t), R_ * np.sin(t), np.broadcast_to(r * .34 * (1 - u ** 2.6) - .00006, R_.shape)], -1); P[..., :2] += np.array([CANDLE_AT[0] + x, CANDLE_AT[1] + y]); P[..., 2] += zt; d = math.hypot(x, y); G.append(grid('wax_drop', P, fx('WAX'), UV=np.stack([np.broadcast_to(t / math.tau, R_.shape), np.broadcast_to(.42 + .1 * u, R_.shape)], -1), attrs=dict(lit=.10 * math.exp(-d / .06), wet=0.)))
    o = melt(G, 'wax_drops'); o['fh'] = .1; return keep(o)
if not VR and not AS_FILMED: wax_drops()

# ---- table and stools
use('_furniture')
