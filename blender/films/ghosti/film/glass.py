"""my face's glass, in the film's own copy of the material: a thin clear pane over the screen with a faint reflection. As a solid ball of glass (how the file has it) it bent the view past the screen, and what stood behind my head shone through my eyes."""
import bpy
def clear(share=1.0):
    """share: how much of the reflection stays (in 'wake' the lit room passed over the glass while I turned my head, and my eyes went pale for a moment)"""
    n = 0
    for m in bpy.data.materials:
        if m.name.split('.')[0] != 'glass' or not m.use_nodes: continue
        nt = m.node_tree; nt.nodes.clear(); N = lambda k: nt.nodes.new(k); out, mix, tr, gl, fr = N('ShaderNodeOutputMaterial'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeBsdfAnisotropic'), N('ShaderNodeFresnel')
        tr.inputs[0].default_value = (.975, .98, .985, 1); gl.inputs['Color'].default_value = (1, 1, 1, 1); gl.inputs['Roughness'].default_value = .045; fr.inputs['IOR'].default_value = 1.42; k_ = N('ShaderNodeMath'); k_.operation = 'MULTIPLY'; k_.inputs[1].default_value = share; nt.links.new(fr.outputs[0], k_.inputs[0]); nt.links.new(k_.outputs[0], mix.inputs[0]); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(gl.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs[0])
        m.surface_render_method = 'BLENDED'; m.use_raytrace_refraction = False; m.use_backface_culling = True
        if hasattr(m, 'use_transparency_overlap'): m.use_transparency_overlap = False
        n += 1
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.split('.')[0] == 'head_glass': o.visible_shadow = False
    print('NOTE clear glass on', n, 'face', flush=True); return n
