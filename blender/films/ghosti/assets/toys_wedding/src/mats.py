"""mats.py: what the toys are made of. Every material is layers with causes: the wood first, its ground, its paint with the brush in it, then
the hands (edges rubbed through, polish), then the workshop (dust on what faces up, dirt in the recesses). Coordinates in millimetres, so a
stroke is a stroke at any size; the shapes bring `edge` and `cav` on their points."""
import os, sys
import bpy
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); STUDIO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', '..', 'blender'))
if STUDIO not in sys.path: sys.path.insert(0, STUDIO)
from eidoblend.materials import photo as PH  # noqa: E402
TEX = os.path.join(HERE, 'tex')

# the film's palette (scene-linear)
INK, RED, OCHRE, SKY, ROSE, ASH, BLUE = (.0062, .0062, .0076), (.380, .0220, .0050), (.62, .395, .060), (.060, .200, .440), (.610, .175, .175), (.500, .450, .365), (.016, .075, .260)     # mixed for a 3200 K lamp: blues bluer, ochre yellower than they look
CREAM = (.80, .715, .55)

class M(PH.Mat):
    def fac(s, name): return s.attr(name).outputs['Fac']
    def rnd(s): return s.N.new('ShaderNodeObjectInfo').outputs['Random']
    def P(s, own=True):
        """object space in millimetres; own: every object takes its own piece of the pattern"""
        v = s.N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; s.L.new(s.obj(), v.inputs[0]); v.inputs['Scale'].default_value = 1000.; v = v.outputs[0]
        if own: r = s.rnd(); a = s.N.new('ShaderNodeVectorMath'); a.operation = 'ADD'; s.L.new(v, a.inputs[0]); s.L.new(s.comb(s.mul(r, 731.), s.mul(r, 317.), s.mul(r, 177.)), a.inputs[1]); v = a.outputs[0]
        return v
    def n(s, v, size, detail=3., rough=.55, st=(1, 1, 1)): return s.noise(v, 1., detail, stretch=tuple(k / size for k in st), rough=rough)       # features about `size` mm
    def scale3(s, c, f): v = s.N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; s.put(v.inputs[0], c); s.put(v.inputs['Scale'], f); return v.outputs[0]
    def mulc(s, a, b): n = s.N.new('ShaderNodeMix'); n.data_type, n.blend_type = 'RGBA', 'MULTIPLY'; n.inputs[0].default_value = 1.; s.put(n.inputs[6], (*a, 1.) if isinstance(a, tuple) and len(a) == 3 else a); s.put(n.inputs[7], (*b, 1.) if isinstance(b, tuple) and len(b) == 3 else b); return n.outputs[2]
    def up(s): return s.world_nrm()[2]
    def finish(s, col, rough, metal=0., flat=None, **ex):
        m = s.done(col, rough, metal, ex); m['flat'] = tuple(flat or (.6, .6, .6)) + (0.,); return m

def grain(s, P, ax=2, ring=1.9, fib=.16):
    """close-grained wood (pear, lime): (tone about 1, height 0..1, pores 0..1); ax: the axis its fibres run along"""
    st = [1., 1., 1.]; st[ax] = .035; far = [0., 0., 0.]; far[(ax + 1) % 3] = 37.; far[(ax + 2) % 3] = 21.; w = s.n(P, 9., 3., .5, tuple(st))
    sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(P, sx.inputs[0]); a, b = sx.outputs[(ax + 1) % 3], sx.outputs[(ax + 2) % 3]; a, b = s.add(a, far[(ax + 1) % 3]), s.add(b, far[(ax + 2) % 3]); r = s.add(s.m('SQRT', s.add(s.mul(a, a), s.mul(b, b))), s.mul(s.sub(w, .5), 5.)); q = s.m('FRACT', s.mul(r, 1 / ring)); late = s.mul(s.sm(q, .35, .93), s.inv(s.sm(q, .955, 1.)))
    fibre = s.n(P, fib, 3., .6, tuple(st)); long = s.n(P, 1.6, 3., .6, tuple(st)); st2 = list(st); st2[ax] = .10; pore = s.sm(s.n(P, .20, 2., .5, tuple(st2)), .64, .74)
    tone = s.add(s.add(s.mul(s.sub(fibre, .5), .42), s.mul(s.sub(long, .5), .55)), s.sub(1.04, s.mul(late, .16))); return tone, s.sub(s.add(s.mul(fibre, .5), s.mul(late, .28)), s.mul(pore, .9)), pore
