# Seven invented people, shaped as distance fields: x to their left, y up, z the way they face, in metres.
import numpy as np, math
from skimage.measure import marching_cubes
src = open('model.py').read(); exec(src[:src.index('# ---- front cowl')])
exec(open('stuff.py').read())
A = np.array
rng = np.random.default_rng(7)
WAVES = [(rng.normal(size=3), rng.uniform(0, 6.28)) for _ in range(14)]
def fuzz(P, f, squash=(1, 1, 1)):
    """Soft noise from a few crossing waves, about -1 to 1."""
    Q = P * A(squash) * f; o = 0
    for i, (d, ph) in enumerate(WAVES):
        k = 1 + i * .22; o = o + np.sin((Q @ (d / np.linalg.norm(d))) * k + ph + 1.3 * np.sin((Q @ np.roll(d, 1)) * .6 + i)) / k ** .8
    return o / 4.2
def folds(P, f, squash=(1, 1, 1)): return 1 - 2 * np.abs(fuzz(P, f, squash)) ** .75      # ridges, like creased cloth
def cone(P, a, b, r1, r2):
    a, b = A(a, float), A(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)
def egg(P, c, r): r = A(r, float); q = (P - A(c, float)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * k / np.maximum(1e-6, np.linalg.norm(q / r, axis=-1))
def U(k, *d):
    o = d[0]
    for e in d[1:]: h = np.maximum(k - np.abs(o - e), 0) / k; o = np.minimum(o, e) - h * h * k / 4
    return o
def cut(k, a, b): return -U(k, -a, b)           # take b away from a
def along(pts, P): # distance to a bent limb: [(point, radius)...]
    return U(.03, *[cone(P, a, b, ra, rb) for (a, ra), (b, rb) in zip(pts, pts[1:])])
def grid(f, lo, hi, step):
    ax = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1); out = np.empty(P.shape[:3], 'f4')
    for i in range(0, len(ax[0]), 24): out[i:i + 24] = f(P[i:i + 24])
    v, t, *_ = marching_cubes(out, 0, spacing=(step,) * 3); return v + A(lo), t
HI = []         # (mesh object, person, part)
def make(f, lo, hi, step, mat, tone=None, who='', part='body', frame=None, origin=(0, 0, 0), keep=.02):
    v, t = grid(f, lo, hi, step)
    if mat == 'skin' and not callable(tone): tone = paintby([], tone)
    col = tone(v) if callable(tone) else np.tile(A(rgb(tone)[:3]), (len(v), 1)) if tone else None
    if mat == 'skin': col = np.minimum(1, col * A((1.30, 1.28, 1.24)))       # the evening light eats dark tones
    if frame is not None: v = frame(v)
    me = bpy.data.meshes.new(who + mat); w = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); me.from_pydata(w.tolist(), [], t.tolist()); me.update()
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([col, np.ones((len(v), 1))], 1).astype('f4').ravel())
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(who + mat, me); scene.collection.objects.link(o); o['mat'] = mat; o['who'] = who; o['part'] = part; o['keep'] = keep; HI.append(o); return o
def paintby(rules, base):
    def f(v):
        c = np.tile(A(rgb(base)[:3]), (len(v), 1))
        for test, tone in rules: c[test(v)] = A(rgb(tone)[:3])
        return c
    return f
STUFF.update({'skin': ('col', .50, 0, 0, 0, '#7a4a2c', 'pores'), 'cloth': ('col', .86, 0, .55, 0, '#888888', 'thread'), 'silk': ('col', .46, 0, .35, 0, '#888888', 'thread'), 'hair': ('col', .48, 0, 0, 0, '#333333', 'strands'), 'eye': ('col', .12, 0, 0, 0, '#ffffff', ''), 'hard': ('col', .4, 0, .3, .2, '#888888', ''), 'fur': ('col', .8, 0, .4, 0, '#888888', 'strands')})

