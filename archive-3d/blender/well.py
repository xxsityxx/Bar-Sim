# BarShift Rush — the bartender's well: the stainless underbar unit and its five sections.
# Sizes match the game layout (1 Blender metre = 100 layout pixels). Section models sit on the deck
# (their origin is the centre of the deck top); the body's origin is on the floor under the well centre.
import os, math, bpy
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
DECK = 0.53                 # deck height (underbar 0.50 + slab 0.03)
DEPTH = 0.67                # usable depth of a section
SECTIONS = [("sec_juice", 0.55), ("sec_ice", 0.53), ("sec_gun", 0.35), ("sec_liquor", 0.57), ("sec_tools", 0.35)]
SPAN = sum(w for _, w in SECTIONS) + 0.03 * len(SECTIONS)   # 2.50, the full well
RAIL_COLORS = ["#eaf4fb", "#c0712a", "#f3f1e6", "#6b3a16", "#f1f0dc", "#b4652a", "#e3f1f6", "#f6efd0", "#9ad35a", "#c8102e"]

# Laid out side by side in the Blender scene, the way they sit in the game (offsets are view-only).
x = -SPAN / 2
VIEW = {}
for name, w in SECTIONS:
    VIEW[name] = (x + (w + 0.03) / 2, 0, DECK)
    x += w + 0.03


def well_body():
    model("well_body")
    s = P["steel"]
    d = 0.77
    box("deck", SPAN, d, 0.03, s, at=(0, 0, DECK - 0.03), base=True, bevel=0.004)
    # Front apron facing the bartender, with a rolled edge, and a dark kick plate under it.
    box("apron", SPAN, 0.02, DECK - 0.09, s, at=(0, -d / 2 + 0.01, 0.08), base=True, bevel=0.003)
    tube("apron_edge", 0.016, SPAN, P["steelBright"], at=(-SPAN / 2, -d / 2 + 0.005, DECK - 0.012), rot=(0, 90, 0), n=10)
    box("kick", SPAN - 0.04, 0.03, 0.08, P["rubber"], at=(0, -d / 2 + 0.04, 0), base=True)
    for k in (-1, 1):
        box(f"end{k}", 0.02, d, DECK, s, at=(k * (SPAN / 2 - 0.01), 0, 0), base=True, bevel=0.003)
    # Backsplash on the guest side, up under the bar top.
    box("splash", SPAN, 0.025, 0.11, P["steelDark"], at=(0, d / 2 - 0.0125, DECK - 0.01), base=True, bevel=0.004)
    # Dividers between the sections.
    x = -SPAN / 2
    for name, w in SECTIONS[:-1]:
        x += w + 0.03
        box(f"div_{name}", 0.012, d - 0.06, 0.012, P["steelBright"], at=(x, 0, DECK), base=True)
    # Speed rail hung on the apron: a steel trough holding a row of house bottles with pourers.
    ry = -d / 2 - 0.055
    box("rail_floor", SPAN - 0.1, 0.1, 0.012, P["steelDark"], at=(0, ry, 0.2), base=True, bevel=0.003)
    box("rail_lip", SPAN - 0.1, 0.012, 0.06, P["steel"], at=(0, ry - 0.05, 0.2), base=True, bevel=0.003)
    tube("rail_bar", 0.012, SPAN - 0.1, P["steelBright"], at=(-(SPAN - 0.1) / 2, ry - 0.05, 0.27), rot=(0, 90, 0), n=10)
    for k in (-1, 1):
        box(f"rail_bracket{k}", 0.02, 0.11, 0.12, P["steelDark"], at=(k * (SPAN / 2 - 0.06), ry + 0.005, 0.2), base=True)
    n = 22
    for i in range(n):
        bx = -(SPAN - 0.2) / 2 + i * (SPAN - 0.2) / (n - 1)
        col = mat(f"railBottle{i % len(RAIL_COLORS)}", RAIL_COLORS[i % len(RAIL_COLORS)], 0, 0.2)
        lathe(f"rb{i}", [(0, 0), (0.036, 0), (0.038, 0.01), (0.038, 0.2), (0.03, 0.25), (0.014, 0.27), (0.014, 0.31), (0, 0.31)], col,
              at=(bx, ry, 0.212), n=12)
        lathe(f"rbp{i}", [(0, 0), (0.016, 0), (0.016, 0.02), (0.005, 0.03), (0.003, 0.07), (0, 0.072)], P["steelBright"],
              at=(bx, ry, 0.212 + 0.31), rot=(-25, 0, 0), n=8)
        box(f"rbl{i}", 0.05, 0.004, 0.07, P["plastic"], at=(bx, ry - 0.038, 0.212 + 0.07), base=True)