def dust(s, P, col, rough, k=.5, c=(.33, .27, .20), film=.16):
    """a workshop's fine dust: a breath on what faces up, more in the recesses, and a few specks"""
    u = s.sm(s.up(), .55, .98); f = s.mul(u, s.sm(s.n(P, 7., 4., .6), .34, .72)); sp = s.mul(u, s.sm(s.n(P, .33, 1., .4), .735, .775)); d = s.mul(s.add(s.mul(f, film), s.mul(sp, .60)), k); d = s.mx(d, s.mul(s.mul(s.fac('cav'), s.sm(s.n(P, 2., 3.), .3, .6)), .55 * k)); return s.mixc(d, col, c), s.mixf(d, rough, .92)

def bare_wood(name='toy.wood', col=(.47, .295, .150), ax=2, k=.5, rough=.55, polish=.12):
    s = M(name); P = s.P(); t, h, po = grain(s, P, ax); e = s.fac('edge'); c = s.scale3(s.rgb(col), t); c = s.mixc(s.mul(po, .55), c, tuple(v * .42 for v in col)); c = s.mixc(s.mul(s.sm(s.n(P, 14., 4.), .42, .72), .45), c, tuple(v * w for v, w in zip(col, (.62, .54, .46)))); c = s.mixc(s.mul(e, .3), c, tuple(min(1, v * 1.35) for v in col)); r = s.sub(s.add(rough, s.mul(s.sub(h, .4), .15)), s.mul(e, .12)); c, r = dust(s, P, c, r, k); s.bump(h, .00006, .8); return s.finish(c, r, 0., col, **{'Coat Weight': polish, 'Coat Roughness': .28})

def ebonised(name='toy.ebony', ax=2, wear=.5, col=INK, rough=.40, wood=(.115, .058, .030), k=1.):
    """wood stained black and waxed: its open grain still there, brown where the arrises have been rubbed through"""
    s = M(name); P = s.P(); t, h, po = grain(s, P, ax); e, cav = s.fac('edge'), s.fac('cav'); big, mid, fine = s.n(P, 16., 3.), s.n(P, 2.6, 4., .62), s.n(P, .45, 3., .6)
    c = s.scale3(s.mixc(s.sm(big, .35, .72), col, (col[0] * 1.75, col[1] * 1.55, col[2] * 1.35)), t); thin = s.sm(s.add(s.mul(e, .72), s.add(s.mul(s.sub(mid, .5), .85), s.mul(s.sub(fine, .5), .45))), .66 - .22 * wear, .88 - .20 * wear); c = s.mixc(s.mul(thin, .80), c, s.scale3(s.rgb(wood), t)); c = s.mixc(s.mul(po, .6), c, (.004, .0035, .0035))
    sc = s.sm(s.n(P, .16, 2., .5, (1., .02, 1.)), .72, .78); sc = s.mul(sc, s.sm(s.n(P, 6., 2.), .45, .66)); c = s.mixc(s.mul(sc, .22), c, (.09, .075, .065)); r = s.add(s.add(rough, s.mul(s.sub(mid, .5), .30)), s.add(s.mul(po, .3), s.mul(thin, .06))); c, r = dust(s, P, c, r, k * .55, film=.030)
    s.bump(s.sub(h, s.mul(sc, .5)), .00010, .9); return s.finish(c, r, 0., (.045, .042, .045), **{'Coat Weight': .16, 'Coat Roughness': .22, 'Specular IOR Level': .33})