# ---- a head --------------------------------------------------------------
def head(who, *a, **k):
    n = len(HI); head_(who, *a, **k)
    for o in HI[n:]: o['share'] = 1.9
def head_(who, at, skin, hair='#120d0a', style='short', moustache=0, glasses=0, old=0, child=0, woman=0, look=0, frame=None, scale=1.0, part='body'):
    C = A(at, float); ca, sa = math.cos(look), math.sin(look)
    def world(v): v = v * scale; v = np.stack([v[:, 0], v[:, 1] * ca - v[:, 2] * sa, v[:, 1] * sa + v[:, 2] * ca], 1) + C; return frame(v) if frame else v
    j = -.012 * child - .006 * woman
    def skull(P): return U(.045, egg(P, (0, .034, -.014), (.0755, .089, .093)), egg(P, (0, -.028, .020), (.057 + j * .4, .073, .066)))
    def face(P):
        m = P * A((1, 1, 1)); X = np.abs(P[..., 0]); S = np.stack([X, P[..., 1], P[..., 2]], -1)
        d = skull(P); d = U(.024, d, egg(P, (0, -.090 - j, .060 + j), (.022, .016, .018))); d = U(.030, d, egg(S, (.040, -.018, .054), (.021, .020, .020)))
        if old: d = d + .0016 * np.maximum(0, folds(P, 90, (.5, 1.6, .5))) * np.clip((P[..., 2] - .03) / .04, 0, 1)
        d = U(.018, d, cone(S, (.012, .031, .083), (.046, .029, .066), .0085, .007)); d = cut(.016, d, egg(S, (.0315, .009, .094), (.019, .0125, .017)))
        d = U(.013, d, cone(P, (0, .022, .085), (0, -.020, .103), .0070, .0118 + .002 * (not woman and not child))); d = U(.008, d, egg(S, (.0118, -.0235, .092), (.0082, .0075, .0105))); d = cut(.003, d, egg(S, (.0062, -.0315, .0985), (.0036, .0035, .006)))
        sm = .0085
        lip = U(.008, cone(S, (0, -.0500, .0850), (.0290, -.0530 + sm, .0700), .0042 + .0008 * woman, .0020), cone(S, (0, -.0595, .0835), (.0265, -.0548 + sm, .0700), .0056, .0022)); d = U(.008, d, lip); d = cut(.0025, d, cone(S, (0, -.0548, .0905), (.0310, -.0535 + sm, .0745), .0013, .0011))
        d = U(.006, d, np.maximum(egg(S, (.0315, .0085, .0735), (.0165, .0152, .0150)), -egg(S, (.0315, .0074, .0900), (.0126, .0049, .020))))
        ear = cut(.004, egg(S, (.0785, .000, -.010), (.0085, .0300, .0190)), egg(S, (.0875, .004, -.007), (.005, .019, .011))); d = U(.008, d, ear)
        return U(.035, d, cone(P, (0, -.055, -.018), (0, -.175, -.030), .050 - .008 * woman - .012 * child, .054 - .008 * woman - .012 * child))
    S2 = A(rgb(skin)[:3]) * 1.0
    def tone(v):
        X = np.abs(v[:, 0]); c = np.tile(S2, (len(v), 1)); mix = lambda w, t: c * (1 - w[:, None]) + A(rgb(t)[:3]) * w[:, None]
        blob = lambda p, r: np.exp(-(np.linalg.norm((np.stack([X, v[:, 1], v[:, 2]], 1) - A(p)) / A(r), axis=1)) ** 2)
        warm = blob((.046, -.022, .066), (.020, .018, .03)) * .28 + blob((0, -.022, .104), (.014, .012, .02)) * .22 + blob((.082, 0, -.01), (.02, .03, .03)) * .2; c = mix(warm, '#94452f')
        lipm = np.clip(1.2 - np.abs((v[:, 1] + .0555 - 6 * X ** 2) / .0105), 0, 1) * (X < .027) * (v[:, 2] > .074) * (v[:, 1] < -.044); c = mix(np.clip(lipm, 0, 1) * (.6 if woman else .3), '#a8443c' if woman else '#8f4c3c')
        sock = blob((.0315, .010, .083), (.021, .013, .02)) * .16; c = mix(sock, '#3a1d12')
        if not woman and not child: c = mix(np.clip(blob((0, -.075, .06), (.06, .035, .05)), 0, 1) * .16, '#2a2422' if not old else '#d8d2c8')
        if woman: c = mix(((np.hypot(v[:, 0], v[:, 1] - .040) < .0062) & (v[:, 2] > .07)).astype(float), '#c4122e')
        return c
    make(face, (-.10, -.20, -.12), (.10, .135, .125), .0021, 'skin', tone, who, part, world, keep=.052)
    for s in (-1, 1):
        def etone(v, s=s):
            r = np.hypot(v[:, 0] - s * .0308, v[:, 1] - .0080); c = np.tile(A(rgb('#d8cec2')[:3]), (len(v), 1)); c[r < .0074] = rgb('#3a1c0e')[:3]; c[r < .0032] = (.003, .002, .002); c[np.hypot(v[:, 0] - s * .0305 + .0022, v[:, 1] - .0110) < .0012] = (1, 1, 1); return c
        make(lambda P, s=s: egg(P, (s * .0315, .0085, .0722), (.0142, .0142, .0142)), (s * .0315 - .017, -.009, .055), (s * .0315 + .017, .026, .090), .0014, 'eye', etone, who, part, world, keep=.10)
    H = hair; g = '#d9d3c8' if old else H
    # brows, and a moustache where there is one
    brow = lambda P: (lambda S: cone(S, (.014, .0315, .0920), (.034, .0385, .0850), .0042, .0040) if True else 0)(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1))
    brows = lambda P: (lambda S: U(.004, cone(S, (.0145, .0345, .0885), (.034, .0385, .0800), .0030 - .0003 * woman, .0032 - .0003 * woman), cone(S, (.034, .0385, .0800), (.050, .0315, .0640), .0032 - .0003 * woman, .0014)) + .0008 * folds(P, 260, (1.5, .5, 1)))(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1))
    make(brows, (-.06, .018, .05), (.06, .05, .105), .0016, 'hair', g, who, part, world, keep=.05)
    if moustache:
        m = lambda P: (lambda S: U(.006, cone(S, (.003, -.0385, .0985), (.018, -.0430, .0900), .0062, .0060), cone(S, (.018, -.0430, .0900), (.0315, -.0445 + .004 * moustache, .0735), .0060, .0020)) + .0010 * folds(P, 300, (1.4, .4, 1)))(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1))
        make(m, (-.045, -.06, .06), (.045, -.02, .115), .0016, 'hair', g, who, part, world, keep=.06)
    def cap(P, th=.010, lift=0.0):
        z = P[..., 2]; X = np.abs(P[..., 0]); line = np.interp(z, [-.12, -.04, -.012, .012, .035, .075], [-.080, -.066, -.012, .014, .046, .079 if not woman else .070]) + lift - .10 * np.maximum(0, X - .055) * (z > .02) * 0 + .004 * fuzz(P, 60) + (.014 * np.exp(-(X / .012) ** 2) * (z > .03) if woman else 0)
        return U(.004, skull(P)) - th - .0022 * folds(P, 95, (1, .25, .7)), line - P[..., 1]
    if style in ('short', 'cap', 'bun', 'plait'):
        th = {'short': .012, 'cap': .009, 'bun': .010, 'plait': .011}[style]
        def hr(P):
            d, l = cap(P, th); d = -U(.010, -d, -l); d = cut(.004, d, cone(P, (0, .10, .09), (0, .145, -.03), .0035, .0035)) if woman else d; d = cut(.004, d, egg(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), (.082, 0, -.004), (.014, .030, .020)))
            if style == 'short': d = U(.012, d, egg(P, (.014, .112, .036), (.058, .021, .052)) - .0032 * folds(P, 70, (1, .3, .35)))
            if style in ('bun', 'plait'): d = U(.010, d, egg(P, (0, .012, -.122), (.040, .040, .032)) - .002 * folds(P, 110))
            return d
        make(hr, (-.105, -.10, -.165), (.105, .145, .115), .0032, 'hair', H, who, part, world, keep=.045)
    if style == 'bald':
        make(lambda P: (lambda q: np.maximum(np.maximum(q[0], q[1]), P[..., 1] - .030 - .02 * (P[..., 2] < -.05)))(cap(P, .0055)), (-.105, -.10, -.135), (.105, .08, .05), .0026, 'hair', '#e2dccf', who, part, world, keep=.05)
    if style in ('bun', 'plait'):
        for q in range(9):
            t = (q / 8) * math.pi; c = (math.cos(t) * .046, .016 + math.sin(t) * .044, -.132); make(lambda P, c=c, q=q: egg(P, c, (.0125,) * 3) - .003 * np.sin(P[..., 0] * 700 + q) * np.sin(P[..., 1] * 700), tuple(x - .02 for x in c), tuple(x + .02 for x in c), .0026, 'cloth', '#fff4dc' if q % 3 else '#ff8a12', who, part, world, keep=.06)
    if style == 'plait':
        def pl(P): return U(.010, *[egg(P, (.010 * (-1) ** q, -.045 - q * .032, -.128 - .004 * math.sin(q)), (.020 - q * .001, .022, .016)) for q in range(8)])
        make(pl, (-.04, -.31, -.16), (.04, -.01, -.10), .0032, 'hair', H, who, part, world, keep=.06); make(lambda P: U(.006, egg(P, (.018, -.292, -.128), (.018, .011, .009)), egg(P, (-.018, -.292, -.128), (.018, .011, .009))), (-.04, -.31, -.145), (.04, -.27, -.11), .003, 'cloth', '#e8326a', who, part, world, keep=.1)
    if style == 'cap':
        def cp(P): d, l = cap(P, .0145, .012); d = np.maximum(d, l); br = np.maximum(np.abs(P[..., 1] - .062 + .20 * np.maximum(0, P[..., 2] - .08) + 3.2 * P[..., 0] ** 2) - .0028, egg(P * A((1, 0, 1)), (0, 0, .085), (.072, 1, .070))); return U(.006, d, np.maximum(br, .05 - P[..., 2]))
        make(cp, (-.105, -.02, -.13), (.105, .145, .175), .0030, 'cloth', '#c8203f', who, part, world, keep=.05)
    if glasses:
        def gl(P): S = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); r = np.hypot(S[..., 0] - .032, S[..., 1] - .008); ringd = np.hypot(r - .0205, S[..., 2] - .1015) - .0017; return np.minimum(np.minimum(ringd, cone(P, (-.0125, .012, .1035), (.0125, .012, .1035), .0016, .0016)), cone(S, (.0525, .012, .1000), (.082, .012, -.005), .0016, .0016))
        make(gl, (-.092, -.02, -.012), (.092, .04, .11), .0013, 'hard', '#1c1512', who, part, world, keep=.06)

