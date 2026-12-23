"""The woods in the distance, as octahedral impostors.      import woods
    woods.swap(scene, cam)        the hill's flat cards (collection hill_woods) are left out of the scene, these trees stand in their place
Nothing else to set: the quads turn to whatever camera looks at them, the lamps' shadow passes see the trees from the lamps' side, and light, haze and mist follow the scene's own properties
(hill.dress / hill.blend). No drivers, no handlers, no geometry nodes: any frame renders alone from the saved file.
    woods.swap(scene, cam, link=False)          the trees as the shot file's own data
    woods.swap(scene, cam, haze=group)          (own data too) another node group in place of HILL Haze: inputs Shader and Amount, output Shader
    woods.back(scene)                           the flat cards again"""
import bpy, os
HERE = os.path.dirname(os.path.abspath(__file__)); BLEND = os.path.join(HERE, 'woods.blend'); NAME = 'woods_far'
def _layers(scene, name):
    for vl in scene.view_layers:
        todo = [vl.layer_collection]
        while todo:
            c = todo.pop(); todo += list(c.children)
            if c.collection.name.split('.')[0] == name: yield c
def show(scene, name, on):
    n = 0
    for c in _layers(scene, name): c.exclude = not on; n += 1
    return n
def swap(scene, cam=None, link=True, haze=None):
    """the flat cards out, the trees in. -> the collection woods_far"""
    show(scene, 'hill_woods', False); have = [c for c in scene.collection.children_recursive if c.name.split('.')[0] == NAME]
    if have: show(scene, NAME, True); return have[0]
    link = link and haze is None
    with bpy.data.libraries.load(BLEND, link=link) as (a, b): b.collections = [NAME]
    c = b.collections[0]; scene.collection.children.link(c)
    if haze is not None:
        g = bpy.data.node_groups[haze] if isinstance(haze, str) else haze
        for m in {s.material for o in c.objects for s in o.material_slots if s.material}:
            for n in m.node_tree.nodes:
                if n.type == 'GROUP' and n.node_tree and n.node_tree.name.split('.')[0] == 'HILL Haze': n.node_tree = g
    return c
def back(scene): show(scene, NAME, False); show(scene, 'hill_woods', True)
