exec(open('cast.py').read())
who = sys.argv[1].split(',')
for i, w in enumerate(who):
    k = len(HI); {'driver': driver, 'dog': dog}.get(w, lambda: person(w))()
    for o in HI[k:]: o.location.x += (i - (len(who) - 1) / 2) * .62 if len(who) > 1 else 0
    if w in CAST and len(who) > 1:
        for o in HI[k:]:
            if o['part'] == 'arm': sh_ = CAST[w]['shoulder']; o.location.x += sh_[0]; o.location.z += sh_[1]; o.location.y -= sh_[2]; o.rotation_euler = (0, -(2.5 if i % 2 else .1), 0)
    print(w, round(time.time() - T0), sum(len(o.data.polygons) for o in HI[k:]))
parts[:] = HI; materials(); studio(); scene.render.engine = 'CYCLES'; scene.cycles.samples = 20; scene.cycles.use_denoising = True; scene.render.resolution_x, scene.render.resolution_y = 760, 560
for i, (f, t, l) in enumerate(eval(sys.argv[2])): cam(f, t, l); scene.render.filepath = f'./look-{i}.png'; bpy.ops.render.render(write_still=True)
