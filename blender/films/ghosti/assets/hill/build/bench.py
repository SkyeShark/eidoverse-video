import bpy, sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
import hk, hill
bpy.ops.wm.open_mainfile(filepath=os.path.join(hk.ROOT, 'hill.blend')); sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y = 960, 540; r.image_settings.file_format = 'PNG'; out = os.path.join(hk.LOOKS, 'bench'); os.makedirs(out, exist_ok=True)
hill.film(sc, 8); cam = bpy.data.objects['cam_behind']; sc.camera = cam; hill.dress(sc, cam, 'night', 1); hill.snowfall(sc, cam, 0.0, 1); sc.frame_set(1); O = bpy.data.objects
def go(nm, save=False): r.filepath = os.path.join(out, nm + '.png'); t = time.time(); bpy.ops.render.render(write_still=save); print('BENCH %-28s %.1fs' % (nm, time.time() - t), flush=True)
def hide(ns, v=True):
    for n in ns:
        if n in O: O[n].hide_render = v
def coll(n, v=True): bpy.data.collections[n].hide_render = v
go('compile'); go('all')
sc.eevee.shadow_pool_size = '1024'; go('pool1024'); 
for l in ('hill_moon', 'hill_sun'): d = O[l].data; print(l, d.shadow_maximum_resolution, d.use_shadow_jitter, d.shadow_filter_radius); d.shadow_maximum_resolution = 0.02
go('moon shadow 2 cm')
coll('hill_woods'); go('no woods'); hide(['hedges']); go('no hedges'); hide(['hill_stars']); go('no stars'); coll('hill_trees'); go('no conifers'); hide(['snow_path', 'snow_near', 'snow_mid', 'snow_far']); go('no near snow'); hide(['snow_path', 'snow_near', 'snow_mid', 'snow_far'], False); coll('hill_wall'); coll('hill_shed'); go('no wall shed')
# subsurface: which part of it goes dark
m = bpy.data.materials['hill_snow']; nt = m.node_tree; b = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; W = b.inputs['Subsurface Weight']; lk = W.links[0].from_socket; o = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]; surf = o.inputs['Surface'].links[0].from_socket
go('sss_as_is', True); nt.links.remove(W.links[0]); W.default_value = 0.0; go('sss_0', True); W.default_value = 1.0; go('sss_1', True); b.subsurface_method = 'BURLEY'; go('sss_burley', True); b.inputs['Subsurface Scale'].default_value = 0.004; go('sss_burley_small', True); b.subsurface_method = 'RANDOM_WALK'; b.inputs['Subsurface Scale'].default_value = 0.03; nt.links.new(b.outputs[0], o.inputs['Surface']); go('sss_bare', True)
nl = [l for l in nt.links if l.to_node == b and l.to_socket.name == 'Normal'][0]; nt.links.remove(nl); go('sss_bare_nobump', True); m.thickness_mode = 'SLAB'; v = nt.nodes.new('ShaderNodeValue'); v.outputs[0].default_value = 0.4; nt.links.new(v.outputs[0], o.inputs['Thickness']); go('sss_thick', True)
