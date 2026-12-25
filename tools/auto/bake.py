import sys, json, base64, time
import numpy as np
T0 = time.time()
exec(open('model.py').read()); exec(open('stuff.py').read())
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
materials(); studio()
# ---- freeze: modifiers applied, long sheets thinned ----
dg = bpy.context.evaluated_depsgraph_get(); done = []
def tris(me): return sum(len(p.vertices) - 2 for p in me.polygons)
for o in parts:
    n = tris(o.evaluated_get(dg).data)
    if n > 700 and not o['mat'].startswith('sign'):
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .42 if n > 2500 else .6
dg = bpy.context.evaluated_depsgraph_get()
for o in parts:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    q = bpy.data.objects.new('f', me); q.matrix_world = o.matrix_world; q['mat'] = o['mat']; q['part'] = o['part']; done.append(q)
for o in parts: bpy.data.objects.remove(o)
for q in done: scene.collection.objects.link(q)
def join(list_, name):
    bpy.ops.object.select_all(action='DESELECT')
    for q in list_: q.select_set(True)
    bpy.context.view_layer.objects.active = list_[0]; bpy.ops.object.transform_apply(); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
solid = [q for q in done if q['mat'] not in LIGHTS]
for q in solid:
    a = q.data.attributes.new('wheel', 'INT', 'FACE'); a.data.foreach_set('value', [int(q['part'] == 'wheel')] * len(q.data.polygons))
    if not q.data.uv_layers.get('src'): q.data.uv_layers.new(name='src')
    q.data.uv_layers.new(name='atlas'); q.data.uv_layers.active = q.data.uv_layers['atlas']
lights = {}
for q in done:
    if q['mat'] in LIGHTS: lights.setdefault(q['mat'], []).append(q)
body = join(solid, 'solid'); lights = {k: join(v, k) for k, v in lights.items()}
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
body.data.uv_layers.active = body.data.uv_layers['atlas']
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0016, area_weight=.3)
bpy.ops.object.mode_set(mode='OBJECT')
# what is seen most gets the most of the picture
SHARE = {'mat': .32, 'lining': .28, 'inner': .3, 'plastic': .5, 'soot': .4, 'black': .7, 'paint': 1.25, 'sign': 1.9, 'seat': .75, 'canvas': .8, 'tyre': 1.2, 'rim': 1.35, 'steelold': .6}
uvl = body.data.uv_layers['atlas'].data; uva = np.empty(len(uvl) * 2, 'f4'); uvl.foreach_get('uv', uva); uva = uva.reshape(-1, 2)
for p in body.data.polygons: uva[p.loop_start:p.loop_start + p.loop_total] *= SHARE.get(body.material_slots[p.material_index].material.name.split(':')[0], 1)
uvl.foreach_set('uv', uva.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin=.0014); bpy.ops.object.mode_set(mode='OBJECT')
print('body tris', len(body.data.polygons), 'uv done', round(time.time() - T0))
# ---- bake ----
scene.render.engine = 'CYCLES'; C = scene.cycles; C.use_denoising = False
imgs = {}
def target(name, colour):
    im = bpy.data.images.new(name, SIZE, SIZE, alpha=False, float_buffer=False); im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; imgs[name] = im; return im
def wire(kind, im):
    for m in {s.material for s in body.material_slots}:
        _, n, c, ro, me, nor, ao = build(m.name)
        if kind == 'normal': s = n('ShaderNodeBsdfDiffuse', {'Normal': nor} if nor else {})
        elif kind == 'color': s = n('ShaderNodeEmission', {0: c})
        else: s = n('ShaderNodeEmission', {0: n('ShaderNodeCombineColor', {0: ao, 1: ro, 2: me})})
        n('ShaderNodeOutputMaterial', {0: s}); t = n.t.nodes.new('ShaderNodeTexImage'); t.image = im; n.t.nodes.active = t; t.select = True
for q in lights.values(): q.hide_render = True
for kind, samples in (('color', 20), ('orm', 20), ('normal', 6)):
    im = target(kind, kind == 'color'); wire(kind, im); C.samples = samples
    bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', margin=6, use_clear=True)
    im.filepath_raw = f'./auto-{kind}.png'; im.file_format = 'PNG'; im.save(); print(kind, round(time.time() - T0))
# ---- write the meshes out ----
def grab(o, only=None):
    me = o.data; me.calc_loop_triangles(); uvl = me.uv_layers.get('atlas'); nt = len(me.loop_triangles)
    lo = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('loops', lo); pf = np.empty(nt, 'i4'); me.loop_triangles.foreach_get('polygon_index', pf)
    if only is not None: w = np.empty(len(me.polygons), 'i4'); me.attributes['wheel'].data.foreach_get('value', w); lo = lo.reshape(-1, 3)[w[pf] == only].ravel()
    vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi[lo]]
    no = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)[lo]
    co = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
    if uvl: uv = np.empty(len(me.loops) * 2, 'f4'); uvl.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[lo]
    else: uv = np.zeros((len(lo), 2), 'f4')
    if only == 1: co = co - np.array([4, 1, 0], 'f4')
    P = np.round(co * 8000).astype('i2'); N_ = np.round(no * 127).astype('i1'); U = np.round(np.clip(uv, 0, 1) * 65535).astype('u2')
    key = np.concatenate([P.astype('i4'), N_.astype('i4'), U.astype('i4')], 1); u, inv = np.unique(key, axis=0, return_inverse=True)
    # keep neighbours together, in the order the triangles use them
    inv = inv.ravel(); order = np.full(len(u), -1); k = 0; idx = np.empty(len(inv), 'u4')
    for a, b in enumerate(inv):
        if order[b] < 0: order[b] = k; k += 1
        idx[a] = order[b]
    back = np.argsort(order); u = u[back]
    e = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'n': len(u), 't': len(idx) // 3, 'p': e(u[:, :3].astype('i2')), 'q': e(u[:, 3:6].astype('i1')), 'u': e(u[:, 6:8].astype('u2')), 'i': e(idx.astype('u2' if len(u) < 65536 else 'u4'))}
def write(path):
    out = {'body': grab(body, 0), 'wheel': grab(body, 1), **{k: grab(q) for k, q in lights.items()}}
    json.dump(out, open(path, 'w'), separators=(',', ':')); print(path, {k: (v['n'], v['t']) for k, v in out.items()})
write('auto-high.json')
bpy.ops.object.select_all(action='DESELECT')
for name, ratio in (('mid', .48), ('low', .40)):
    d = body.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; bpy.context.view_layer.objects.active = body; body.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); write(f'auto-{name}.json')
print('all', round(time.time() - T0))
