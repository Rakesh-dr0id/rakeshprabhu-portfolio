exec(open('model.py').read())
exec(open('stuff.py').read())
import sys
n = 0
dg = bpy.context.evaluated_depsgraph_get()
for o in parts: n += sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons)
print('triangles', n)
materials()
# copies of the wheel in place
for o in [o for o in parts if o['part'] == 'wheel']:
    o.location = (-4 + .98, 0, -1 + R)
    for z in (-.5, .5): c = o.copy(); scene.collection.objects.link(c); c.location = (-4 - .85, -z, -1 + R)
studio()
scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.cycles.use_denoising = True; scene.render.threads_mode = 'AUTO'
scene.render.resolution_x, scene.render.resolution_y = 760, 560
for i, (f, t, l) in enumerate(eval(sys.argv[1])):
    cam(f, t, l); scene.render.filepath = f'./look-{i}.png'; bpy.ops.render.render(write_still=True)