def painted(name, col, ax=2, stroke=None, wear=.5, rough=.62, coat=0., under=None, wood=(.40, .245, .125), crackle=0., k=1., thick=.00009, sheen=0., tone=.10, uv=False):
    """brushed paint on wood. ax: the wood's fibres; stroke: the axis the brush ran along; under: an older coat that shows first at the rubs;
    crackle: milk paint's fine dry cracks"""
    s = M(name); P = s.P()
    if uv: x = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(s.uv('UVMap'), x.inputs[0]); P = s.comb(x.outputs[0], x.outputs[1], s.mul(s.rnd(), 90.))
    t, h, po = grain(s, P, ax); e = s.fac('edge'); stroke = ax if stroke is None else stroke; st = [1., 1., 1.]; st[stroke] = .045; br = s.n(P, .38, 4., .62, tuple(st)); br2 = s.n(P, 2.4, 3., .55, tuple(st)); big, mid, fine = s.n(P, 13., 4., .55), s.n(P, 2.1, 5., .64), s.n(P, .34, 3., .6)
    c = s.scale3(s.mixc(s.sm(big, .32, .75), (*col, 1.), tuple(v * w for v, w in zip(col, (.80, .74, .72))) + (1.,)), s.add(1., s.add(s.mul(s.sub(br, .5), 2.2 * tone), s.mul(s.sub(br2, .5), 2.6 * tone))))
    q = s.add(s.mul(e, .70), s.add(s.mul(s.sub(mid, .5), .95), s.mul(s.sub(fine, .5), .55))); q = s.sub(q, s.mul(s.sub(br, .5), .25)); a, b = .72 - .26 * wear, .76 - .26 * wear; lost = s.sm(q, a, b); rim = s.sm(q, a - .14, a)
    bare = s.scale3(s.rgb(wood), t); bare = s.mixc(s.mul(po, .5), bare, tuple(v * .45 for v in wood)); bare = s.mixc(s.mul(s.sm(mid, .4, .7), .35), bare, tuple(v * .55 for v in wood))
    if under is not None: c = s.mixc(s.mul(s.sm(q, a - .11, a - .06), .92), c, (*under, 1.))
    c = s.mixc(s.mul(rim, .22), c, s.mulc(c, (.62, .58, .55))); c = s.mixc(lost, c, bare); r = s.add(s.add(rough, s.mul(s.sub(br, .5), .22)), s.mul(s.sub(big, .5), .20)); r = s.mixf(lost, r, .60); hh = s.add(s.mul(s.inv(lost), 1.), s.add(s.mul(br, .42), s.mul(h, .16)))
    if crackle:
        v = s.voronoi(s.scale3(P, .62), 1.); cr = s.mul(s.inv(s.sm(v, .0, .035)), s.sm(s.n(P, 8., 3.), .46, .66)); cr = s.mul(cr, crackle); c = s.mixc(s.mul(cr, .55), c, tuple(v_ * .38 for v_ in col) + (1.,)); hh = s.sub(hh, s.mul(cr, .6))
    c, r = dust(s, P, c, r, k); s.bump(hh, thick, .9); return s.finish(c, r, 0., col, **{'Coat Weight': coat, 'Coat Roughness': .22, 'Sheen Weight': sheen})

def enamel(name='toy.enamel', col=(.300, .0180, .0035), copper=True):
    """vitreous enamel over copper: glass with an orange-peel skin, thinner and more orange toward the metal, a few pits; bare copper at its rims
    (point attribute `glass` 1 on enamel, 0 on metal)"""
    s = M(name); P = s.P(); g = s.fac('glass'); e = s.fac('edge'); n1, n2 = s.n(P, 3.2, 3., .5), s.n(P, .42, 3., .6); g = s.sm(s.add(g, s.mul(s.sub(n2, .5), .22)), .42, .58); body = s.mixc(s.sm(n1, .3, .75), (*col, 1.), (col[0] * .74, col[1] * .55, col[2] * .55, 1.)); thin = s.mul(s.sm(e, .35, .95), .55); body = s.mixc(thin, body, (.38, .040, .009, 1.)); pit = s.sm(s.n(P, .50, 1., .4), .765, .80); body = s.mixc(s.mul(pit, .8), body, (.035, .010, .008, 1.))
    cu = s.mixc(s.sm(s.n(P, 1.5, 4., .65), .4, .68), (.80, .38, .21, 1.), (.26, .095, .045, 1.)); c = s.mixc(g, cu, body); r = s.mixf(g, .34, s.add(.10, s.mul(pit, .5))); s.bump(s.add(s.mul(n1, 1.), s.sub(s.mul(n2, .10), s.mul(pit, .7))), .00010, .55); d = s.mul(s.sm(s.up(), .6, 1.), s.sm(s.n(P, .30, 1., .4), .752, .785)); c = s.mixc(s.mul(d, .7), c, (.40, .33, .25, 1.)); r = s.mixf(d, r, .9)
    return s.finish(c, r, s.mul(s.inv(g), .95), col, **{'Coat Weight': s.mul(g, 1.), 'Coat Roughness': .035, 'Coat IOR': 1.52})