# ---- limbs ----------------------------------------------------------------
def hand(P, wrist, tip, side, open_=1.0, flat=(0, 0, 1)):
    """A palm, four fingers and a thumb; `flat` is the way the palm faces."""
    w, t, n = A(wrist, float), A(tip, float), A(flat, float); d = t - w; L = np.linalg.norm(d); d /= L; n = n - d * (n @ d); n /= np.linalg.norm(n); a = np.cross(d, n) * side
    Q = P - w; q = np.stack([Q @ a, Q @ d, Q @ n], -1) / L * .18
    palm = U(.012, egg(q, (0, .052, 0), (.036, .048, .0135)), cone(q, (0, -.01, 0), (0, .03, 0), .025, .024))
    fi = [U(.004, cone(q, (x, .085, 0), (x * 1.18, .085 + l * .55, .012 * (1 - open_) + .003), .0088, .0080), cone(q, (x * 1.18, .085 + l * .55, .012 * (1 - open_) + .003), (x * 1.25, .085 + l * (.62 + .38 * open_), .042 * (1 - open_) + .005), .0080, .0062)) for x, l in ((-.026, .066), (-.009, .080), (.009, .076), (.025, .058))]
    th = U(.006, cone(q, (-.030, .030, .004), (-.052, .066, .012), .0110, .0092), cone(q, (-.052, .066, .012), (-.055, .095, .016), .0092, .0072)); return U(.010, U(.005, palm, *fi), th) * L / .18
