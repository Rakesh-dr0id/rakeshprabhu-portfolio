exec(open('people.py').read())
import sys, time
T0 = time.time(); ONLY = None
band = lambda t, c: (t, c)
CAST = {
 'amma': dict(skin='#8a5230', top='#b3123f', low='saree', lowtone='#0c7a5e', woman=1, w=.92, belly=.012, hem=1.09, tall=.735, lowprint=[(lambda v: v[:, 1] < .15, '#e0a020'), (lambda v: (v[:, 1] > .158) & (v[:, 1] < .172), '#b3123f')], head=dict(style='bun', woman=1)),
 'thatha': dict(skin='#7a462a', top='#f4eee0', low='veshti', lowtone='#f6f0e2', w=.95, tall=.745, hem=.88, buttons=1, seam='#b8b0a0', lowprint=[(lambda v: v[:, 1] < .105, '#14733f'), (lambda v: (v[:, 1] > .112) & (v[:, 1] < .122), '#d8a020')], head=dict(style='bald', moustache=.6, glasses=1, old=1)),
 'anna': dict(skin='#8f5836', top='#2f86b8', low='veshti', lowtone='#7a2447', belly=.045, w=1.06, tall=.765, buttons=1, seam='#1c5c82', bent=1, lowprint=[(lambda v: (np.abs((v[:, 1] * 9) % 1 - .5) < .07) | (np.abs((np.arctan2(v[:, 0], v[:, 2]) * 3.2) % 1 - .5) < .07), '#e0b84a')], head=dict(style='short', moustache=1.4)),
 'thambi': dict(skin='#8a5230', top='#f2ede2', low='shorts', lowtone='#1f3270', w=.84, tall=.585, headsize=1.24, buttons=1, seam='#c4bcac', shoe='#17151a', head=dict(style='short', child=1)),
 'papa': dict(skin='#96603c', top='#f2ede2', low='skirt', lowtone='#1f3270', w=.80, tall=.565, headsize=1.26, buttons=1, seam='#c4bcac', shoe='#17151a', head=dict(style='plait', child=1, woman=1)),
 'machan': dict(skin='#a26c46', top='#5b4396', low='trousers', lowtone='#27324e', w=1.0, tall=.78, buttons=1, seam='#3c2c68', bent=1, shoe='#d8d4cc', print=[(lambda v: (np.abs((v[:, 1] * 11) % 1 - .5) < .05) | (np.abs((v[:, 0] * 11) % 1 - .5) < .05), '#8a74c4')], head=dict(style='cap')),
}
def person(who):
    o = CAST[who]; T = o['tall']; dress(who, o); n = len(parts)
    if who == 'amma':
        # the end of the saree: over one shoulder, across the front, and down the back
        W = .150 * .92
        def pallu(P):
            x, y, z = P[..., 0], P[..., 1], P[..., 2]; body = U(.07, egg(P, (0, 1.285, -.005), (.158 * .92 + .02, .175, .122)), egg(P, (0, 1.08, .012), (.158, .16, .124)), egg(P, (0, .955, 0), (.168, .11, .130)), egg(P, (-.066 * 0 + .066, 1.235, .075), (.066, .066, .062)), egg(P, (-.066, 1.235, .075), (.066, .066, .062)), cone(P, (.05, 1.418, -.018), (W, 1.380, -.012), .060, .062), cone(P, (-.05, 1.418, -.018), (-W, 1.380, -.012), .060, .062))
            front = z > -.02; c = np.where(front, (x + W * .72) - (1.42 - y) * .62, (x + W * .72) - (1.42 - y) * .10); wide = np.where(front, .085 + (1.42 - y) * .16, .10); f = .006 * np.cos(c * 105 + 2 * fuzz(P, 8)) + .003 * folds(P, 24)
            shell = np.maximum(body - .004 - f, -(body + .012)); return np.maximum(np.maximum(shell, np.abs(c) - wide), np.where(front, .93, .62) - y)
        def back(P): x, y, z = P[..., 0], P[..., 1], P[..., 2]; return np.maximum(np.maximum(np.abs(z + .128 + .02 * np.cos(x * 60) + (1.1 - y) * .03) - .006, np.abs(x + W * .72) - .10), np.maximum(y - 1.30, .60 - y))
        tone = lambda v: np.where((np.abs(np.abs(np.where(v[:, 2] > -.02, (v[:, 0] + W * .72) - (1.42 - v[:, 1]) * .62, (v[:, 0] + W * .72) - (1.42 - v[:, 1]) * .10)) - np.where(v[:, 2] > -.02, .085 + (1.42 - v[:, 1]) * .16, .10)) < .022)[:, None], A(rgb('#e0a020')[:3]), A(rgb('#118a6a')[:3]))
        make(lambda P: U(.02, pallu(P), back(P)), (-.32, .58, -.20), (.30, 1.51, .20), .0055, 'silk', tone, who, 'body', lambda v: v * T, keep=.035)
        lathe([(0, 0), (0, .05), (.02, .085), (.06, .112), (.11, .112), (.155, .07), (.175, .045), (.195, .045), (.215, .072), (.222, .070), (.20, .038), (.17, .034)], 'brass', (-.245 * T, .90 * T, .055 * T), 'y', 22)
    if who == 'thatha':
        def towel(P): W = .150 * .95; X = P[..., 0] + W * .62; line = np.where(P[..., 2] > 0, np.interp(P[..., 1], [1.0, 1.25, 1.40, 1.46], [.128, .118, .080, .02]), -np.interp(P[..., 1], [1.0, 1.25, 1.40, 1.46], [.125, .125, .090, .02])); d = np.abs(P[..., 2] - line) - .010 - .004 * np.cos(X * 120); top = cone(P, (-W * .62, 1.452, -.06), (-W * .62, 1.455, .04), .018, .018); return U(.02, np.maximum(np.maximum(d, np.abs(X) - .052), np.maximum(P[..., 1] - 1.455, 1.02 - P[..., 1])), np.maximum(top, np.abs(X) - .052))
        make(towel, (-.20, 1.0, -.17), (-.03, 1.49, .17), .005, 'cloth', paintby([(lambda v: v[:, 1] < 1.055, '#fff0d0')], '#e2601a'), who, 'body', lambda v: v * T, keep=.05)
        h = A((-.194, .745, .078)) * T; pipe([(h[0], .0, h[2] + .10), (h[0], h[1] * .6, h[2] + .035), (h[0], h[1] + .01, h[2]), (h[0], h[1] + .05, h[2] - .02)], .0105, 'steelold', 4, 7)
    if who == 'anna': lathe([(0, 0), (0, .026), (.075, .033), (.078, .036), (.074, .030)], 'chrome', ((-.150 * 1.06 + .035) * T, 1.045 * T, .33 * T), 'y', 16)
    if who == 'machan': boxy(.075 * T, .155 * T, .010 * T, (-.150 + .035) * T, 1.115 * T, .335 * T, 'black', .003, rx=.5)
    if who == 'thambi': boxy(.27 * T, .36 * T, .13 * T, 0, 1.21 * T, -.165 * T, 'red', .05 * T, seg=4); boxy(.20 * T, .16 * T, .05 * T, 0, 1.12 * T, -.245 * T, 'red', .03 * T, seg=3); [pipe([(s * .095 * T, 1.40 * T, -.10 * T), (s * .10 * T, 1.455 * T, -.01 * T), (s * .105 * T, 1.33 * T, .098 * T), (s * .13 * T, 1.12 * T, .07 * T), (s * .13 * T, 1.05 * T, -.09 * T)], .016 * T, 'red', 5, 6) for s in (-1, 1)]
    prop(since(n), who)
    if who == 'papa':
        n = len(parts); c = (.062 * T, -.66 * T, .10 * T); pipe([(c[0], c[1] + .10, c[2] - .02), (c[0], c[1] - .20, c[2] + .02)], .006, 'chrome', 2, 6)
        for q in range(4):
            a = q * math.pi / 2 + .4; boxy(.10, .05, .006, c[0] + math.cos(a) * .058, c[1] - .20 + math.sin(a) * .058, c[2] + .034, ('red', 'brass', 'paint', 'mirror')[q], .002, rz=a, ry=.25)
        prop(since(n), who, 'arm')
