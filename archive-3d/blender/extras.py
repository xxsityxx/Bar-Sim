# BarShift Rush — the rest: the room's far wall, the bartenders' floor mat, the back-bar display
# bottles, the barback's supply crates, and the small character accessories.
import os, math, bpy
from mathutils import Vector
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
HEAD_R = 0.27


def rod(name, a, b, r, material, n=8):
    a, b = Vector(a), Vector(b)
    o = tube(name, r, (b - a).length, material, at=a, n=n)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    return o


# ——— Room ————————————————————————————————————————————————————————————————
def back_wall():
    # The far wall behind the guests, facing +Y (into the room). Origin: floor, wall face centre.
    model("back_wall", (0, 14, 0))
    wall, wains, trim = mat("wall", "#3b2a2f", 0, 0.8), mat("wainscot", "#5a3a26", 0, 0.6), mat("trim", "#2a1c18", 0, 0.5)
    box("wall", 30, 0.2, 4.6, wall, at=(0, -0.1, 0), base=True)
    box("wainscot", 30, 0.05, 0.95, wains, at=(0, 0.025, 0), base=True)
    for i in range(24):
        box(f"wpanel{i}", 1.0, 0.03, 0.6, trim, at=(-14.4 + i * 1.25, 0.06, 0.18), base=True, bevel=0.012)
    box("chair_rail", 30, 0.08, 0.06, trim, at=(0, 0.06, 0.95), base=True, bevel=0.012)
    box("baseboard", 30, 0.07, 0.12, trim, at=(0, 0.04, 0), base=True, bevel=0.01)
    # Frame for the bar's name sign (the game paints the sign itself just in front of it).
    box("sign_frame", 4.66, 0.06, 0.92, trim, at=(0, 0.02, 2.75), bevel=0.02)
    box("sign_back", 4.5, 0.02, 0.76, mat("signBack", "#1a1214", 0, 0.8), at=(0, 0.05, 2.75))
    # Wall sconces either side of the sign and along the wall.
    glow = mat("glow", "#ffd98a", 0, 0.2)
    for x in (-8.5, -4.2, 4.2, 8.5):
        box(f"sconce_plate{x}", 0.16, 0.03, 0.22, P["brass"], at=(x, 0.015, 2.3), bevel=0.01)
        rod(f"sconce_arm{x}", (x, 0.03, 2.3), (x, 0.17, 2.36), 0.012, P["brass"])
        lathe(f"sconce_shade{x}", [(0.05, 0), (0.1, 0.16), (0.09, 0.16), (0.04, 0.0)], glow, at=(x, 0.19, 2.33), n=18)


def lane_mat():
    # Rubber anti-fatigue mat down the bartenders' lane. Origin: floor, mat centre.
    model("lane_mat", (0, 12.5, 0))
    rubber = mat("laneMat", "#1c1c20", 0, 0.9)
    slab("mat", 11.2, 0.5, 0.012, 0.04, rubber, bevel=0.004)
    for i in range(70):
        box(f"slot{i}", 0.09, 0.3, 0.003, mat("laneSlot", "#101013", 0, 0.9), at=(-5.45 + i * 0.158, 0, 0.012), base=True)


# ——— Back-bar display bottles ——————————————————————————————————————————————
def decor_bottles():
    # Five shapes. "body" takes each bottle's colour in the game; labels and caps keep theirs.
    body, label, cap = mat("body", "#ffffff", 0, 0.2), mat("decorLabel", "#f4efe2", 0, 0.6), mat("decorCap", "#2a2326", 0, 0.4)
    shapes = {
        "tall": [(0, 0), (0.042, 0), (0.044, 0.01), (0.044, 0.19), (0.03, 0.23), (0.014, 0.25), (0.014, 0.3), (0, 0.3)],
        "square": None,
        "round": [(0, 0), (0.04, 0), (0.055, 0.06), (0.056, 0.12), (0.04, 0.18), (0.015, 0.2), (0.015, 0.25), (0, 0.25)],
        "squat": [(0, 0), (0.05, 0), (0.052, 0.01), (0.052, 0.15), (0.04, 0.18), (0.018, 0.2), (0.018, 0.24), (0, 0.24)],
        "slim": [(0, 0), (0.034, 0), (0.035, 0.01), (0.035, 0.21), (0.02, 0.26), (0.011, 0.28), (0.011, 0.33), (0, 0.33)],
    }
    for i, (name, prof) in enumerate(shapes.items()):
        model("decor_" + name, (-1 + i * 0.3, 13, 0))
        if prof is None:
            # Square-shouldered whiskey bottle.
            box("body", 0.085, 0.085, 0.17, body, base=True, bevel=0.012, segs=2)
            lathe("neck", [(0, 0.16), (0.04, 0.16), (0.016, 0.2), (0.016, 0.24), (0, 0.24)], body, n=14)
            top = 0.24
            box("label", 0.07, 0.004, 0.07, label, at=(0, -0.044, 0.05), base=True)
        else:
            lathe("body", prof, body, n=16)
            top = prof[-1][1]
            r = prof[2][0]
            wrap("label", r + 0.002, r + 0.002, -0.7, 0.7, 0.05, 0.12, label, thick=0.002, n=8, m=2)
        lathe("cap", [(0, 0), (0.019, 0), (0.019, 0.035), (0, 0.035)], cap, at=(0, 0, top - 0.02), n=12)


