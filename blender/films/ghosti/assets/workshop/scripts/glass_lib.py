"""glass_lib.py: thin clear glass (the same maker close.py uses)"""
import kit as K


def glass_mat(name, tint=(0.93, 0.97, 0.955)):
    """thin clear glass: what is behind it, and the room's reflections"""
    M = K.Mat(name)
    for q in list(M.N):
        if q.type != 'OUTPUT_MATERIAL':
            M.N.remove(q)
    tr, gl = M.N.new('ShaderNodeBsdfTransparent'), M.N.new('ShaderNodeBsdfGlossy')
    tr.inputs['Color'].default_value = (*tint, 1)
    gl.inputs['Roughness'].default_value = 0.035
    lw = M.N.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.18
    f = M.add(0.03, M.mul(M.m('POWER', lw.outputs['Facing'], 3.0), 0.62))
    sm = M.mul(M.sm(M.noise(M.obj(), 38.0, 5.0), 0.52, 0.8), 0.10)
    df = M.N.new('ShaderNodeBsdfDiffuse')
    df.inputs['Color'].default_value = (0.6, 0.56, 0.48, 1)
    a, b = M.N.new('ShaderNodeMixShader'), M.N.new('ShaderNodeMixShader')
    M.L.new(sm, a.inputs[0])
    M.L.new(tr.outputs[0], a.inputs[1])
    M.L.new(df.outputs[0], a.inputs[2])
    M.L.new(f, b.inputs[0])
    M.L.new(a.outputs[0], b.inputs[1])
    M.L.new(gl.outputs[0], b.inputs[2])
    M.L.new(b.outputs[0], M.out.inputs[0])
    M.mat.surface_render_method = 'BLENDED'
    M.mat.use_transparent_shadow = True
    return M.mat