def sec_juice():
    _, w = SECTIONS[0]
    model("sec_juice", VIEW["sec_juice"])
    # Insulated bottle well: raised steel rim, dark liner the bottles stand in.
    tray("bin", w, DEPTH, 0.06, 0.025, P["steel"], bevel=0.006)
    box("liner", w - 0.05, DEPTH - 0.05, 0.004, P["binDark"], at=(0, 0, 0.025), base=True)
    box("bar", 0.012, DEPTH - 0.06, 0.03, P["steelDark"], at=(0, 0, 0.025), base=True)


def sec_ice():
    _, w = SECTIONS[1]
    model("sec_ice", VIEW["sec_ice"])
    tray("bin", w, DEPTH, 0.08, 0.03, P["steel"], bevel=0.008)
    box("liner", w - 0.06, DEPTH - 0.06, 0.004, P["binDark"], at=(0, 0, 0.012), base=True)
    # Divider splitting off the clean side where the scoop lives (bartender's right).
    box("divider", 0.014, DEPTH - 0.06, 0.06, P["steelDark"], at=(-w * 0.22, 0, 0.012), base=True)
    # Scoop: open front, handle back towards the bartender.
    sc = (-w * 0.34, -0.02, 0.05)
    lathe("scoop", [(0.034, -0.05), (0.04, 0.04), (0.036, 0.045), (0.03, -0.045), (0, -0.045)], P["steelBright"], at=sc, rot=(-80, 0, 0), n=14)
    tube("scoop_handle", 0.01, 0.1, P["steelBright"], at=(sc[0], sc[1] - 0.04, sc[2] - 0.005), rot=(80, 0, 0), n=8)
    socket("cubes_min", (w / 2 - 0.04, DEPTH / 2 - 0.04, 0.02))


def sec_gun():
    _, w = SECTIONS[2]
    model("sec_gun", VIEW["sec_gun"])
    box("mat", w, DEPTH, 0.012, P["rubber"], base=True)
    for i in range(5):
        box(f"rib{i}", w - 0.03, 0.01, 0.004, P["rubberRib"], at=(0, -DEPTH / 2 + 0.08 + i * 0.12, 0.012), base=True)
    # Holster cup, with a drip tray under it.
    cyl("drip", 0.08, 0.08, 0.015, P["steelDark"], at=(0, 0.08, 0.012), n=20, bevel=0.003)
    lathe("holster", [(0.045, 0), (0.06, 0), (0.07, 0.11), (0.062, 0.11), (0.052, 0.012), (0, 0.012)], P["steel"], at=(0, 0.08, 0.027), n=20)
    # Gun head resting nozzle-down in the holster, keypad facing the bartender.
    g = (0, 0.07, 0.14)
    box("gun_body", 0.1, 0.07, 0.16, P["steelBright"], at=g, rot=(-20, 0, 0), bevel=0.02, segs=3)
    tube("gun_nozzle", 0.022, 0.07, P["steelDark"], at=(0, 0.09, 0.07), n=12)
    box("gun_pad", 0.075, 0.012, 0.11, P["plasticDark"], at=(0, 0.032, 0.15), rot=(-20, 0, 0), bevel=0.004)
    for i in range(5):
        r, c = divmod(i, 2)
        bx = (c - 0.5) * 0.032 if r < 2 else 0
        bz = 0.19 - r * 0.033
        by = 0.026 - (bz - 0.15) * math.tan(20 * math.pi / 180)
        cyl(f"btn{i}", 0.012, 0.012, 0.01, mat(f"btn{i}", "#cccccc", 0, 0.3), at=(bx, by, bz), rot=(90 - 20, 0, 0), n=12)
    # Hose: out of the back of the gun, looping down off the back of the deck.
    pts = [(0, 0.11, 0.2), (0, 0.17, 0.24), (0, 0.24, 0.2), (0, 0.29, 0.1), (0, 0.32, 0.0)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        va, vb = Vector(a), Vector(b)
        dv = vb - va
        o = tube(f"hose{i}", 0.014, dv.length + 0.01, P["hose"], at=a, n=10)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized())
        sphere(f"hosej{i}", 0.014, P["hose"], at=b, segs=10, rings=6)