def metal(name, col, tarnish, rough=.27, k=.5, along=None, brushed=.35, uv=False, dirty=(.045, .028, .016), flat=None):
    """brass, copper, tin: file and emery marks along the piece, tarnish in clouds and in the recesses, bright arrises"""
    s = M(name)
    if uv:
        sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(s.uv('UVMap'), sx.inputs[0]); u, v = sx.outputs[0], sx.outputs[1]; an = s.mul(v, 6.28318); r_ = s.mul(s.rnd(), 53.); P = s.comb(s.add(s.mul(u, 1.), s.mul(r_, 17.)), s.mul(s.m('COSINE', an), .75), s.mul(s.m('SINE', an), .75)); ax = 0
    else: P = s.P(); ax = 0 if along is None else along
    st = [1., 1., 1.]; st[ax] = .02; line = s.n(P, .11, 3., .6, tuple(st)); st[ax] = .16 if uv else 1.; cloud = s.n(P, 3.4, 5., .62, tuple(st)); fine = s.n(P, .5, 4., .65); e, cav = s.fac('edge'), s.fac('cav'); t = s.mul(s.sm(s.add(s.mul(cloud, .7), s.mul(fine, .35)), .44, .68), k); t = s.mul(t, s.inv(s.mul(e, .75))); t = s.mx(t, s.mul(cav, .8)); c = s.mixc(t, (*col, 1.), (*tarnish, 1.)); c = s.mixc(s.mul(cav, .5), c, (*dirty, 1.)); c = s.mixc(s.mul(s.sub(line, .5), .5 * brushed), c, tuple(min(1., v * 1.15) for v in col) + (1.,)); r = s.add(s.add(rough, s.mul(t, .26)), s.mul(s.sub(line, .5), .30 * brushed)); s.bump(s.add(s.mul(line, brushed * .30), s.mul(fine, .30)), .00004, .8); return s.finish(c, r, s.sub(1., s.mul(t, .12)), flat or tuple(v * .8 for v in col))

def ivory(name='toy.ivory'):
    s = M(name); P = s.P(); l = s.n(P, .30, 3., .6, (1., 1., .06)); c = s.mixc(s.sm(l, .35, .7), (.80, .71, .54, 1.), (.66, .54, .36, 1.)); e = s.fac('edge'); c = s.mixc(s.mul(e, .55), c, (.20, .13, .07, 1.)); s.bump(l, .00003, .5); return s.finish(c, .30, 0., (.85, .78, .62), **{'Coat Weight': .25, 'Coat Roughness': .12, 'Subsurface Weight': .12, 'Subsurface Scale': .001})
def black_glass(name='toy.eye'): s = M(name); return s.finish(s.rgb((.0035, .003, .003)), .11, 0., (.01, .01, .01), **{'Coat Weight': .35, 'Coat Roughness': .05, 'Specular IOR Level': .30})

def paper(name, col, trans=.30, crepe=False, fibre=1.):
    """dyed paper: fibres in it, light through it. crepe: the fine crinkle runs along v (UV in millimetres)"""
    s = M(name); P = s.P(); f1, f2 = s.n(P, .22, 3., .65), s.n(P, 2.6, 3., .5); c = s.scale3(s.rgb(col), s.add(1., s.add(s.mul(s.sub(f1, .5), .26 * fibre), s.mul(s.sub(f2, .5), .22)))); h = f1; d = .00003
    if crepe:                                                                                                 # the ridges of crepe: short, close, never quite straight, all one way
        u = s.uv('UVMap'); wob = s.noise(u, 1., 2., stretch=(1 / 5., 1 / 5., 1.)); sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(u, sx.inputs[0]); uu = s.comb(s.add(sx.outputs[0], s.mul(s.sub(wob, .5), 1.6)), sx.outputs[1], 0.); w = s.noise(uu, 1., 3., stretch=(1 / .34, 1 / 2.6, 1.), rough=.5); w2 = s.noise(uu, 1., 3., stretch=(1 / 1.1, 1 / 9., 1.), rough=.5); h = s.add(s.mul(w, .62), s.mul(w2, .75)); d = .00042; c = s.scale3(s.rgb(col), s.add(1., s.add(s.mul(s.sub(w, .5), .30), s.mul(s.sub(f2, .5), .16))))
    e = s.fac('edge'); c = s.mixc(s.mul(e, .25), c, tuple(min(1., v * 1.5 + .05) for v in col) + (1.,)); s.bump(h, d, 1.); m = s.finish(c, .82, 0., col, **{'Sheen Weight': .15, 'Sheen Roughness': .6, 'Specular IOR Level': .3}); tr = s.N.new('ShaderNodeBsdfTranslucent'); s.L.new(s.scale3(c, 1.0), tr.inputs['Color']); s.L.new(s.normal, tr.inputs['Normal']); mx = s.N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; s.L.new(s.bsdf.outputs[0], mx.inputs[1]); s.L.new(tr.outputs[0], mx.inputs[2]); s.L.new(mx.outputs[0], s.out.inputs[0]); z = s.N.new('ShaderNodeValue'); z.outputs[0].default_value = 0.; s.L.new(z.outputs[0], s.out.inputs['Thickness']); m.use_backface_culling = False; return m

