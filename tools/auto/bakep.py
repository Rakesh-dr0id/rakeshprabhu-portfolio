import json, base64
exec(open('cast.py').read())
SIZE = int(sys.argv[1]); NAMES = ['driver', 'amma', 'thatha', 'anna', 'thambi', 'papa', 'machan', 'dog']; GOAL = {'driver': 8200, 'dog': 1500}
low = []
for i, w in enumerate(NAMES):
    k = len(HI); {'driver': driver, 'dog': dog}.get(w, lambda: person(w))(); mine = HI[k:]
    want = sum(len(o.data.polygons) * o['keep'] if o['keep'] < 1 else sum(len(p.vertices) - 2 for p in o.data.polygons) * .6 for o in mine); f = min(1, GOAL.get(w, 4700) / want)
    for o in mine:
        c = o.copy(); c.data = o.data.copy(); scene.collection.objects.link(c); bpy.context.view_layer.objects.active = c
        d = c.modifiers.new('d', 'DECIMATE'); d.ratio = max(24 / max(1, len(c.data.polygons)), min(1, o['keep'] * f if o['keep'] < 1 else .6 * min(1, f * 1.6)))
        me = bpy.data.meshes.new_from_object(c.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(c); q = bpy.data.objects.new('low', me); q.matrix_world = o.matrix_world.copy(); scene.collection.objects.link(q)
        a = me.attributes.new('share', 'FLOAT', 'FACE'); a.data.foreach_set('value', [o.get('share', 1.0) * (1.25 if w == 'driver' else 1)] * len(me.polygons))
        b = me.attributes.new('who', 'INT', 'FACE'); b.data.foreach_set('value', [i * 2 + (o['part'] == 'arm')] * len(me.polygons)); low.append(q)
        far = Matrix.Translation((i * 3 + (1.4 if o['part'] == 'arm' else 0), 0, 1.0 if o['part'] == 'arm' else 0))
        o.matrix_world = far @ o.matrix_world; q.matrix_world = far @ q.matrix_world
        for p in me.polygons: p.use_smooth = True
    print(w, round(time.time() - T0))
parts[:] = HI; materials()
bpy.ops.object.select_all(action='DESELECT')
for q in low: q.select_set(True); q.data.materials.clear()
bpy.context.view_layer.objects.active = low[0]; bpy.ops.object.transform_apply(); bpy.ops.object.join(); body = bpy.context.view_layer.objects.active
for u in list(body.data.uv_layers): body.data.uv_layers.remove(u)
body.data.uv_layers.new(name='atlas')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(86), island_margin=.0016, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
sh_ = np.empty(len(body.data.polygons), 'f4'); body.data.attributes['share'].data.foreach_get('value', sh_); uvl = body.data.uv_layers['atlas'].data; uva = np.empty(len(uvl) * 2, 'f4'); uvl.foreach_get('uv', uva); uva = uva.reshape(-1, 2)
ls = np.empty(len(sh_), 'i4'); lt = np.empty(len(sh_), 'i4'); body.data.polygons.foreach_get('loop_start', ls); body.data.polygons.foreach_get('loop_total', lt); assert (lt == 3).all()
for k in range(3): uva[ls + k] *= sh_[:, None]
uvl.foreach_set('uv', uva.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.0014); bpy.ops.object.mode_set(mode='OBJECT')
print('low', len(body.data.polygons), round(time.time() - T0))
m = bpy.data.materials.new('target'); body.data.materials.append(m); tn = N(m); tn('ShaderNodeOutputMaterial', {0: tn('ShaderNodeBsdfDiffuse')}); tt = tn.t.nodes.new('ShaderNodeTexImage'); tn.t.nodes.active = tt; tt.select = True
scene.render.engine = 'CYCLES'; C = scene.cycles; C.use_denoising = False; B_ = scene.render.bake; B_.use_selected_to_active = True; B_.cage_extrusion = .010; B_.max_ray_distance = .030; B_.margin = 6
# one object to a material: many separate ones make the bake crawl
one = []; bins = {}
for o in HI: bins.setdefault(o['mat'], []).append(o)
for nm, L in bins.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    one.append((bpy.context.view_layer.objects.active, nm))
bpy.ops.object.select_all(action='DESELECT')
for o, _ in one: o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active = body
names = {nm for _, nm in one}
for kind, samples in (('color', 16), ('orm', 16), ('normal', 4)):
    im = bpy.data.images.new(kind, SIZE, SIZE, alpha=False); im.colorspace_settings.name = 'sRGB' if kind == 'color' else 'Non-Color'; tt.image = im
    if kind != 'normal' or True:
        for nm in names:
            _, n, c, ro, me_, nor, ao = build(nm); s = n('ShaderNodeBsdfDiffuse', {'Normal': nor} if nor else {}) if kind == 'normal' else n('ShaderNodeEmission', {0: c if kind == 'color' else n('ShaderNodeCombineColor', {0: ao, 1: ro, 2: me_})}); n('ShaderNodeOutputMaterial', {0: s})
    C.samples = samples; bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', use_selected_to_active=True, cage_extrusion=.010, max_ray_distance=.030, margin=6, use_clear=True)
    im.filepath_raw = f'./folk-{kind}.png'; im.file_format = 'PNG'; im.save(); print(kind, round(time.time() - T0))
src = open('bake.py').read(); exec(src[src.index('def grab('):src.index('def write(')].replace("me.attributes['wheel']", "me.attributes['who']").replace("if only == 1: co = co - np.array([4, 1, 0], 'f4')", "co = co - np.array([(only // 2) * 3 + (1.4 if only % 2 else 0), 1.0 if only % 2 else 0, 0], 'f4')"))
def write(path):
    out = {}
    for i, w in enumerate(NAMES):
        out[w] = grab(body, i * 2)
        if w != 'driver': out[w + 'Arm'] = grab(body, i * 2 + 1); out[w]['s'] = [round(float(x), 4) for x in CAST[w]['shoulder']]; out[w]['h'] = CAST[w]['tall']
    json.dump(out, open(path, 'w'), separators=(',', ':')); print(path, {k: (v['n'], v['t']) for k, v in out.items()})
write('folk-high.json')
for name, ratio in (('mid', .55), ('low', .5)):
    d = body.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; bpy.context.view_layer.objects.active = body; bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); write(f'folk-{name}.json')
print('all', round(time.time() - T0))
