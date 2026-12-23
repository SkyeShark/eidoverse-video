"""Blender, no render: air.blend: the shared group AIR Sky (the hill's own sky light, from a table kept here) and, for every baked shot, its groups AIR Fog <shot> and AIR Clouds <shot>, with their pictures by relative path"""
import bpy, os, sys, glob
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT); HILL = os.path.join(os.path.dirname(ROOT), 'hill', 'hill.blend')
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(HILL, link=False) as (a, b): b.node_groups = ['HILL Sky']
bpy.data.node_groups['HILL Sky'].name = 'AIR Sky'; bpy.data.node_groups['HILL Lut'].name = 'AIR Lut'
for i in bpy.data.images: i.filepath = os.path.join(ROOT, 'tex', 'sky_lut.tif'); i.name = 'air_sky_lut'; print('AIR image', i.name, i.colorspace_settings.name, tuple(i.size))
import air
for s in air.SHOTS:
    if air.have(s, 'fog'): air.fog_group(s)
    if air.have(s, 'sky'): air.cloud_group(s)
for g in bpy.data.node_groups: g.use_fake_user = True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'air.blend'), compress=True); bpy.ops.file.make_paths_relative(); bpy.ops.wm.save_mainfile(compress=True); print('AIR blend', [(g.name, len(g.nodes)) for g in bpy.data.node_groups], [(i.name, i.filepath, tuple(i.size)) for i in bpy.data.images])