def driver():
    who = 'driver'; sk = '#875639'; K = .93; O = A((.205, 0, 0))          # seat, in the auto's own units
    fr = lambda v: np.stack([v[:, 2] * K + O[0], v[:, 1] * K, -v[:, 0] * K], 1)      # he faces +x in the auto
    S = lambda P: np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); lean = .055
    H = .735; sh = (.166, H + .478, .045); el = (.268, H + .265, .125); wr = (.318, H + .318, .262); gr = (.335, 1.066, .312)
    chest = lambda P, e=0.0: U(.07, egg(P, (0, H + .375, .030), (.160 + e, .170, .102 + e)), egg(P, (0, H + .175, .022), (.146 + e, .15, .118 + e)), egg(P, (0, H + .03, 0), (.155 + e, .10, .115 + e)), cone(S(P), (.04, H + .522, .028), (.158, H + .482, .038), .047 + e, .050 + e))
    def shirt(P):
        d = chest(P, .010); m = tuple(A(sh) + (A(el) - A(sh)) * .72); sl = np.maximum(cone(S(P), sh, m, .056, .064), ((S(P) - A(m)) @ (A(el) - A(sh))) / .25)
        d = U(.032, d, sl) - .0042 * folds(P, 16, (1, .6, 1)) - .0030 * folds(P, 34, (1.2, .6, 1.2)) - .007 * np.exp(-((P[..., 1] - H - .11) / .05) ** 2) * folds(P, 28, (.4, 2.2, .4)) - .004 * np.exp(-((np.linalg.norm(S(P) - A((.15, H + .40, .06)), axis=-1)) / .07) ** 2) * folds(P, 45)
        d = np.maximum(d, H - .035 - P[..., 1]); d = cut(.010, d, egg(P, (0, H + .575, .092), (.050, .085, .075))); d = U(.004, d, np.maximum(np.abs(egg(P, (.082, H + .375, .118), (.040, .043, .04))) - .003, -1), 1e3 * np.ones(P.shape[:-1])) if False else d
        pocket = np.maximum(np.maximum(np.abs(P[..., 0] - .078) - .040, np.abs(P[..., 1] - H - .372) - .046), chest(P, .0165)); d = np.where(P[..., 2] > 0, U(.003, d, pocket), d)
        col = np.abs(cone(P, (0, H + .530, .028), (0, H + .568, .020), .064, .056)) - .007; col = np.maximum(np.maximum(col, P[..., 1] - H - .572), H + .525 - P[..., 1] + .35 * np.maximum(0, P[..., 2] - .05)); return U(.008, d, cut(.008, col, egg(P, (0, H + .55, .125), (.020, .06, .05))))
    btn = [(lambda v, y=y: (np.hypot(v[:, 0], v[:, 1] - y) < .0085) & (v[:, 2] > .08), '#5a3d1c') for y in (H + .44, H + .35, H + .26, H + .17, H + .08)]
    make(shirt, (-.36, H - .06, -.16), (.36, H + .60, .22), .0052, 'cloth', paintby([(lambda v: (np.abs(v[:, 0] - .012) < .0024) & (v[:, 2] > .05), '#7c5a28'), (lambda v: (np.abs(np.abs(v[:, 0] - .078) - .040) < .0026) & (np.abs(v[:, 1] - H - .372) < .046) & (v[:, 2] > .05), '#7c5a28'), (lambda v: (np.abs(v[:, 1] - H - .398) < .0026) & (np.abs(v[:, 0] - .078) < .04) & (v[:, 2] > .05), '#7c5a28')] + btn, '#b08a4a'), who, 'body', fr, keep=.045)
    make(lambda P: U(.012, along([(sh, .046), (el, .038), (wr, .027)], S(P)), fist(S(P), gr, (1, .03, 0), (.0, .55, -1))), (-.40, H + .20, -.02), (.40, H + .54, .37), .0044, 'skin', sk, who, 'body', fr, keep=.050)
    kn, an = (.165, H + .015, .425), (.150, .385, .435)
    make(lambda P: np.maximum(U(.04, along([((.085, H + .01, .02), .098), (kn, .070), (an, .054)], S(P)), egg(P, (0, H + .01, 0), (.158, .095, .118))) - .0045 * folds(P, 20) - .006 * np.exp(-(np.linalg.norm(S(P) - A(kn), axis=-1) / .08) ** 2) * folds(P, 38), .385 - P[..., 1]), (-.27, .37, -.14), (.27, H + .13, .52), .006, 'cloth', '#54401f', who, 'body', fr, keep=.035)
    make(lambda P: U(.012, egg(S(P), (.150, .322, .490), (.037, .026, .092)), cone(S(P), (.150, .40, .437), (.150, .328, .42), .032, .034), *[egg(S(P), (.126 + i * .0155, .308, .578 - i * i * .0035), (.0095, .011, .022)) for i in range(5)]), (-.21, .285, .37), (.21, .42, .62), .005, 'skin', sk, who, 'body', fr, keep=.05)
    make(lambda P: np.minimum(np.maximum(np.abs(P[..., 1] - .292) - .008, egg(S(P) * A((1, 0, 1)), (.150, 0, .490), (.045, 1, .115))), cone(S(P), (.118, .318, .520), (.186, .318, .512), .009, .009)), (-.21, .28, .37), (.21, .345, .62), .005, 'hard', '#2c190f', who, 'body', fr, keep=.05)
    # a red checked towel round the neck
    def towel(P):
        t = np.arctan2(P[..., 0], P[..., 2] - .030); ringd = np.hypot(np.hypot(P[..., 0], (P[..., 2] - .032) * 1.05) - .073, P[..., 1] - H - .552 + .03 * np.cos(t)) - .021 - .004 * np.cos(t * 9 + P[..., 1] * 200); ringd = np.maximum(ringd, P[..., 2] - .080); ends = np.minimum(cone(P, (.045, H + .52, .100), (.062, H + .27, .150), .021, .027), cone(P, (-.045, H + .52, .100), (-.055, H + .33, .150), .021, .026)) - .004 * np.cos(P[..., 0] * 260); return U(.02, ringd, ends)
    make(towel, (-.12, H + .22, -.08), (.12, H + .62, .20), .0042, 'cloth', paintby([(lambda v: (np.abs((v[:, 1] * 26) % 1 - .5) < .14), '#f2e4d4'), (lambda v: (np.abs((v[:, 0] * 26) % 1 - .5) < .12), '#f2e4d4')], '#b81f33'), who, 'body', fr, keep=.06)
    head(who, (0, H + .668, .050), sk, style='short', moustache=1.6, frame=fr)
    # his marigolds stay in the site's own code, so they can swing