def thread(name='toy.thread', col=(.52, .43, .30)):
    s = M(name); sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(s.uv('UVMap'), sx.inputs[0]); tw = s.m('SINE', s.add(s.mul(sx.outputs[0], 9.), s.mul(sx.outputs[1], 12.566))); f = s.n(s.P(), .12, 3., .6); c = s.scale3(s.rgb(col), s.add(.82, s.add(s.mul(tw, .16), s.mul(f, .3)))); s.bump(tw, .00012, .9); return s.finish(c, .9, 0., col, **{'Sheen Weight': .4})
def lacquer_wire(name, col, under=(.80, .38, .21), wear=.5, rough=.34):
    """wire dipped in coloured lacquer, scraped bright here and there (UV along the wire)"""
    s = M(name); sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(s.uv('UVMap'), sx.inputs[0]); an = s.mul(sx.outputs[1], 6.28318); P = s.comb(s.add(sx.outputs[0], s.mul(s.rnd(), 300.)), s.mul(s.m('COSINE', an), 1.1), s.mul(s.m('SINE', an), 1.1)); a, b = s.n(P, 1.9, 5., .64, (.5, 1., 1.)), s.n(P, .4, 3., .6); lost = s.sm(s.add(s.mul(a, .8), s.mul(b, .3)), .74 - .12 * wear, .76 - .12 * wear); c = s.mixc(s.sm(a, .3, .7), (*col, 1.), tuple(v * .7 for v in col) + (1.,)); c = s.mixc(lost, c, (*under, 1.)); s.bump(s.add(s.inv(lost), s.mul(b, .3)), .00005, .8); return s.finish(c, s.mixf(lost, s.add(rough, s.mul(s.sub(b, .5), .2)), .3), s.mul(lost, .95), col, **{'Coat Weight': .25, 'Coat Roughness': .15})

def slate(name='toy.slate', size=264.):
    """a school slate honed flat: tex/slate_*.png (tex_slate.py), laid over the board's top; its sawn edges are cleft and grey"""
    s = M(name); P = s.P(False); sx = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(P, sx.inputs[0]); uv = s.comb(s.lin(sx.outputs[0], -size / 2, size / 2), s.lin(sx.outputs[1], -size / 2, size / 2)); top = s.sm(s.nrm()[2], .7, .95); p = lambda f, c: s.tex(os.path.join(TEX, f), uv, color=c, interp='Cubic'); d, r, h = p('slate_diff.png', True), p('slate_rough.png', False), p('slate_height.png', False); lay = s.n(P, .55, 4., .7, (.05, .05, 1.)); side = s.mixc(s.sm(lay, .35, .7), (.050, .055, .064, 1.), (.105, .112, .122, 1.)); c = s.mixc(top, side, d.outputs[0]); e = s.fac('edge'); c = s.mixc(s.mul(s.mul(e, s.sm(s.n(P, 1.2, 4., .65), .42, .62)), .6), c, (.16, .17, .18, 1.)); s.bump(s.mixf(top, s.mul(lay, 2.2), h.outputs[0]), .00022, .9); return s.finish(c, s.mixf(top, .78, r.outputs[0]), 0., (.06, .066, .078), **{'Specular IOR Level': .28})

def laid_paper(name='toy.sheet', col=(.790, .755, .665)):
    """handmade laid paper: the mould's fine lines, fibres, a little foxing and a thumb's grey"""
    s = M(name); P = s.P(False); x = s.N.new('ShaderNodeSeparateXYZ'); s.L.new(P, x.inputs[0]); lines = s.m('SINE', s.mul(x.outputs[1], 5.2)); chain = s.sm(s.m('SINE', s.mul(x.outputs[0], .262)), .985, 1.); f1, f2, big, fox = s.n(P, .30, 4., .66), s.n(P, 2.2, 4., .6), s.n(P, 46., 4., .5), s.n(P, 7., 4., .6); c = s.scale3(s.rgb(col), s.add(1., s.add(s.add(s.mul(s.sub(f1, .5), .16), s.mul(s.sub(f2, .5), .13)), s.add(s.mul(lines, .012), s.mul(s.sub(big, .5), .20))))); c = s.mixc(s.mul(s.sm(fox, .63, .80), .22), c, (.50, .33, .16)); c = s.mixc(s.mul(s.fac('edge'), .35), c, (.56, .46, .31)); fib = s.sm(s.n(P, .22, 2., .5, (.05, 1., 1.)), .74, .79); c = s.mixc(s.mul(fib, .30), c, (.40, .30, .19)); s.bump(s.add(s.add(s.mul(lines, .16), s.mul(chain, .20)), s.add(s.mul(f1, .5), s.mul(f2, .7))), .00010, .8); return s.finish(c, .88, 0., col, **{'Sheen Weight': .1, 'Specular IOR Level': .25})
