# The auto, modelled in Blender from code. Our axes: x forward, y up, z to the right. Ground at y = 0, wheels at x = .98 and -.85.
import bpy, math, random
from mathutils import Vector, Matrix, noise
B = lambda x, y, z: Vector((x, -z, y))
R = 0.235                       # wheel radius
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
parts = []                      # (object, material name, part)
PART = 'body'
def link(me, mat, smooth=True, uvimg=False):
    o = bpy.data.objects.new(me.name, me); scene.collection.objects.link(o)
    o['mat'] = mat; o['part'] = PART
    for p in me.polygons: p.use_smooth = smooth
    parts.append(o); return o
def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind)
    for a, v in k.items(): setattr(m, a, v)
    return m
def surf(f, nu, nv, mat, thick=0.0, close=False, bevel=0, offset=-1.0, flip=False, skip=None):
    """A sheet through f(u, v), u and v from 0 to 1."""
    vs = [B(*f(i / nu, j / nv)) for i in range(nu if close else nu + 1) for j in range(nv + 1)]
    n = nv + 1; m = nu if close else nu + 1
    fs = [(i * n + j, ((i + 1) % m) * n + j, ((i + 1) % m) * n + j + 1, i * n + j + 1) for i in range(nu) for j in range(nv)]
    if skip: fs = [q for k, q in enumerate(fs) if not skip((k // nv + .5) / nu, (k % nv + .5) / nv)]
    if flip: fs = [tuple(reversed(q)) for q in fs]
    me = bpy.data.meshes.new(mat); me.from_pydata(vs, [], fs); me.update()
    o = link(me, mat)
    if thick: mod(o, 'SOLIDIFY', thickness=thick, offset=offset, use_even_offset=False)
    if bevel: mod(o, 'BEVEL', width=bevel, segments=2, limit_method='ANGLE', angle_limit=math.radians(50))
    return o
def boxy(w, h, d, x, y, z, mat, r=0.012, rx=0, ry=0, rz=0, seg=2, f=None, cuts=0):
    vs = [B(sx * w / 2, sy * h / 2, sz * d / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(mat); me.from_pydata(vs, [], fs); me.update()
    o = link(me, mat)
    if r: mod(o, 'BEVEL', width=min(r, w * .49, h * .49, d * .49), segments=seg, limit_method='NONE')
    o.matrix_world = Matrix.Translation(B(x, y, z)) @ (Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-ry * -1, 4, 'Z') @ Matrix.Rotation(-rz, 4, 'Y'))
    fix(o); return o
def fix(o):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def cat(P, closed=False, n=8):
    P = [Vector(p) for p in P]; out = []
    m = len(P)
    for i in range(m if closed else m - 1):
        a, b, c, d = (P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]) if closed else (P[max(0, i - 1)], P[i], P[i + 1], P[min(m - 1, i + 2)])
        for q in range(n):
            t = q / n; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(P[-1])
    return out
def pipe(P, r, mat, n=6, round_=8, closed=False, smooth=True, cap=True):
    L = cat([tuple(p) for p in P], closed, n) if smooth else [Vector(p) for p in P]
    m = len(L); rings = []; up = Vector((0, 1, 0)); prev = None
    for i, p in enumerate(L):
        t = ((L[(i + 1) % m] if closed or i < m - 1 else p) - (L[i - 1] if closed or i > 0 else p)).normalized()
        a = prev - t * prev.dot(t) if prev else t.cross(up if abs(t.y) < .9 else Vector((1, 0, 0)))
        a.normalize(); prev = a; b = t.cross(a)
        rings.append([p + a * math.cos(q / round_ * math.tau) * r + b * math.sin(q / round_ * math.tau) * r for q in range(round_)])
    vs = [B(*v) for g in rings for v in g]
    fs = [(i * round_ + q, i * round_ + (q + 1) % round_, ((i + 1) % m) * round_ + (q + 1) % round_, ((i + 1) % m) * round_ + q) for i in range(m if closed else m - 1) for q in range(round_)]
    if cap and not closed: fs += [tuple(reversed(range(round_))), tuple((m - 1) * round_ + q for q in range(round_))]
    me = bpy.data.meshes.new(mat); me.from_pydata(vs, [], fs); me.update(); o = link(me, mat); fix(o)
    mod(o, 'EDGE_SPLIT', split_angle=math.radians(60)); return o
def lathe(P, mat, at=(0, 0, 0), axis='x', n=28, tilt=None):
    """Turn a profile [(along, radius)] about an axis."""
    vs = []; fs = []; m = len(P)
    for q in range(n):
        c, s = math.cos(q / n * math.tau), math.sin(q / n * math.tau)
        for a, r in P:
            v = {'x': (a, r * c, r * s), 'y': (r * c, a, r * s), 'z': (r * c, r * s, a)}[axis]
            if tilt: v = tuple(Matrix.Rotation(tilt, 3, 'Z') @ Vector(v))
            vs.append(B(v[0] + at[0], v[1] + at[1], v[2] + at[2]))
    for q in range(n):
        for i in range(m - 1): fs.append((q * m + i, ((q + 1) % n) * m + i, ((q + 1) % n) * m + i + 1, q * m + i + 1))
    me = bpy.data.meshes.new(mat); me.from_pydata(vs, [], fs); me.validate(); me.update(); o = link(me, mat)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = True
    mod(o, 'EDGE_SPLIT', split_angle=math.radians(38)); return o
def ball(r, x, y, z, mat, sx=1, sy=1, sz=1, n=12):
    return lathe([(math.sin(t) * r * sx, math.cos(t) * r) for t in [(-.5 + i / (n * .6)) * math.pi for i in range(int(n * .6) + 1)]], mat, (x, y, z), 'x', n) if sy == sz == 1 else surf(lambda u, v: (x + math.sin((v - .5) * math.pi) * r * sx, y + math.cos((v - .5) * math.pi) * math.cos(u * math.tau) * r * sy, z + math.cos((v - .5) * math.pi) * math.sin(u * math.tau) * r * sz), n, int(n * .6), mat, close=True)
SIGNS = []
def decal(img, c, right, up, w, h, nx=8, lift=.0025): SIGNS.append((PART, img, Vector(c), Vector(right).normalized(), Vector(up).normalized(), w, h, nx, lift))
def lay():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); made = []
    for part, img, c, right, up, w, h, nx, lift in SIGNS:
        out = right.cross(up); vs = []; uv = []; fs = []; ny = 3
        for i in range(nx + 1):
            for j in range(ny + 1):
                p = c + right * (i / nx - .5) * w + up * (j / ny - .5) * h
                hit, q, *_ = scene.ray_cast(dg, B(*(p + out * .12)), B(*(-out)), distance=.24)
                vs.append((q + B(*(out * lift))) if hit else B(*p)); uv.append((i / nx, j / ny))
        for i in range(nx):
            for j in range(ny): a = i * (ny + 1) + j; fs.append((a, a + ny + 1, a + ny + 2, a + 1))
        me = bpy.data.meshes.new('sign'); me.from_pydata(vs, [], fs); L = me.uv_layers.new(name='src')
        for p in me.polygons:
            for li in p.loop_indices: L.data[li].uv = uv[me.loops[li].vertex_index]
        me.update(); made.append((me, img, part))
    global PART
    for me, img, part in made: PART = part; link(me, 'sign:' + img)
def lerp(a, b, t): return a + (b - a) * t
def at(L, t):  # smooth lookup in [(t, v)...]
    if t <= L[0][0]: return L[0][1]
    for (a, x), (b, y) in zip(L, L[1:]):
        if t <= b: q = (t - a) / (b - a); q = q * q * (3 - 2 * q) * .6 + q * .4; return x + (y - x) * q
    return L[-1][1]
bump = lambda t, c, w: math.exp(-((t - c) / w) ** 2)
sg = lambda v: (v > 0) - (v < 0)

# ---- front cowl -----------------------------------------------------------
def cowl(u, v, out=0.0):
    a = (v * 2 - 1) * math.pi / 2; n = 2.7; c, s = abs(math.cos(a)) ** (2 / n), abs(math.sin(a)) ** (2 / n) * sg(a)
    y = lerp(.30, 1.0, u); w = at([(0, .37), (.3, .455), (.6, .515), (1, .52)], u) + out
    x = at([(0, .845), (.25, .925), (.55, .955), (.85, .93), (1, .90)], u) + out
    d = at([(0, .16), (.4, .27), (1, .27)], u)
    # a raised spine down the middle, a scoop under each lamp
    x += .018 * bump(s, 0, .3) * (1 - u) - .012 * bump(u, .33, .05) * (1 if abs(s) > .3 else 0)
    return x - d * (1 - c), y, w * s
surf(cowl, 28, 44, 'paint', .018, bevel=.004, offset=1)
surf(lambda u, v: (lambda p: (p[0] - .03, p[1], p[2] * .955))(cowl(lerp(.02, .97, u), lerp(.03, .97, v))), 6, 24, 'plastic', flip=True)
# black band under the glass, with the name on it
surf(lambda u, v: cowl(lerp(.86, .985, u), lerp(.045, .955, v), .012), 4, 40, 'black', .01, bevel=.003, offset=1)
decal('front.png', (.93, .943, 0), (0, 0, -1), (-.10, 1, 0), .50, .076, 16)
# lower grille
for q in range(5): surf(lambda u, v, q=q: cowl(lerp(.13 + q * .052, .155 + q * .052, u), lerp(.40, .60, v), .010 + .006 * math.sin(u * math.pi)), 3, 10, 'black', .012, offset=1)
surf(lambda u, v: cowl(lerp(.10, .41, u), lerp(.385, .615, v), .004), 6, 12, 'black')
# head lamps: bezel, reflector; the glass itself comes later
for s in (-1, 1):
    x, y, z = cowl(.64, .5 + s * .19); c = (x + .012, y, s * .285)
    lathe([(-.02, .125), (.035, .122), (.05, .112), (.044, .100), (.02, .096)], 'black', c, 'x', 32)
    lathe([(.040, .101), (.052, .098), (.050, .090), (.034, .088)], 'chrome', c, 'x', 32)
    lathe([(.030, .090), (.004, .070), (-.012, .030), (-.012, 0)], 'mirror', c, 'x', 24)
    lathe([(-.012, .018), (.02, .016), (.024, 0)], 'bulb', c, 'x', 12)
    lathe([(.036, .092), (.050, .07), (.058, .035), (.060, 0)], 'lens', c, 'x', 24)
    # indicators
    x, y, z = cowl(.44, .5 + s * .285); lathe([(-.01, .042), (.012, .041), (.012, .036)], 'black', (x, y, z), 'x', 16); lathe([(.008, .036), (.024, .026), (.030, 0)], 'amber', (x, y, z), 'x', 14)
# ---- windscreen -----------------------------------------------------------
def screen(s, t, out=0.0): return lerp(.905, .60, t) - .085 * s * s + out, lerp(.99, 1.505, t) + out * .5, s * lerp(.505, .455, t)
def rrect(t, a0, a1, b0, b1, r):
    """Round a rounded rectangle, t from 0 to 1."""
    w, h = (a1 - a0) / 2, (b1 - b0) / 2; ang = t * math.tau; n = 2 / r; c, s = math.cos(ang), math.sin(ang)
    k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return (a0 + a1) / 2 + w * c * k, (b0 + b1) / 2 + h * s * k
def ring(f, o, i, n, mat, thick, m=3, bev=.004, offset=1): return surf(lambda u, v: f(*[lerp(a, b, v) for a, b in zip(rrect(u, *o), rrect(u, *i))]), n, m, mat, thick, close=True, bevel=bev, offset=offset)
ring(screen, (-1, 1, 0, 1, .12), (-.86, .86, .10, .90, .24), 72, 'paint', .03, offset=0)
ring(lambda s, t: screen(s, t, .012), (-.885, .885, .083, .917, .23), (-.845, .845, .115, .885, .25), 64, 'rubber', .012, 2, .003, 0)
surf(lambda u, v: screen(*[lerp(0, q, v) for q in rrect(u, -.86, .86, -.40, .40, .24)][:1], .5 + lerp(0, rrect(u, -.86, .86, -.40, .40, .24)[1], v)), 48, 4, 'glass', close=True)
# wiper
pv = screen(.10, .06, .028); tp = screen(-.42, .52, .022); pipe([pv, [lerp(a, b, .5) + (.008 if i == 0 else 0) for i, (a, b) in enumerate(zip(pv, tp))], tp], .006, 'black', 4, 6)
b0, b1 = screen(-.10, .56, .016), screen(-.66, .47, .012); pipe([b0, screen(-.40, .525, .016), b1], .007, 'rubber', 3, 5); ball(.018, *pv, 'black', n=10)
# ---- mudguard, front ------------------------------------------------------
def guard(cx, r, w, a0, a1, z=0, lip=.0):
    def f(u, v):
        a = math.radians(lerp(a0, a1, u)); s = v * 2 - 1; q = r - .055 * abs(s) ** 3.2 + lip * bump(u, 0, .08)
        return cx + math.cos(a) * q, R + math.sin(a) * q, z + s * w * (1 - .16 * bump(u, 0, .12))
    return f
surf(guard(.98, .335, .125, 4, 150, lip=.02), 34, 14, 'paint', .012, bevel=.003)
surf(lambda u, v: guard(.98, .337, .125, 4, 150, lip=.02)(u, .5 + (v - .5) * .13), 34, 2, 'black', .006, bevel=.002, offset=1)
boxy(.012, .17, .19, .70, .20, 0, 'rubber', .004, rz=.12)
# fork, spring, brake pipe
pipe([(.98, R, -.10), (.93, .30, -.115), (.80, .42, -.10), (.78, .52, -.03)], .021, 'black', 5, 8); pipe([(.98, R, .10), (.93, .30, .115), (.80, .42, .10), (.78, .52, .03)], .021, 'black', 5, 8)
coil = [(.915 - q / 60 * .05 + math.cos(q * .72) * .026, .285 + q / 60 * .20, -.125 + math.sin(q * .72) * .026) for q in range(61)]; pipe(coil, .0062, 'red', 1, 5, smooth=False)
# ---- floor, sills, chassis -------------------------------------------------
def floor(u, v): x = lerp(-.56, .86, u); w = lerp(.50, .36, max(0, (x - .35) / .5) ** 1.5); return x, .262, lerp(-w, w, v)
surf(floor, 14, 6, 'mat', .02, offset=1, flip=False)
surf(lambda u, v: (lambda p: (p[0], .215, p[2] * .97))(floor(u, v)), 10, 4, 'black', .02)
for s in (-1, 1):
    surf(lambda u, v, s=s: (lambda p: (p[0], lerp(.345, .200, v), p[2] + s * (.016 + .014 * math.sin(v * math.pi))))(floor(lerp(.04, .985, u), 1 if s > 0 else 0)), 24, 8, 'paint', .03, bevel=.006, offset=0)
    pipe([(-.40, .235, s * .535), (.10, .235, s * .535), (.46, .235, s * .515)], .012, 'chrome', 4, 6)
for z in (-.22, .22): boxy(1.75, .05, .045, -.20, .185, z, 'black', .008)
# ---- the tub behind -------------------------------------------------------
W = .548; X0 = -.47; X1 = -1.23; RC = .15
side = (X0 - X1 - RC); arc = RC * math.pi / 2; back = 2 * (W - RC); LEN = 2 * side + 2 * arc + back
def plan(t):
    d = t * LEN
    if d <= side: return X0 - d, W, 0, 1
    d -= side
    if d <= arc: a = d / RC; return X1 + RC - math.sin(a) * RC, W - RC + math.cos(a) * RC, -math.sin(a), math.cos(a)
    d -= arc
    if d <= back: return X1, W - RC - d, -1, 0
    d -= back
    if d <= arc: a = d / RC; return X1 + RC - math.cos(a) * RC, -(W - RC) - math.sin(a) * RC, -math.cos(a), -math.sin(a)
    d -= arc; return X1 + RC + d, -W, 0, -1
def tub(u, v, out=0.0):
    x, z, nx, nz = plan(u); arch = R + math.sqrt(max(0, .335 ** 2 - (x + .85) ** 2)) if abs(z) > W - .02 else 0
    y0 = max(.215, arch); y = lerp(y0, .87, v)
    o = out - .035 * (1 - v) ** 2.2 * (1 if arch < .22 else .15) + .010 * math.exp(-((y - .775) / .012) ** 4) * (abs(nz) > .5) + .010 * math.exp(-((y - .625) / .010) ** 4) * (abs(nz) > .5)
    o += .006 * noise.noise(Vector((x * 3.1, y * 3.7, z * 2.3 + 4)))      # small dents from a working life
    return x + nx * o, y, z + nz * o
surf(tub, 110, 34, 'paint', flip=True)
surf(lambda u, v: (lambda p: (p[0] * .985 - .008, p[1], p[2] * .955))(tub(u, v * .985)), 60, 8, 'inner')
pipe([tub(q / 40, 1, .0) for q in range(41)], .017, 'black', 2, 8)
for s in (-1, 1):
    # wheel arches stand proud
    def arch(u, v, s=s):
        a = math.radians(lerp(-4, 184, u)); r = lerp(.318, .372, v); o = .075 * (1 - v) ** .7 * (1 - .4 * bump(u, 0, .1) - .4 * bump(u, 1, .1))
        return -.85 + math.cos(a) * r, max(.17, R + math.sin(a) * r), s * (W + .004 + o)
    surf(arch, 34, 7, 'paint', .014, bevel=.003, flip=s < 0)
    boxy(.012, .21, .15, -1.165, .185, s * .53, 'rubber', .004, rz=-.08)
    # painted stripe
    decal('stripe.png', (-.80, .700, s * W), (s, 0, 0), (0, 1, 0), .60, .092, 14)
    # tail lamps
    boxy(.03, .20, .082, X1 - .006, .665, s * .455, 'black', .012); boxy(.026, .105, .062, X1 - .018, .70, s * .455, 'tail', .012); boxy(.026, .05, .062, X1 - .018, .612, s * .455, 'amber', .012)
    lathe([(0, .02), (-.01, .018), (-.012, 0)], 'tail', (X1 - .045, .40, s * .40), 'x', 12)
# engine cover with louvres
boxy(.016, .235, .66, X1 - .008, .655, 0, 'paint', .012)
for q in range(5):
    for z in (-.165, .165): boxy(.030, .016, .25, X1 - .020, .735 - q * .038, z, 'paint', .006, rz=.5); boxy(.012, .013, .25, X1 - .017, .717 - q * .038, z, 'soot', .002)
for z in (-.30, .30): lathe([(-.004, .016), (-.020, .015), (-.022, 0)], 'chrome', (X1 - .012, .655, z), 'x', 12)
decal('board.png', (X1 - .0345, .487, 0), (0, 0, 1), (0, 1, 0), .62, .15)
boxy(.02, .165, .65, X1 - .022, .487, 0, 'black', .006)
decal('plate.png', (X1 - .05, .358, 0), (0, 0, 1), (0, 1, 0), .30, .088); boxy(.012, .10, .315, X1 - .045, .358, 0, 'black', .005)
pipe([(X1 + .10, .275, -.60), (X1 - .03, .265, -.52), (X1 - .05, .262, 0), (X1 - .03, .265, .52), (X1 + .10, .275, .60)], .022, 'black', 8, 8)
pipe([(X1 + .25, .24, .26), (X1 + .02, .22, .26), (X1 - .07, .205, .26)], .024, 'steelold', 4, 10); boxy(.30, .20, .42, X1 + .24, .30, 0, 'soot', .04)
# front plate and bumper
decal('plate.png', (.96, .69, 0), (0, 0, -1), (0, 1, 0), .24, .072)
pipe([(.60, .33, -.50), (.80, .325, -.45), (.925, .32, -.28), (.945, .32, -.16)], .017, 'chrome', 6, 8); pipe([(.60, .33, .50), (.80, .325, .45), (.925, .32, .28), (.945, .32, .16)], .017, 'chrome', 6, 8)
# ---- canvas hood ----------------------------------------------------------
prof = cat([(.645, 1.475, 0), (.615, 1.535, 0), (.50, 1.585, 0), (.20, 1.612, 0), (-.20, 1.620, 0), (-.60, 1.605, 0), (-.92, 1.560, 0), (-1.085, 1.455, 0), (-1.155, 1.27, 0), (-1.205, 1.05, 0), (-1.235, .865, 0)], n=10)
plen = [0]
for a, b in zip(prof, prof[1:]): plen.append(plen[-1] + (b - a).length)
def pr(u):
    d = u * plen[-1]
    for i in range(1, len(prof)):
        if d <= plen[i] + 1e-9:
            t = (d - plen[i - 1]) / (plen[i] - plen[i - 1]); p = prof[i - 1].lerp(prof[i], t); g = (prof[min(i + 1, len(prof) - 1)] - prof[max(0, i - 2)]).normalized(); return p, Vector((-g.y, g.x, 0))
    return prof[-1], Vector((1, 0, 0))
bows = [.02, .22, .43, .60]                      # where the frame holds the canvas up
def sag(u): return -.012 * min(1, min(abs(u - b) for b in bows) / .09) ** .8 if u < .62 else 0
def hood(u, v, out=0.0):
    p, inn = pr(u); a = (v * 2 - 1) * math.pi / 2; n = 3.4; c, s = abs(math.cos(a)) ** (2 / n), abs(math.sin(a)) ** (2 / n) * sg(a)
    D = at([(0, .06), (.1, .125), (1, .11)], u); w = at([(0, .485), (.12, .54), (1, .555)], u) + out
    o = out + sag(u) * c + .006 * noise.noise(Vector((u * 9, v * 14, 1))) + .004 * noise.noise(Vector((u * 26, v * 30, 7)))
    q = p + inn * (D * (1 - c) - o); return q.x, q.y, w * s
win = lambda u, v: abs(u - .870) < .062 and abs(v - .5) < .170
surf(hood, 84, 44, 'canvas', skip=win)
surf(lambda u, v: (lambda p: (p[0] * .985, p[1] - .02 if u < .6 else p[1], p[2] * .965))(hood(lerp(.01, .98, u), lerp(.02, .98, v))), 32, 24, 'lining', flip=True, skip=lambda u, v: win(lerp(.01, .98, u), lerp(.02, .98, v)))
edge = {s: [hood(q / 60, 1 if s > 0 else 0, .002) for q in range(61)] for s in (-1, 1)}
for s in (-1, 1):
    pipe(edge[s], .010, 'piping', 2, 6)
    # side curtain of the rear quarter
    E = [p for p in edge[s]]
    def curtain(u, v, s=s):
        y = lerp(.862, 1.0, v); i = 0
        # rear limit follows the hood edge
        yy = lerp(.862, 1.497, v)
        back = min(E, key=lambda p: abs(p[1] - yy) + (5 if p[0] > -.9 else 0)); xb = back[0] + .006; x = lerp(-.475 - .03 * math.sin(v * 3.1), xb - .012, u)
        top = min(E, key=lambda p: abs(p[0] - x) + (5 if p[1] < 1.35 else 0))[1]
        y = lerp(.862, max(1.40, min(1.51, top + .035)), v) if x > -1.02 else yy
        w = .012 * noise.noise(Vector((x * 4 + 3, y * 9 + x * 7, s * 5))) * math.sin(u * 3.14) * math.sin(v * 3.14) * 2 + .004 * math.sin((x * 1.3 + y) * 34) * math.sin(u * 3.14) ** 2 * math.sin(v * 3.14)
        return x, y, s * (.546 + w - .010 * max(bump(u, 1, .12), bump(v, 1, .10)))
    surf(curtain, 30, 30, 'canvas', flip=s > 0); surf(lambda u, v: (lambda p: (p[0], p[1], p[2] * .985))(curtain(u, v)), 10, 10, 'lining', flip=s < 0)
    pipe([curtain(0, q / 12) for q in range(13)], .009, 'piping', 2, 6)
    for q in range(6): lathe([(0, .012), (.006, .011), (.008, 0)] if s > 0 else [(0, .012), (-.006, .011), (-.008, 0)], 'chrome', (lerp(-.52, -1.12, q / 5), .885, s * .556), 'z', 8)
    # posts and rails
    pipe([(-.455, .30, s * .535), (-.455, .90, s * .535), (-.45, 1.30, s * .53), (-.44, 1.53, s * .505)], .017, 'black', 5, 8)
    pipe([(.05, .27, s * .49), (.03, .80, s * .50), (.02, 1.30, s * .505), (.02, 1.55, s * .485)], .015, 'chrome', 5, 8)
    pipe([(.60, 1.50, s * .45), (.20, 1.535, s * .50), (-.20, 1.545, s * .505), (-.60, 1.535, s * .505)], .014, 'black', 5, 6)
for x in (.20, -.20, -.60): pipe([(x, 1.52, -.50), (x, 1.578, -.30), (x, 1.588, 0), (x, 1.578, .30), (x, 1.52, .50)], .011, 'black', 4, 6)
pipe([(-.455, .74, .55), (-.25, .755, .56), (.03, .745, .52)], .014, 'chrome', 5, 8); pipe([(-.455, .60, .55), (-.25, .612, .56), (.03, .605, .52)], .012, 'chrome', 5, 8)
# rear window and the stitching round it
def rear(a, b, out=0.0): p = hood(lerp(.99, .76, b), .5 + a * .5 * .60, out + .004); return p[0], p[1], p[2]
ring(lambda a, b: rear(a, b, .010), (-.62, .62, .20, .84, .26), (-.53, .53, .27, .77, .3), 48, 'piping', .010, 2, .003)
surf(lambda u, v: rear(lerp(0, rrect(u, -.55, .55, .255, .785, .3)[0], v), .52 + (rrect(u, -.55, .55, .255, .785, .3)[1] - .52) * v, .012), 40, 3, 'vinylglass', close=True)
# ---- inside ---------------------------------------------------------------
boxy(.46, .30, .92, -.62, .41, 0, 'plastic', .02); boxy(.47, .12, .98, -.58, .615, 0, 'seat', .045, seg=4)
boxy(.12, .50, .98, -.875, .90, 0, 'seat', .05, rz=.16, seg=4)
for z in (-.33, -.165, 0, .165, .33): pipe([(-.35, .672, z), (-.60, .678, z), (-.80, .676, z)], .0045, 'thread', 2, 4); pipe([(-.79, .72, z), (-.825, .92, z), (-.858, 1.12, z)], .0045, 'thread', 2, 4)
boxy(.34, .06, 1.02, -1.03, .85, 0, 'inner', .01)
boxy(.32, .27, .50, .20, .40, 0, 'black', .025); boxy(.36, .09, .56, .20, .575, 0, 'seat', .04, seg=4); boxy(.055, .20, .56, -.005, .90, 0, 'seat', .025, seg=3, rz=.08)
pipe([(.00, .84, -.50), (-.01, .86, -.2), (-.01, .86, .2), (.00, .84, .50)], .012, 'chrome', 4, 6)
boxy(.17, .035, .90, .775, .955, 0, 'plastic', .015); boxy(.06, .30, .84, .80, .80, 0, 'plastic', .02)
lathe([(-.05, .075), (.0, .078), (.012, .072)], 'black', (.72, 1.00, 0), 'x', 24, tilt=2.7); decal('dial.png', (.690, 1.02, 0), (0, 0, 1), (.42, 1, 0), .125, .125, 2)
boxy(.10, .13, .19, .745, 1.045, .27, 'black', .015); decal('meter.png', (.692, 1.05, .27), (0, 0, 1), (0, 1, 0), .16, .106, 2)
pipe([(.72, .45, 0), (.62, .80, 0), (.565, .985, 0)], .024, 'black', 4, 10); pipe([(.50, .985, -.31), (.555, 1.0, -.16), (.565, .99, 0), (.555, 1.0, .16), (.50, .985, .31)], .014, 'chrome', 5, 8)
for s in (-1, 1): pipe([(.527, .993, s * .235), (.50, .985, s * .31), (.483, .98, s * .35)], .022, 'rubber', 3, 10); pipe([(.55, .985, s * .21), (.585, .965, s * .27), (.55, .955, s * .34)], .006, 'chrome', 4, 6)
# bulb horn, brass
lathe([(0, .012), (.10, .016), (.17, .028), (.215, .062), (.222, .066), (.214, .060), (.16, .022), (.10, .008)], 'brass', (.70, 1.045, .535), 'x', 20); ball(.045, .655, 1.045, .535, 'rubber', sx=1.35, n=14)
# mirrors
for s in (-1, 1):
    pipe([(.77, .985, s * .49), (.79, 1.09, s * .56), (.785, 1.20, s * .635)], .0085, 'chrome', 6, 7); boxy(.045, .165, .115, .79, 1.265, s * .655, 'black', .022, seg=3); boxy(.006, .14, .092, .764, 1.265, s * .655, 'mirror', .003)
# ---- wheel, off to one side ------------------------------------------------
PART = 'wheel'; Q = (4, 1, 0)
lathe([(-.034, .128), (-.045, .135), (-.052, .160), (-.053, .185), (-.047, .212), (-.038, .226), (-.026, .2325), (-.013, .2348), (0, .2352), (.013, .2348), (.026, .2325), (.038, .226), (.047, .212), (.053, .185), (.052, .160), (.045, .135), (.034, .128)], 'tyre', Q, 'z', 44)
for s in (-1, 1): lathe([(s * .040, .136), (s * .046, .131), (s * .040, .122), (s * .020, .112), (s * .012, .085), (s * .026, .062), (s * .034, .050), (s * .034, 0)], 'rim', Q, 'z', 32)
for q in range(8): a = q / 8 * math.tau; [lathe([(s * .014, .0125), (s * .0165, .012), (s * .0165, 0)], 'soot', (Q[0] + math.cos(a) * .092, Q[1] + math.sin(a) * .092, 0), 'z', 8) for s in (-1, 1)]
for q in range(4): a = q / 4 * math.tau + .3; [lathe([(s * .033, .0095), (s * .044, .009), (s * .046, 0)], 'chrome', (Q[0] + math.cos(a) * .034, Q[1] + math.sin(a) * .034, 0), 'z', 6) for s in (-1, 1)]
for s in (-1, 1): lathe([(s * .033, .019), (s * .052, .017), (s * .056, 0)], 'red', Q, 'z', 14)
lay()
print('parts', len(parts))