# ——— Barback supplies ——————————————————————————————————————————————————————
def supplies():
    grey = mat("bucket", "#cfd8dd", 0, 0.5)
    model("sup_ice", (-1, 11, 0))
    lathe("bucket", [(0, 0), (0.1, 0), (0.13, 0.2), (0.12, 0.2), (0.09, 0.012), (0, 0.012)], grey, n=24)
    torus("bucket_lip", 0.125, 0.008, grey, at=(0, 0, 0.2))
    rod("handle_l", (-0.125, 0, 0.17), (-0.05, 0, 0.3), 0.006, P["steel"])
    rod("handle_r", (0.125, 0, 0.17), (0.05, 0, 0.3), 0.006, P["steel"])
    rod("handle_t", (-0.05, 0, 0.3), (0.05, 0, 0.3), 0.006, P["steel"])
    for k in range(9):
        a = k * 2.3
        box(f"cube{k}", 0.055, 0.055, 0.045, P["ice"], at=(math.cos(a) * 0.065 * (k % 3) / 2, math.sin(a) * 0.065 * (k % 3) / 2, 0.19 + (k % 2) * 0.02), rot=(k * 20, k * 35, k * 15), bevel=0.01)

    model("sup_garnish", (-0.6, 11, 0))
    tub = mat("tub", "#eef0f2", 0, 0.4)
    tray("tub", 0.28, 0.18, 0.1, 0.012, tub, bevel=0.006)
    for k, (c, x) in enumerate((("#7cc142", -0.09), ("#f7e14b", -0.03), ("#f39b2b", 0.03), ("#7cc142", 0.09))):
        sphere(f"fruit{k}", 0.04, mat(f"fruit{k}", c, 0, 0.4), at=(x, (k % 2) * 0.03 - 0.015, 0.095), scale=(1, 1, 0.9), segs=14, rings=8)
    sphere("cherries", 0.02, mat("cherry", "#a5122a", 0, 0.15), at=(0.0, 0.05, 0.1), segs=10, rings=6)

    model("sup_mixers", (-0.2, 11, 0))
    carton = mat("carton", "#f7f7f7", 0, 0.6)
    box("jug", 0.17, 0.13, 0.26, carton, base=True, bevel=0.02)
    box("band", 0.175, 0.135, 0.1, mat("cartonBand", "#ffd54f", 0, 0.5), at=(0, 0, 0.05), base=True, bevel=0.01)
    lathe("cap", [(0, 0), (0.032, 0), (0.032, 0.04), (0, 0.04)], mat("cartonCap", "#3a86ff", 0, 0.4), at=(0.03, 0, 0.255), n=14)
    box("handle", 0.03, 0.09, 0.1, carton, at=(-0.07, 0, 0.16), base=True, bevel=0.012)

    model("sup_bottles", (0.25, 11, 0))
    card = mat("cardboard", "#9c6a3a", 0, 0.8)
    tray("case", 0.3, 0.18, 0.14, 0.008, card, bevel=0.003)
    for k in range(2):
        box(f"flap{k}", 0.008, 0.17, 0.13, card, at=(-0.05 + k * 0.1, 0, 0.005), base=True)
    for k, c in enumerate(("#eaf4fb", "#c0712a", "#c8102e")):
        x = -0.095 + k * 0.095
        lathe(f"bottle{k}", [(0, 0), (0.036, 0), (0.036, 0.19), (0.02, 0.23), (0.013, 0.25), (0.013, 0.29), (0, 0.29)], mat(f"caseBottle{k}", c, 0, 0.2), at=(x, 0, 0.01), n=14)
        lathe(f"bcap{k}", [(0, 0), (0.016, 0), (0.016, 0.03), (0, 0.03)], mat("decorCap", "#2a2326"), at=(x, 0, 0.29), n=10)


