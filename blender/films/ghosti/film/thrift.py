"""shadows only where a picture shows them. EEVEE spent most of every frame on shadow maps: each lamp at 1 mm precision, lamps that are switched off as well, and flakes and motes whose moving shadows
made it draw the maps again and again. Here: a lamp that gives no light casts none; the key lamp keeps fine shadows, the weak and wide ones coarse; small things that move and nobody sees the shadow of cast none."""
import bpy
TINY = ('snowfall', 'dust_motes', 'hill_star', 'shed_smoke', 'village_smoke', 'steam', 'hill_moon_disc', 'hill_morning', 'air_haze', 'confetti')
def thrift(sc, f0, f1, key=.001, fill=.010, sun=.012, say=True):
    d_ = bpy.data.objects.get('door_sky')
    if d_ and int(sc.get('toys_or_shop', 0)): d_.hide_render = True                                              # it stands outside the closed door and lights nothing in here
    now = sc.frame_current; L = [o for o in sc.objects if o.type == 'LIGHT' and not o.hide_render]; peak = {o.name: 0.0 for o in L}
    for f in sorted({f0, f1, *range(f0, f1 + 1, max(6, (f1 - f0) // 12))}):
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for o in L: peak[o.name] = max(peak[o.name], o.evaluated_get(dg).data.energy)
    sc.frame_set(now); top = max((v for o in L for v in [peak[o.name]] if o.data.type != 'SUN'), default=1.0); note = []
    for o in L:
        d, e = o.data, peak[o.name]
        if not d.use_shadow: continue
        was = d.shadow_maximum_resolution
        if e < 1e-3: d.use_shadow = False; note.append((o.name, 'off'))
        elif d.type == 'SUN': d.use_shadow_jitter = False; d.shadow_maximum_resolution = max(was, sun)
        elif o.get('fine'): pass
        else: d.shadow_maximum_resolution = max(was, key if e > .3 * top or o.name in ('shadow_light', 'work_lamp') else fill)
        if d.use_shadow: note.append((o.name, round(e, 2), round(d.shadow_maximum_resolution, 4)))
    n = 0
    for o in sc.objects:
        if o.name.startswith(TINY) and o.visible_shadow: o.visible_shadow = False; n += 1
    if say: print('NOTE shadows:', note, '|', n, 'small moving things without', flush=True)
