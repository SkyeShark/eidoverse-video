"""stairs.py: the two stairs from the gallery down to the stage: strings standing on foot blocks, treads housed in them with a round nose, square posts, a round handrail, a middle rail and square bars, all tenoned and pinned."""
use('_hallmats'); use('_timber')
n = 17; run = 4.35; y_t = YA - GE - .028; rise = H1 / n; go = run / n; slope = H1 / run; ca = math.cos(math.atan(slope)); foot = y_t - run; top, low = .06, .30 / ca
at = lambda x, u, d: Vector((x, y_t - u, L1 - slope * u + d))      # a point d above the line of the noses, u away from the upper edge (run = the foot)
def plumb(o, d, y0, y1):
    """the ends of a sloping rail are cut upright, flat against the posts"""
    V = o.data.vertices; n = len(V) // 3
    for v in V:
        if v.index < n or v.index >= 2 * n: q = (y0 if v.index < n else y1) - v.co.y; v.co += d * (q / d.y)
uc = (H1 + top - low - .07) / slope      # where the underside of a string comes down on its foot block
for s in (-1, 1):
    cx = s * SX
    for i in range(1, n):      # treads: housed 18 mm into the strings, a round nose, the middle hollowed by feet; a thin riser under each
        z = L1 - i * rise; y = y_t - i * go; timber((cx - SW + .017, y + go / 2 - .012, z - .021), (cx + SW - .017, y + go / 2 - .012, z - .021), .042, go + .034, FLOOR, ch=.012, name='tread', n=1 if VR else 3, sag=.003)
        timber((cx - SW + .025, y + .010, z - .041 - (rise - .042) / 2), (cx + SW - .025, y + .010, z - .041 - (rise - .042) / 2), rise - .040, .018, RED if i < n - 5 else REDOUT, ch=.002, name='riser', n=1)
    for q in (-1, 1):
        x = cx + q * SW; m = REDOUT if q * s > 0 else RED; timber((x, foot - .12, F + .035), (x, y_t - uc + .08, F + .035), .07, .135, REDOLD, ch=.012, name='foot_block', faces=(0, 1, 1, 1))
        P = [(y_t - top / slope, L1), (y_t, L1), (y_t, L1 + top - low), (y_t - uc, F + .07), (foot + .044, F + .07), (foot + .044, F + .07 + max(.012, top + slope * .044 - .07))]
        o = slab(P, .070, m, 'string'); o.rotation_euler.z = math.pi / 2; o.location.x = x; bm_fix(o); w = o.data.uv_layers['uv'].data      # the grain runs down the string; both edges of the strip are its edges
        for p in o.data.polygons:
            for l_ in p.loop_indices: v = o.data.vertices[o.data.loops[l_].vertex_index].co; a_ = (v.x - v.z * slope) * ca; k = (L1 + top + slope * (v.x - y_t) - v.z) * ca; w[l_].uv = (a_ / 2, 1 - (.701 + .298 * min(1, max(0, k / .30)))) if abs(p.normal.y) > .5 else (a_ / 2, 1 - (.062 + .076 * (.5 + v.y / .07)))
        GAME or bev(o, .008, 3, .6)
        for u, foot_ in ((run - .0, True), (run * .665, False), (run * .33, False)):      # posts: at the foot on its block, two on the string
            y = y_t - u; z1 = L1 - slope * u + .94 + (.13 if foot_ else .06); post(x, y, F + .07 if foot_ else L1 - slope * u + top - .02 - slope * .044, z1, .088, m, math.pi / 2, name='newel'); bud((x, y, z1)); [peg((x + sd * .044, y, L1 - slope * u + d), (sd, 0, 0), .006, RED) for sd in (-1, 1) for d in (.91, .47)]
        for u0, u1 in ((run, run * .665), (run * .665, run * .33), (run * .33, None)):
            a0, a1 = u0 - .044, u1 + .044 if u1 else -.052; b0, b1 = at(x, a0, 0), at(x, a1, 0); up = Vector((0, 0, 1)); d_ = (b1 - b0).normalized(); plumb(tube([b0 - d_ * .02 + up * .91, (b0 + b1) / 2 + up * .908, b1 + d_ * .02 + up * .91], .034, m, 'handrail', smooth=False, n=16), d_, b0.y - d_.y * .02, b1.y + d_.y * .02)
            for h_, t_ in ((.47, .05), (.115, .045)): timber(b0 - d_ * .016 + up * h_, b1 + d_ * .016 + up * h_, .05, t_, m, name='stair_rail', n=1)
            k = max(2, round((a0 - a1) / (.17 if VR else .125)))
            for i in range(1, k): c_ = at(x, a0 + (a1 - a0) * i / k, 0); post(x, c_.y, c_.z + .115 + .012, c_.z + .47 - .012, .022, m, 0, ch=.004, name='bar')