def sec_liquor():
    _, w = SECTIONS[3]
    model("sec_liquor", VIEW["sec_liquor"])
    # Three stepped tiers, rising away from the bartender.
    dz = DEPTH / 3
    for t in range(3):
        h = 0.025 + t * 0.055
        box(f"tier{t}", w, dz, h, P["steelDark"] if t % 2 else P["steel"], at=(0, -DEPTH / 2 + dz * (t + 0.5), 0), base=True, bevel=0.005)
        tube(f"tier_edge{t}", 0.008, w, P["steelBright"], at=(-w / 2, -DEPTH / 2 + dz * t + 0.006, h), rot=(0, 90, 0), n=8)


def sec_tools():
    _, w = SECTIONS[4]
    model("sec_tools", VIEW["sec_tools"])
    box("mat", w, DEPTH, 0.012, P["rubber"], base=True)
    for i in range(3):
        box(f"rib{i}", w - 0.03, 0.012, 0.004, P["rubberRib"], at=(0, -DEPTH / 2 + 0.12 + i * 0.25, 0.012), base=True)
    # Tool caddy at the back: steel cup with bar spoon, jigger, strainer and muddler.
    c = (0, DEPTH / 2 - 0.08, 0.012)
    lathe("caddy", [(0, 0), (0.045, 0), (0.05, 0.1), (0.045, 0.1), (0.04, 0.008), (0, 0.008)], P["steelDark"], at=c, n=18)
    tube("spoon", 0.005, 0.3, P["steelBright"], at=(c[0] + 0.015, c[1], c[2] + 0.01), rot=(0, -10, 0), n=6)
    sphere("spoon_end", 0.011, P["steelBright"], at=(c[0] + 0.015 - 0.052, c[1], c[2] + 0.305), segs=10, rings=6)
    tube("muddler", 0.012, 0.22, P["wood"], at=(c[0] - 0.02, c[1] + 0.01, c[2] + 0.01), rot=(8, 8, 0), n=10)
    j = (c[0] - 0.012, c[1] - 0.02, c[2] + 0.1)
    lathe("jigger", [(0, 0), (0.026, 0), (0.008, 0.045), (0.022, 0.09), (0, 0.09)], P["brass"], at=j, rot=(0, 15, 0), n=14)
    # Hawthorne strainer lying on the mat.
    st = (0.08, DEPTH / 2 - 0.17, 0.016)
    torus("strainer_rim", 0.04, 0.006, P["steelBright"], at=st)
    torus("strainer_coil", 0.033, 0.005, P["steel"], at=(st[0], st[1], st[2] - 0.004), n=24, m=6)
    box("strainer_handle", 0.022, 0.07, 0.006, P["steelBright"], at=(st[0], st[1] - 0.075, st[2]), bevel=0.002)
    socket("tin", (0, -DEPTH / 2 + 0.12, 0.012))
    socket("mixglass", (0, 0.0, 0.012))


def bottle_liquor():
    model("bottle_liquor", (-0.4, -1.3, DECK))
    # Shell is see-through glass; the game puts a liquid fill inside it (r 0.039, up to h 0.2).
    lathe("shell", [(0, 0), (0.04, 0), (0.042, 0.008), (0.042, 0.2), (0.033, 0.235), (0.014, 0.255), (0.014, 0.275), (0, 0.275)], P["glass"], n=14)
    lathe("collar", [(0, 0), (0.017, 0), (0.017, 0.016), (0, 0.016)], P["plasticDark"], at=(0, 0, 0.268), n=12)
    lathe("pourer", [(0, 0), (0.011, 0), (0.004, 0.012), (0.003, 0.06), (0, 0.062)], P["steelBright"], at=(0, 0, 0.282), rot=(-30, 0, 0), n=8)
    box("label", 0.05, 0.004, 0.08, mat("label", "#f4efe2", 0, 0.6), at=(0, -0.042, 0.06), base=True)


def bottle_juice():
    model("bottle_juice", (0, -1.3, DECK))
    # Squeeze bottle: see-through shell (fill r 0.037, up to h 0.15) and a cap with a nozzle.
    lathe("shell", [(0, 0), (0.038, 0), (0.04, 0.006), (0.04, 0.15), (0.034, 0.158), (0, 0.158)], P["glass"], n=14)
    lathe("cap", [(0, 0), (0.035, 0), (0.035, 0.022), (0.016, 0.03), (0.006, 0.07), (0, 0.072)], P["plastic"], at=(0, 0, 0.152), n=14)


def ice_cube():
    model("ice_cube", (0.4, -1.3, DECK))
    box("cube", 0.05, 0.05, 0.04, P["ice"], bevel=0.009, segs=2)


for f in (well_body, sec_juice, sec_ice, sec_gun, sec_liquor, sec_tools, bottle_liquor, bottle_juice, ice_cube):
    f()
result = {"models": [c.name for c in export_root().children]}
