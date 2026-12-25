# Paint, canvas, rubber and dirt, plus a small studio to look at it in.
import bpy, math
class N:
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear()
    def __call__(s, kind, inp=None, out=0, **k):
        n = s.t.nodes.new(kind)
        for a, v in k.items(): setattr(n, a, v)
        for i, v in (inp or {}).items():
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[out] if len(n.outputs) else n
    def math(s, op, a, b=0.0, c=None, clamp=False): return s('ShaderNodeMath', {0: a, 1: b, **({2: c} if c is not None else {})}, operation=op, use_clamp=clamp)
    def mix(s, f, a, b): 
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[2]
    def step(s, x, a, b): return s('ShaderNodeMapRange', {0: x, 1: a, 2: b, 3: 0.0, 4: 1.0}, interpolation_type='SMOOTHSTEP')
PEOPLE = ('skin', 'cloth', 'silk', 'hair', 'eye', 'hard', 'fur')
def rgb(h): h = h.lstrip('#'); f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4; return (*[f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1)
# colour, roughness, metal, dust, edge wear, what is under the paint, bump
STUFF = {
 'paint': ('#fbb000', .30, 0, 1, 1, '#5d3a22', 'panel'), 'black': ('#1b1a1f', .46, 0, 1, .7, '#77777c', 'panel'), 'plastic': ('#1d1c20', .7, 0, .8, .25, '#4a494d', 'grain'),
 'canvas': ('#232227', .86, 0, .8, .35, '#4b4a50', 'weave'), 'lining': ('#5a4a3c', .95, 0, .2, 0, '#4b4a50', 'weave'), 'piping': ('#141317', .6, 0, .6, .3, '#55545a', 'grain'), 'inner': ('#2a2620', .85, 0, .8, .2, '#5d3a22', 'grain'),
 'rubber': ('#17171a', .88, 0, .7, .1, '#3a3a3d', 'grain'), 'tyre': ('#1a1a1c', .92, 0, 1.2, .1, '#3a3a3d', 'tread'), 'mat': ('#2b2929', .95, 0, 1.5, 0, '#444444', 'ribs'), 'seat': ('#7d1a2a', .42, 0, .35, .25, '#b98a74', 'vinyl'), 'thread': ('#ffd98a', .8, 0, .2, 0, '#ffffff', ''),
 'chrome': ('#dfe3e8', .16, 1, .35, .15, '#8a6a4c', ''), 'mirror': ('#f2f5f8', .05, 1, 0, 0, '#8a6a4c', ''), 'rim': ('#c9ccd2', .34, 1, 1.1, .5, '#6b5038', ''), 'steelold': ('#6d625a', .6, .8, .8, .6, '#7a4a2a', 'grain'), 'soot': ('#0d0c0d', .95, 0, .4, 0, '#333333', ''),
 'brass': ('#e0a63c', .22, 1, .25, .2, '#7a5a2a', ''), 'red': ('#c81f3a', .38, 0, .6, .5, '#5d3a22', ''),
}
LIGHTS = {'lens': '#fff2d0', 'bulb': '#fff2d0', 'amber': '#ff8a12', 'tail': '#e01020', 'glass': '#bfe6ee', 'vinylglass': '#9fc4cc'}
def build(name):
    """Returns the material and its sockets: colour, roughness, metal, bump normal, ao."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); n = N(m); m.use_nodes = True
    img = None
    if name.startswith('sign:'):
        img = bpy.data.images.load('./' + name[5:], check_existing=True); base = n('ShaderNodeTexImage', {0: n('ShaderNodeUVMap', uv_map='src')}, image=img); col, rough, metal, dust, wear, under, kind = None, .42, 0, .7, .35, '#5d3a22', ''
    else:
        c, rough, metal, dust, wear, under, kind = STUFF[name]; base = n('ShaderNodeVertexColor', layer_name='Col') if c == 'col' else rgb(c)
    geo = n.t.nodes.new('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sep = n.t.nodes.new('ShaderNodeSeparateXYZ'); n.t.links.new(pos, sep.inputs[0]); h = sep.outputs[2]
    noise = lambda s, d=4.0, r=.55, scale=None: n('ShaderNodeTexNoise', {'Vector': n('ShaderNodeMapping', {'Vector': pos, 'Scale': scale}) if scale else pos, 'Scale': s, 'Detail': d, 'Roughness': r})
    ao = n('ShaderNodeAmbientOcclusion', {'Distance': .16}, out=1, samples=8); aow = n('ShaderNodeAmbientOcclusion', {'Distance': .5}, out=1, samples=8)
    big, fine = noise(3.1), noise(34, 6, .7)
    # colour drifts a little over every panel
    c = n.mix(n.math('MULTIPLY', n.step(big, .35, .75), .16 if not metal else .05), base, n.mix(.5, base, rgb('#5a2c00' if name == 'paint' else '#5c3524' if name == 'skin' else '#8f8a84' if name not in PEOPLE else '#5a5048')) if name != 'mirror' else base)
    # rain streaks running down
    st = n.math('MULTIPLY', n.step(noise(1, 5, .6, (26, 26, 1.6)), .56, .74), .22 * min(1, dust) * (name not in PEOPLE)); c = n.mix(st, c, rgb('#3a2a1c'))
    # grime in the corners
    gr = n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1.0, ao), 1.4), (.85 * min(1, .4 + dust * .6) if name not in PEOPLE else .0 if name == 'eye' else .2 if name == 'skin' else .5)); c = n.mix(gr, c, rgb('#3a120a' if name == 'skin' else '#241a12'))
    # worn edges and a few scratches
    bev = n('ShaderNodeBevel', {'Radius': .010}, samples=6); d = n('ShaderNodeVectorMath', {0: bev, 1: geo.outputs['Normal']}, out=1, operation='DOT_PRODUCT')
    ed = n.math('MULTIPLY', n.step(n.math('ADD', n.math('SUBTRACT', 1.0, d), n.math('MULTIPLY', n.math('SUBTRACT', fine, .5), .16)), .035, .085), wear)
    sc = n.math('MULTIPLY', n.step(noise(1, 3, .5, (3, 60, 60)), .705, .73), .5 * min(1, wear)); ed = n.math('MAXIMUM', ed, sc) if kind == 'panel' else ed
    c = n.mix(n.math('MINIMUM', ed, .9), c, rgb(under))
    # red road dust, thickest near the ground
    du = n.math('MULTIPLY', n.math('MULTIPLY', n.step(n.math('ADD', h, n.math('MULTIPLY', n.math('SUBTRACT', noise(7, 6, .7), .5), .5)), .62, .10), .62), dust, clamp=True) if name not in ('tyre', 'rim') and not (img is None and name == 'red') else n.math('MULTIPLY', n.step(noise(24, 6, .7), .30, .80), .34)
    c = n.mix(du, c, rgb('#96603a'))
    ro = n.math('ADD', n.math('ADD', rough, n.math('MULTIPLY', n.math('SUBTRACT', noise(11, 5, .65), .45), .30 if rough > .1 else .02)), n.math('ADD', n.math('MULTIPLY', du, .55), n.math('MULTIPLY', gr, .35)), clamp=True)
    me = n.math('MULTIPLY', float(metal), n.math('SUBTRACT', 1.0, n.math('MAXIMUM', du, n.math('MULTIPLY', gr, .7))), clamp=True)
    # bumps
    hgt = None
    if kind == 'panel': hgt, s = n.math('ADD', n.math('MULTIPLY', noise(4.5, 2, .4), .020), n.math('MULTIPLY', ed, -.0010)), 1
    if kind in ('grain', 'vinyl'): hgt, s = n.math('ADD', n.math('MULTIPLY', n('ShaderNodeTexVoronoi', {'Vector': pos, 'Scale': 210.0 if kind == 'vinyl' else 160.0}), .0012), n.math('MULTIPLY', noise(9, 3), .010 if kind == 'vinyl' else .002)), 1
    if kind == 'weave':
        wv = lambda ax: n('ShaderNodeTexWave', {'Vector': pos, 'Scale': 46.0, 'Distortion': .4, 'Detail': 1.0}, out=1, bands_direction=ax)
        hgt, s = n.math('ADD', n.math('MULTIPLY', n.math('MAXIMUM', n.math('MULTIPLY', wv('X'), wv('Y')), wv('Z')), .0012), n.math('ADD', n.math('MULTIPLY', noise(6, 5, .6), .030), n.math('MULTIPLY', noise(1, 4, .6, (5, 5, 22)), .012))), 1
    if kind == 'pores': hgt, s = n.math('ADD', n.math('MULTIPLY', noise(420, 2), .0005), n.math('MULTIPLY', noise(60, 3), .0010)), 1
    if kind == 'thread': hgt, s = n.math('ADD', n.math('MULTIPLY', noise(300, 2), .0008), n.math('MULTIPLY', noise(38, 4), .0040)), 1
    if kind == 'strands': hgt, s = n.math('MULTIPLY', noise(1, 4, .6, (260, 260, 40)), .0030), 1
    if kind == 'ribs': hgt, s = n.math('MULTIPLY', n('ShaderNodeTexWave', {'Vector': pos, 'Scale': 9.0}, out=1, bands_direction='Y'), .006), 1
    if kind == 'tread':
        X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]
        an = n.math('ARCTAN2', n.math('SUBTRACT', Z, 1.0), n.math('SUBTRACT', X, 4.0)); ra = n.math('SQRT', n.math('ADD', n.math('POWER', n.math('SUBTRACT', Z, 1.0), 2.0), n.math('POWER', n.math('SUBTRACT', X, 4.0), 2.0)))
        zig = n.math('PINGPONG', n.math('ADD', n.math('MULTIPLY', an, 36 / math.tau), n.math('MULTIPLY', n.math('ABSOLUTE', Y), 34.0)), .5); gro = n.step(zig, .10, .17)
        ribs = n.step(n.math('ABSOLUTE', n.math('SUBTRACT', n.math('ABSOLUTE', Y), .016)), .0022, .0045); top = n.step(ra, .214, .222)
        letters = n.math('MULTIPLY', n.step(n.math('PINGPONG', n.math('MULTIPLY', an, 60 / math.tau), .5), .18, .24), n.math('MULTIPLY', n.step(ra, .176, .178), n.step(ra, .197, .195)))
        hgt, s = n.math('ADD', n.math('MULTIPLY', n.math('MULTIPLY', n.math('MINIMUM', gro, ribs), top), .009), n.math('MULTIPLY', letters, .0015)), 1
        c = n.mix(n.math('MULTIPLY', n.math('SUBTRACT', 1.0, n.math('MINIMUM', gro, ribs)), n.math('MULTIPLY', top, .7)), c, rgb('#0a0909'))
    nor = n('ShaderNodeBump', {'Height': hgt, 'Strength': 1.0, 'Distance': 1.0}) if hgt is not None else None
    return m, n, c, ro, me, nor, aow
def simple(name):
    m = bpy.data.materials.new(name); n = N(m)
    if 'glass' in name: s = n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(LIGHTS[name]), 'Roughness': .03, 'Alpha': .18 if name == 'glass' else .3})
    else: s = n('ShaderNodeBsdfPrincipled', {'Base Color': rgb(LIGHTS[name]), 'Roughness': .15, 'Emission Color': rgb(LIGHTS[name]), 'Emission Strength': 1.2, 'Alpha': .5 if name == 'lens' else 1})
    n('ShaderNodeOutputMaterial', {0: s}); return m
def materials():
    done = {}
    for o in parts:
        k = o['mat']
        if k not in done:
            if k in LIGHTS: done[k] = simple(k)
            else:
                m, n, c, ro, me, nor, ao = build(k)
                s = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': ro, 'Metallic': me, **({'Normal': nor} if nor else {}), **({'Coat Weight': .6, 'Coat Roughness': .08} if k == 'paint' else {})}); n('ShaderNodeOutputMaterial', {0: s}); done[k] = m
        o.data.materials.clear(); o.data.materials.append(done[k])
def studio():
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .40, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    def area(p, t, e, s, c):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = c; o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = B(*p); o.rotation_euler = (B(*t) - B(*p)).to_track_quat('-Z', 'Y').to_euler()
    area((3, 4.5, 3), (0, .8, 0), 330, 2.4, (1, .93, .82)); area((-3.5, 2.5, -3), (0, .8, 0), 200, 2, (.7, .8, 1)); area((3.5, 1.4, -3), (0, .8, 0), 110, 2, (1, .75, .55)); area((-2.5, 2, 4), (0, .8, 0), 120, 1.5, (1, 1, 1))
    me = bpy.data.meshes.new('g'); me.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', me); scene.collection.objects.link(g); m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.20, .17, .19, 1); me.materials.append(m)
def cam(f, t, lens):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); c.lens = lens; scene.collection.objects.link(o); o.location = B(*f); o.rotation_euler = (B(*t) - B(*f)).to_track_quat('-Z', 'Y').to_euler(); scene.camera = o