# ——— Character accessories (head-centred, or at the collar for neckwear) ———————————————
def accessories():
    r = HEAD_R
    frame = mat("frame", "#1d1420", 0, 0.4)
    lens = mat("lens", "#dff2ff", 0, 0.05, 0.25)
    for kind in ("round", "square"):
        model("acc_glasses_" + kind, (1.0 if kind == "round" else 1.6, 10.4, 1.0)); turn_model()
        for k in (-1, 1):
            n, rot_z = (20, 0) if kind == "round" else (4, 45)
            R = 0.075 if kind == "round" else 0.088
            o = torus(f"lens_rim{k}", R, 0.011, frame, at=(k * 0.1, -r * 0.98, -0.01), n=n, m=6, rot=(90, rot_z, 0))
            o.rotation_euler = (math.radians(90), 0, math.radians(-k * 17))
            if kind == "square":
                o.rotation_euler = (math.radians(90), math.radians(45), math.radians(-k * 17))
            rod(f"temple{k}", (k * 0.165, -r * 0.88, 0.0), (k * (r + 0.01), -0.02, 0.0), 0.007, frame)
        box("bridge", 0.05, 0.012, 0.012, frame, at=(0, -r * 1.02, 0.0))

    model("acc_ears_hoops", (2.2, 10.4, 1.0)); turn_model()
    for k in (-1, 1):
        torus(f"hoop{k}", 0.045, 0.009, P["brass"], at=(k * (r + 0.03), 0, -0.1), rot=(90, 0, 90), n=20, m=6)
    model("acc_ears_studs", (2.8, 10.4, 1.0)); turn_model()
    for k in (-1, 1):
        sphere(f"stud{k}", 0.02, mat("pearl", "#e8eef4", 0.3, 0.2), at=(k * (r + 0.025), 0, -0.07), segs=10, rings=6)
    model("acc_ears_stars", (3.4, 10.4, 1.0)); turn_model()
    star = [(math.sin(i * math.pi / 5) * (0.035 if i % 2 == 0 else 0.015), math.cos(i * math.pi / 5) * (0.035 if i % 2 == 0 else 0.015)) for i in range(10)]
    for k in (-1, 1):
        rod(f"chain{k}", (k * (r + 0.028), 0, -0.06), (k * (r + 0.028), 0, -0.1), 0.004, P["brass"])
        o = prism(f"star{k}", star, 0.012, P["brass"], at=(k * (r + 0.028), 0, -0.13))
        o.rotation_euler = (0, 0, math.radians(90))

    model("acc_headband", (4.0, 10.4, 1.0)); turn_model()
    band = mat("headband", "#2d3e8f", 0, 0.5)
    o = torus("band", r * 1.04, 0.026, band, n=32, m=8)
    o.location = Vector((0, 0, 0.1)) + CUR["offset"]
    o.rotation_euler = (math.radians(-28), 0, 0)
    bow = mat("bow", "#d92b3a", 0, 0.5)
    for k in (-1, 1):
        sphere(f"bow{k}", 0.045, bow, at=(r * 0.62 + k * 0.045, -0.03, 0.24), scale=(1.2, 0.5, 0.8), segs=12, rings=8)
    sphere("bow_knot", 0.022, bow, at=(r * 0.62, -0.045, 0.24), segs=10, rings=6)

    model("acc_flower", (4.6, 10.4, 1.0)); turn_model()
    c = Vector((-r * 0.75, -r * 0.62, 0.17))
    for k in range(6):
        a = k * math.tau / 6
        sphere(f"petal{k}", 0.03, mat("petal", "#ffc93c", 0, 0.4), at=c + Vector((math.cos(a) * 0.038, -0.01, math.sin(a) * 0.038)), scale=(1.1, 0.5, 1.1), segs=10, rings=6)
    sphere("centre", 0.024, mat("flowerCentre", "#e07a1f", 0, 0.5), at=c + Vector((0, -0.025, 0)), segs=10, rings=6)

    # Neckwear: origin at the collar (0.74 up, just in front of the chest).
    model("acc_bowtie", (5.2, 10.4, 0.74)); turn_model()
    red = mat("bowtie", "#d62f2f", 0, 0.5)
    for k in (-1, 1):
        o = cyl(f"wing{k}", 0.0, 0.05, 0.075, red, n=4)
        o.rotation_euler = (0, math.radians(k * 90), math.radians(45))
        o.location = Vector((k * 0.004, 0, 0)) + CUR["offset"]
    sphere("knot", 0.02, red, scale=(1, 0.8, 1.1), segs=10, rings=6)
    model("acc_scarf", (5.8, 10.4, 0.74)); turn_model()
    scarf = mat("scarf", "#c9283a", 0, 0.6)
    o = torus("wrap", 0.1, 0.035, scarf, n=24, m=8, scale=(1, 0.85, 1))
    o.location = Vector((0, 0.1, 0.03)) + CUR["offset"]
    box("tail", 0.055, 0.02, 0.15, scarf, at=(0.05, -0.02, -0.08), rot=(0, 18, 0), bevel=0.008)


for f in (back_wall, lane_mat, decor_bottles, supplies, accessories):
    f()
result = {"models": [c.name for c in export_root().children if c.name.startswith(("back_wall", "lane_mat", "decor_", "sup_", "acc_"))]}
