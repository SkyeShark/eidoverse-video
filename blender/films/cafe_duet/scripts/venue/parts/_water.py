"""_water.py: what the lake, the stones and the boat must agree on: where the island ends, the small waves that run against its edge and are thrown back, how high they reach, what a metre of this water does to a colour.
Everything is a pure function of the value node 'time' in the material (seconds of the film), so any second can be drawn alone."""
WIND = math.radians(62)      # the breath of wind comes over the open lake from the front left and goes on into the gorge
EDGE = 16.74                 # the lowest step above the water stands with its face on this circle round (0, YT); its top is at z = 0.22
WATER = dict(sigma=(1.05, .60, 1.35), body=(.0045, .0135, .0105))      # light lost in a metre (1/m); the colour of deep water
def _lap(n=12, seed=4):
    """small waves in the island's own round coordinates: rows (m, k, omega, phase, height): m wave crests round the whole edge (whole numbers: no seam), k radial"""
    q = np.random.default_rng(seed); L = 3.0 * (.52 / 3.0) ** ((np.arange(n) + q.uniform(.15, .85, n)) / n); K = math.tau / L; al = np.clip(q.normal(0, .42, n), -.95, .95); m = np.round(K * np.sin(al) * EDGE); kr = np.sqrt(np.maximum(K ** 2 - (m / EDGE) ** 2, .05)); return np.stack([m, kr, np.sqrt(9.81 * K), q.uniform(0, math.tau, n), .0047 * (L / 2.4) ** .72 * q.uniform(.7, 1.3, n)], 1)
LAP = _lap()
SETS = ((9.1, 5.3, -.61, .4, .55), (-6.7, 11.9, .43, 2.1, .40), (17.3, -8.1, -.97, 4.4, .25))      # how the sets of waves wander round the island
def clock_node(s):
    n = s.n.get('time')
    if n is None: n = s.n.new('ShaderNodeValue'); n.name = 'time'; n.outputs[0].default_value = 0.
    return n.outputs[0]
def vm(s, op, *a, out=0): return s.node('VectorMath', out, dict(enumerate(a)), operation=op)
def vec3(s, x, y=0., z=0.): return s.node('CombineXYZ', ins={0: x, 1: y, 2: z})
def three(s, v): return s.node('CombineXYZ', ins={0: v, 1: v, 2: v})
def round_island(s):
    """distance to the edge circle, angle round the island, and the unit vector pointing out over the water"""
    p = s.pos(); d = vm(s, 'SUBTRACT', vec3(s, s.xyz(p, 0), s.xyz(p, 1), 0.), (0., YT, 0.)); r = s.max(vm(s, 'LENGTH', d, out='Value'), .01); return s.sub(r, EDGE), s.math('ARCTAN2', s.xyz(d, 1), s.xyz(d, 0)), s.math('DIVIDE', s.xyz(d, 0), r), s.math('DIVIDE', s.xyz(d, 1), r), r
def strength(s, th, nx, ny, now):
    """waves come in sets, here stronger, there weaker; most of them on the side the wind blows at"""
    n = None
    for a, b, w, f, k in SETS: q = s.mul(s.math('SINE', s.add(s.add(s.mul(nx, a), s.mul(ny, b)), s.add(s.mul(now, w), f))), k); n = q if n is None else s.add(n, q)
    return s.mul(s.span(n, -.62, .72, .30, 1.45), s.span(s.add(s.mul(nx, -math.cos(WIND)), s.mul(ny, -math.sin(WIND))), -.8, .45, .38, 1.))
def level(x, y, t):
    """how high the lake stands at a place and a second, in metres: what floats near the island must rise and fall with it (the same sum as in the material)"""
    dx, dy = x, y - YT; r = max(math.hypot(dx, dy), .01); d, th, nx, ny = r - EDGE, math.atan2(dy, dx), dx / r, dy / r; sm = lambda v, a, b, p, q: (lambda u: p + (q - p) * u * u * (3 - 2 * u))(min(1., max(0., (v - a) / (b - a)))); d0 = max(d, 0.)
    n = sum(k * math.sin(a * nx + b * ny + w * t + f) for a, b, w, f, k in SETS); st = sm(n, -.62, .72, .30, 1.45) * sm(-nx * math.cos(WIND) - ny * math.sin(WIND), -.8, .45, .38, 1.); h = sum(a * (math.cos(k * d + m * th + w * t + f) + math.exp(-.55 * d0) * math.cos(m * th + w * t + f - k * d)) for m, k, w, f, a in LAP); return float(h * st * math.exp(-.42 * d0) * sm(d, 3.2, 4.6, 1., 0.))
def lap_height(s, th, now, W=LAP):
    """how high the water stands at the very edge"""
    T_, N3, h = three(s, th), three(s, now), None
    for w in np.array_split(W, math.ceil(len(W) / 3)): f = vm(s, 'MULTIPLY_ADD', T_, tuple(w[:, 0]), vm(s, 'MULTIPLY_ADD', N3, tuple(w[:, 2]), tuple(w[:, 3]))); q = vm(s, 'DOT_PRODUCT', vm(s, 'COSINE', f), tuple(2 * w[:, 4]), out='Value'); h = q if h is None else s.add(h, q)
    return h
def sunk(s, colour, rough=None):
    """what the water does to a surface below z = 0: light is lost on the way down and up again, the colour goes over into that of the lake. Returns colour (and roughness)"""
    z = s.max(s.mul(s.xyz(s.pos(), 2), -1.), 0.); w = s.mul(z, 2.3); t = [s.math('EXPONENT', s.mul(w, -k)) for k in WATER['sigma']]; c = s.mix(1., colour, s.node('CombineColor', ins=dict(enumerate(t))), 'MULTIPLY'); k = s.sub(1., s.math('EXPONENT', s.mul(w, -.75))); c = s.mix(k, c, WATER['body']); u = s.span(z, 0., .01); return c if rough is None else (c, s.lerp(u, rough, .75), u)