def dog():
    who = 'dog'; tan, pale = '#b87a3e', '#ecd3a4'; S = lambda P: np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); K = .62; fr = lambda v: v * K
    def d(P):
        Q = S(P); o = U(.08, egg(P, (0, .46, .14), (.095, .125, .14)), egg(P, (0, .47, -.10), (.078, .095, .17)), egg(P, (0, .47, -.24), (.080, .10, .10)))
        o = U(.05, o, along([((.055, .42, .18), .050), ((.060, .22, .16), .028), ((.060, .05, .175), .021)], Q), along([((.060, .42, -.25), .064), ((.066, .24, -.24), .032), ((.066, .17, -.32), .021), ((.066, .05, -.29), .020)], Q)); o = U(.02, o, egg(Q, (.060, .022, .195), (.027, .021, .040)), egg(Q, (.066, .022, -.270), (.027, .021, .040)))
        o = U(.05, o, cone(P, (0, .50, .20), (0, .66, .31), .078, .060)); o = U(.03, o, egg(P, (0, .71, .345), (.066, .062, .078)), cone(P, (0, .690, .400), (0, .672, .480), .036, .024)); o = U(.012, o, np.maximum(egg(Q, (.050, .775, .315), (.026, .058, .012)), -1)); return cut(.004, o, cone(Q, (0, .655, .505), (.022, .662, .43), .004, .003)) - .0022 * folds(P, 60, (1, 1, .4))
    make(d, (-.13, 0, -.38), (.13, .85, .53), .0085, 'fur', lambda v: np.where(((v[:, 1] < .40) & (np.abs(v[:, 0]) < .05) & (v[:, 2] > -.3) & (v[:, 1] > .3) | (v[:, 1] < .10) | (v[:, 2] > .43))[:, None], A(rgb(pale)[:3]), A(rgb(tan)[:3])) * (1 - .25 * np.clip(fuzz(v, 9), 0, 1))[:, None], who, 'body', fr, keep=.06)
    make(lambda P: egg(P, (0, .684, .502), (.014, .011, .010)), (-.02, .67, .48), (.02, .70, .52), .003, 'eye', '#14100e', who, 'body', fr, keep=.2)
    for s in (-1, 1): make(lambda P, s=s: egg(P, (s * .034, .725, .402), (.0115,) * 3), (s * .034 - .016, .70, .385), (s * .034 + .016, .75, .42), .0026, 'eye', '#2a150a', who, 'body', fr, keep=.12)
    make(lambda P: U(.03, cone(P, (0, 0, 0), (0, .12, -.085), .024, .020), cone(P, (0, .12, -.085), (0, .24, -.05), .020, .017), cone(P, (0, .24, -.05), (0, .29, .03), .017, .010)) - .003 * folds(P, 50), (-.04, -.04, -.13), (.04, .32, .06), .0065, 'fur', tan, who, 'arm', fr, keep=.08)
    CAST['dog'] = {'shoulder': [0, .50 * K, -.32 * K], 'tall': K}