def fist(P, c, axis, back):
    """A closed hand round a bar."""
    c, u, b = A(c, float), A(axis, float), A(back, float); u /= np.linalg.norm(u); b = b - u * (b @ u); b /= np.linalg.norm(b); n = np.cross(u, b); Q = P - c; q = np.stack([Q @ u, Q @ b, Q @ n], -1)
    out = [egg(q, (0, .034, 0), (.045, .032, .036))]
    for i in range(4):
        x = -.031 + i * .0205; pts = [(math.cos(t) * .030, math.sin(t) * .030) for t in (.9, .1, -.9, -1.9, -2.7)]; out.append(U(.004, *[cone(q, (x, a1, a2), (x, b1, b2), .0112, .0106) for (a1, a2), (b1, b2) in zip(pts, pts[1:])]))
    return U(.010, *out, cone(q, (-.040, .02, -.018), (-.012, -.022, -.030), .0105, .0085))
def dress(who, o):
    """Someone standing. o: colours and build."""
    k = o.get('w', 1.0); fr = lambda v: v * o['tall']; belly = o.get('belly', 0); sk = o['skin']; low = o['low']; W = .150 * k; fem = o.get('woman', 0)
    chest = lambda P, e=0.0: U(.07, egg(P, (0, 1.285, -.005), (.158 * k + e, .165, .100 + e)), egg(P, (0, 1.08, .008 + belly * .5), (.138 * k + e, .16, .098 + belly + e)), egg(P, (0, .945, 0), (.150 * k + e, .11, .108 + e)), cone(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), (.04, 1.425, -.020), (W, 1.380, -.012), .046 + e, .048 + e), *([egg(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), (.066, 1.235, .075), (.062, .062, .055))] if fem else []))
    S = lambda P: np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
    sh, el, wr, fg = (-W - .012, 1.370, -.01), (-W - .068, 1.115, -.030), (-W - .060, .880, .045), (-W - .052, .725, .085)
    if o.get('bent'): el, wr, fg = (-W - .075, 1.12, -.03), (-W - .02, 1.045, .195), (-W + .03, 1.055, .355)
    # shirt or blouse
    hem = o.get('hem', .86); fold = lambda P: .0040 * folds(P, 15, (1, .55, 1)) + .0028 * folds(P, 30, (1.2, .5, 1.2)) + .006 * np.exp(-((P[..., 1] - 1.0) / .05) ** 2) * folds(P, 26, (.4, 2.2, .4))
    def shirt(P):
        d = chest(P, .008) - .012 * np.clip((1.02 - P[..., 1]) / .16, 0, 1); sl = along([(sh, .056), (tuple(A(sh) + (A(el) - A(sh)) * .62), .061)], P); sl = np.maximum(sl, ((P - (A(sh) + (A(el) - A(sh)) * .60)) @ (A(el) - A(sh))) / .28)
        d = U(.035, d, sl, egg(P, (W + .008, 1.370, -.01), (.059, .060, .058))) - fold(P); d = np.maximum(d, hem - P[..., 1]); nk = egg(P, (0, 1.47, .045), (.052, .085, .075)); d = cut(.010, d, nk)
        col = np.abs(cone(P, (0, 1.430, -.018), (0, 1.468, -.026), .062, .055)) - .006; col = np.maximum(np.maximum(col, P[..., 1] - 1.470), 1.425 - P[..., 1] + .35 * np.maximum(0, P[..., 2])); return d if fem else U(.008, d, cut(.008, col, egg(P, (0, 1.45, .075), (.034, .06, .06))))
    btn = [(lambda v, y=y: (np.hypot(v[:, 0], v[:, 1] - y) < .0085) & (v[:, 2] > .05), '#efe6d6') for y in (1.33, 1.23, 1.13, 1.03, .93)] if o.get('buttons') else []
    make(shirt, (-.34, hem - .02, -.21), (.27, 1.50, .24), .0058, 'silk' if fem else 'cloth', paintby((o.get('print') or []) + ([(lambda v: np.abs(v[:, 0]) < .0022, o.get('seam', '#000000'))] if o.get('buttons') else []) + btn, o['top']), who, 'body', fr, keep=.028)
    # the arm that stays down
    make(lambda P: U(.012, along([(sh, .046 * k), (el, .037 * k), (wr, .026 * k)], P), hand(P, wr, fg, -1, .55 if not o.get('bent') else .25, (0, 0, -1) if not o.get('bent') else (1, 0, .2))), (-.36, .70, -.11), (-.06, 1.44, .39), .0046, 'skin', sk, who, 'body', fr, keep=.040)
    # the arm that waves, hung from its shoulder
    e2, w2, f2 = (.052, -.265, -.022), (.060, -.500, .040), (.062, -.672, .066); fa = lambda v: v * o['tall']
    make(lambda P: U(.012, along([((0, 0, 0), .046 * k), (e2, .037 * k), (w2, .026 * k)], P), hand(P, w2, f2, 1, .97, (0, 0, 1))), (-.07, -.71, -.09), (.15, .07, .13), .0046, 'skin', sk, who, 'arm', fa, keep=.045)
    make(lambda P: np.maximum(cone(P, (0, .004, 0), tuple(A(e2) * .66), .055, .061) - .0035 * folds(P, 26, (1.4, .6, 1.4)), (P @ (A(e2) / np.linalg.norm(A(e2)))) - .168), (-.08, -.20, -.10), (.13, .08, .09), .005, 'silk' if fem else 'cloth', o['top'], who, 'arm', fa, keep=.05)
    o['shoulder'] = [(W + .012) * o['tall'], 1.370 * o['tall'], -.01 * o['tall']]
    # below the waist
    if low in ('veshti', 'saree'):
        def wrap(P):
            y = P[..., 1]; a = np.arctan2(P[..., 0], P[..., 2]); t = np.clip((1.0 - y) / .93, 0, 1); rx, rz = .150 * k + .035 * t + .012, .112 + .040 * t + .010
            pl = np.cos(a * 15 + 2.2 * np.sin(y * 5) + 1.4 * fuzz(P, 5)) * (.0035 + .0125 * t) * (.45 + .55 * np.exp(-(a / .9) ** 2)); r = np.hypot(P[..., 0] / rx, P[..., 2] / rz); d = (r - 1) * .135 - pl - .003 * folds(P, 14, (.8, .5, .8))
            fl = np.abs(P[..., 0] - .03 - .05 * t) - .055; d = np.minimum(d, np.maximum((r - 1.055) * .135 - pl * .8, fl)); return np.maximum(np.maximum(d, y - 1.0), .055 + .01 * np.cos(a * 3) - y)
        make(wrap, (-.25, .03, -.21), (.25, 1.02, .23), .0062, 'silk' if low == 'saree' else 'cloth', paintby(o.get('lowprint') or [], o['lowtone']), who, 'body', fr, keep=.026)
    else:
        leg = lambda P, a, b: along([((.085 * k, .92, 0), .092), ((.088 * k, .50, .012), .062), ((.088 * k, .09, -.012), .050)], S(P))
        if low == 'trousers': make(lambda P: np.maximum(np.maximum(U(.05, leg(P, 0, 0) - .006, egg(P, (0, .93, 0), (.150 * k, .10, .108))) - .0045 * folds(P, 20, (1, .5, 1)) - .005 * np.exp(-((P[..., 1] - .5) / .07) ** 2) * folds(P, 34, (.5, 2, .5)) - .006 * np.exp(-((P[..., 1] - .12) / .06) ** 2) * folds(P, 34, (.4, 2.4, .4)), P[..., 1] - .97), np.maximum(.055 - P[..., 1], -cone(S(P), (.088 * k, .0, -.012), (.088 * k, .15, -.012), .038, .038))), (-.24, .04, -.15), (.24, .99, .16), .0062, 'cloth', o['lowtone'], who, 'body', fr, keep=.05)
        else:
            make(lambda P: along([((.085 * k, .80, 0), .066), ((.085 * k, .50, .010), .046), ((.085 * k, .30, -.012), .043), ((.085 * k, .08, -.012), .030)], S(P)), (-.17, .06, -.09), (.17, .84, .09), .006, 'skin', sk, who, 'body', fr, keep=.035)
            if low == 'shorts': make(lambda P: np.maximum(np.maximum(U(.04, cone(S(P), (.075, .92, 0), (.095, .56, .006), .092, .098), egg(P, (0, .92, 0), (.150 * k, .10, .108))) - .004 * folds(P, 20, (1, .6, 1)), P[..., 1] - .97), .575 - P[..., 1]), (-.24, .55, -.15), (.24, .99, .16), .006, 'cloth', o['lowtone'], who, 'body', fr, keep=.035)
            else:
                def sk_(P): y = P[..., 1]; a = np.arctan2(P[..., 0], P[..., 2]); t = np.clip((.97 - y) / .47, 0, 1); return np.maximum(np.maximum((np.hypot(P[..., 0] / (.148 * k + .10 * t), P[..., 2] / (.108 + .10 * t)) - 1) * (.13 + .06 * t) - np.cos(a * 16) * .012 * (.3 + t), y - .97), .50 - y)
                make(sk_, (-.29, .48, -.25), (.29, .99, .25), .006, 'cloth', o['lowtone'], who, 'body', fr, keep=.035)
    # feet
    shoe = o.get('shoe'); make(lambda P: U(.02, egg(S(P), (.092 * k, .038, .045), (.042, .034, .115)), cone(S(P), (.088 * k, .10, -.012), (.090 * k, .045, -.03), .036, .040)) if shoe else U(.012, egg(S(P), (.092 * k, .034, .030), (.036, .026, .090)), cone(S(P), (.088 * k, .10, -.012), (.090 * k, .040, -.03), .031, .034), *[egg(S(P), (.066 * k + i * .0155, .020, .118 - i * i * .0035), (.0095, .011, .022)) for i in range(5)]), (-.16, 0, -.09), (.16, .12, .17), .005, 'hard' if shoe else 'skin', shoe or sk, who, 'body', fr, keep=.045)
    if not shoe: make(lambda P: np.minimum(np.maximum(np.abs(P[..., 1] - .006) - .006, egg(S(P) * A((1, 0, 1)), (.092 * k, 0, .030), (.044, 1, .112))), cone(S(P), (.062 * k, .030, .062), (.126 * k, .030, .055), .0085, .0085)), (-.17, -.004, -.10), (.17, .06, .16), .005, 'hard', '#3a2114', who, 'body', fr, keep=.045)
    head(who, (0, 1.572 * o['tall'], .010 * o['tall']), sk, frame=None, scale=o['tall'] * o.get('headsize', 1), **o['head'])
def prop(mesh_parts, who, part='body', tone=None):
    """Turn helper-made parts (our axes: x, y, z) into this person's things."""
    for q in mesh_parts:
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); o = bpy.data.objects.new('prop', me); o.matrix_world = q.matrix_world.copy(); scene.collection.objects.link(o); o['mat'] = q['mat']; o['who'] = who; o['part'] = part; o['keep'] = 1.0; HI.append(o); bpy.data.objects.remove(q)
def since(n): out = parts[n:]; del parts[n:]; return out
