# BarShift Rush — people: body parts for the game's rig, outfits, heads, hairstyles and hats.
# Every part is its own model with its origin on the joint it swings from, matching the rig in
# render3d.js (hips at 0.38, knees 0.18 below, shoulders at 0.7, elbows 0.16 below, head centre at 1.0).
# People face -Y here (Front view shows their face); export turns them to face the game camera.
# Colours that change per person are roles: skin, hair, shirt, shirtCuff, pants, apron, cap...
import os, math, bpy
from mathutils import Vector
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
R_ = {
    "skin": mat("skin", "#f6c49b", 0, 0.6),
    "hair": mat("hair", "#5a3418", 0, 0.5),
    "shirt": mat("shirt", "#f4efe6", 0, 0.7),
    "shirtCuff": mat("shirtCuff", "#e3dccd", 0, 0.7),
    "pants": mat("pants", "#2c2c34", 0, 0.7),
    "hem": mat("hem", "#5a5a66", 0, 0.7),
    "shoe": mat("shoe", "#23232a", 0, 0.4),
    "sole": mat("sole", "#f4f4f4", 0, 0.6),
    "belt": mat("belt", "#1d1b20", 0, 0.5),
    "button": mat("button", "#e9e4da", 0, 0.4),
    "apron": mat("apron", "#26252c", 0, 0.7),
    "pocket": mat("pocket", "#34333b", 0, 0.7),
    "leather": mat("leather", "#8a5326", 0, 0.5),
    "towel": mat("towel", "#f6f3ea", 0, 0.8),
    "vest": mat("vest", "#d4ff3a", 0, 0.5),
    "stripe": mat("stripe", "#e8e8e8", 0.3, 0.3),
    "tie": mat("tie", "#e94f37", 0, 0.5),
    "cap": mat("cap", "#2d3142", 0, 0.6),
    "fedora": mat("fedora", "#3a332e", 0, 0.6),
    "band": mat("band", "#b8862e", 0, 0.5),
    "police": mat("police", "#22355f", 0, 0.6),
    "visor": mat("visor", "#111111", 0, 0.3),
}
HEAD_R = 0.27
SPOT = {}   # where each part sits in the Blender scene (view only)


def segment(name, a, b, r, material, n=8):
    """Rod from point a to point b."""
    a, b = Vector(a), Vector(b)
    o = tube(name, r, (b - a).length, material, at=a, n=n)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    return o


def part(name, x, z=0.0):
    model(name, (x, 8, z))
    turn_model()


# ——— Body ———————————————————————————————————————————————————————————————
def thigh():
    part("ch_thigh", -1.6, 0.38)
    lathe("thigh", [(0, 0.045), (0.05, 0.043), (0.066, 0.02), (0.066, -0.06), (0.06, -0.17), (0, -0.19)], R_["pants"], n=16)


def shin():
    part("ch_shin", -1.3, 0.2)
    lathe("shin", [(0, 0.02), (0.058, 0.02), (0.057, -0.06), (0.06, -0.11), (0, -0.11)], R_["pants"], n=16)
    lathe("hem", [(0, -0.1), (0.067, -0.1), (0.069, -0.142), (0, -0.142)], R_["hem"], n=16)
    box("shoe", 0.11, 0.21, 0.062, R_["shoe"], at=(0, -0.035, -0.168), bevel=0.026, segs=3)
    box("toe", 0.1, 0.08, 0.03, R_["shoe"], at=(0, -0.105, -0.17), bevel=0.014, segs=2)
    box("sole", 0.118, 0.218, 0.02, R_["sole"], at=(0, -0.037, -0.192), bevel=0.007)


def upper_arm():
    part("ch_upperarm", -1.0, 0.7)
    lathe("sleeve", [(0, 0.045), (0.045, 0.038), (0.058, 0.0), (0.056, -0.1), (0.052, -0.17), (0, -0.175)], R_["shirt"], n=16)


def forearm():
    part("ch_forearm", -0.8, 0.54)
    lathe("cuff", [(0, 0.012), (0.054, 0.012), (0.054, -0.028), (0, -0.028)], R_["shirtCuff"], n=16)
    lathe("arm", [(0, -0.01), (0.044, -0.01), (0.042, -0.06), (0.037, -0.11), (0, -0.12)], R_["skin"], n=14)
    sphere("hand", 0.052, R_["skin"], at=(0, 0, -0.152), scale=(0.85, 0.95, 1.15))
    sphere("thumb", 0.022, R_["skin"], at=(0, -0.042, -0.13), scale=(1, 1, 1.3))


def torso_base(kind):
    """Shirt, hips, neck and collar shared by every outfit. Origin: the floor under the body."""
    sy = 0.74
    lathe("hips", [(0, 0.3), (0.15, 0.3), (0.165, 0.36), (0.168, 0.44), (0, 0.44)], R_["pants"], n=24, scale=(1, sy, 1))
    lathe("shirt", [(0, 0.34), (0.152, 0.34), (0.168, 0.4), (0.172, 0.52), (0.18, 0.63), (0.178, 0.71), (0.162, 0.77), (0.115, 0.815), (0.05, 0.84), (0, 0.845)],
          R_["shirt"], n=28, scale=(1, sy, 1))
    tube("neck", 0.062, 0.12, R_["skin"], at=(0, 0, 0.79), n=14)
    if kind != "barback":
        for k in (-1, 1):
            wrap(f"collar{k}", 0.075, 0.068, k * 0.15, k * 1.15, 0.8, 0.86, R_["shirt"], thick=0.012, n=8, m=3)
    if kind in ("guest", "cop"):
        for i in range(4):
            z = 0.48 + i * 0.085
            sphere(f"button{i}", 0.011, R_["button"] if kind == "guest" else P["brass"], at=(0, -0.134, z), segs=8, rings=5)


def torso_bartender():
    part("ch_torso_bartender", 0)
    torso_base("bartender")
    # Bib apron: waist skirt flaring out a little, bib over the chest, leather straps.
    wrap("skirt", 0.178, 0.135, -1.3, 1.3, 0.2, 0.5, R_["apron"], thick=0.012, bulge=lambda a, z: (0.5 - z) * 0.35)
    wrap("bib", 0.184, 0.138, -0.55, 0.55, 0.49, 0.71, R_["apron"], thick=0.012, n=8, m=4)
    wrap("waist", 0.172, 0.13, -math.pi, math.pi, 0.49, 0.52, R_["leather"], thick=0.01, n=32, m=2)
    for k in (-1, 1):
        segment(f"neckstrap{k}", (k * 0.08, -0.14, 0.7), (k * 0.07, -0.02, 0.84), 0.011, R_["leather"])
        segment(f"backstrap{k}", (k * 0.12, 0.13, 0.76), (-k * 0.08, 0.14, 0.52), 0.011, R_["leather"])
    sphere("knot", 0.035, R_["leather"], at=(0, 0.145, 0.49), scale=(1.4, 0.6, 0.8))
    box("buckle", 0.03, 0.01, 0.022, P["brass"], at=(0.075, -0.15, 0.68))
    wrap("pocket", 0.186, 0.142, 0.05, 0.6, 0.36, 0.45, R_["pocket"], thick=0.008, n=6, m=3)
    segment("pen", (0.06, -0.152, 0.42), (0.07, -0.152, 0.5), 0.007, mat("pen", "#c47a2c"))
    box("towel", 0.08, 0.02, 0.24, R_["towel"], at=(-0.13, -0.135, 0.3), base=True, rot=(0, 0, 20), bevel=0.008)


def torso_barback():
    part("ch_torso_barback", 0.6)
    torso_base("barback")
    # Hi-vis vest open at the front, with a reflective stripe round it.
    wrap("vest", 0.186, 0.142, 0.22, math.tau - 0.22, 0.38, 0.77, R_["vest"], thick=0.014, n=30, m=6)
    wrap("stripe", 0.193, 0.149, 0.22, math.tau - 0.22, 0.5, 0.545, R_["stripe"], thick=0.006, n=30, m=2)
    wrap("stripe2", 0.193, 0.149, 0.22, math.tau - 0.22, 0.42, 0.455, R_["stripe"], thick=0.006, n=30, m=2)


def torso_cop():
    part("ch_torso_cop", 1.2)
    torso_base("cop")
    wrap("belt", 0.172, 0.131, -math.pi, math.pi, 0.4, 0.46, R_["belt"], thick=0.016, n=32, m=2)
    box("buckle", 0.045, 0.012, 0.035, P["brass"], at=(0, -0.145, 0.43))
    box("holster", 0.05, 0.07, 0.11, R_["belt"], at=(0.17, 0.02, 0.36), base=True, bevel=0.01)
    sphere("badge", 0.028, P["brass"], at=(-0.08, -0.135, 0.66), scale=(1, 0.35, 1.15), segs=10, rings=6)
    for k in (-1, 1):
        box(f"epaulet{k}", 0.08, 0.06, 0.012, R_["shirtCuff"], at=(k * 0.13, 0, 0.775), rot=(0, k * 25, 0), bevel=0.004)


def torso_guest():
    part("ch_torso_guest", 1.8)
    torso_base("guest")


def head():
    part("ch_head", 2.4, 1.0)
    sphere("head", HEAD_R, R_["skin"], segs=28, rings=18, scale=(1.04, 1, 1))
    for k in (-1, 1):
        sphere(f"ear{k}", 0.06, R_["skin"], at=(k * (HEAD_R + 0.01), 0, -0.02), scale=(0.6, 0.8, 1), segs=12, rings=8)


# ——— Hair ———————————————————————————————————————————————————————————————
def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def hairline(front):
    """Lowest height (as a fraction of the head radius) hair reaches at an azimuth: high at the face, low at the nape."""
    return 0.05 + front * 0.42 if front > 0 else 0.05 + front * 0.55


def curtain(low):
    """Hairline for long hair: clear of the face, down to `low` at the sides and back."""
    return lambda f: 0.45 if f >= 0.42 else (low if f <= 0.25 else low + (0.45 - low) * (f - 0.25) / 0.17)


def shell(name, thick, hl=None, nv=30, vmax=0.97):
    """Hair hugging the scalp. thick(d, front) gives its thickness; the face (front of the head) stays clear."""
    def pt(i, j):
        u = i / 56 * math.tau
        v = j / (nv - 1) * math.pi * vmax
        d = Vector((math.sin(v) * math.sin(u), math.sin(v) * math.cos(u), math.cos(v)))
        front = -math.cos(u)
        b = hl(front) if hl else hairline(front)
        t = thick(d, front) * smoothstep(b, b + 0.12, d.z)
        if t <= 0.002:
            return None
        return d * (HEAD_R + t)
    return grid(name, 56, nv, pt, R_["hair"], scale=(1.04, 1, 1))


def on_head(d, lift=0.0):
    d = Vector(d).normalized()
    return d * (HEAD_R + lift)


def hair(style, x):
    model("hair_" + style, (x, 9.2, 1.0))
    turn_model()
    flat = lambda t: (lambda d, f: t)
    if style == "short":
        shell("hair", flat(0.03))
    elif style == "slicked":
        shell("hair", lambda d, f: 0.028 + max(0.0, d.y) * 0.03, hl=lambda f: 0.52 if f > 0 else hairline(f))
    elif style == "messy":
        shell("hair", flat(0.035))
        for i in range(11):
            a, e = i * 2.4, 0.35 + (i % 4) * 0.17
            d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e) + 0.15, math.sin(e)))
            if -d.normalized().y > 0.55 and d.normalized().z < 0.6:
                continue
            p = on_head(d, 0.0)
            o = cyl(f"spike{i}", 0.06, 0.0, 0.13, R_["hair"], n=8)
            o.location = p + CUR["offset"]
            o.rotation_mode = "QUATERNION"
            o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((d.normalized() + Vector((0, 0.3, 0.2))).normalized())
    elif style == "curly":
        shell("hair", flat(0.04))
        for i in range(26):
            a = i * 2.4
            e = 0.05 + (i % 6) * 0.26
            d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))).normalized()
            if -d.y > 0.35 and d.z < 0.62:
                continue
            if d.z < hairline(-d.y) + 0.08:
                continue
            sphere(f"curl{i}", 0.07, R_["hair"], at=on_head(d, 0.03), segs=12, rings=8)
    elif style == "bun":
        shell("hair", flat(0.032))
        sphere("bun", 0.12, R_["hair"], at=on_head((0, 0.35, 0.94), 0.06), segs=16, rings=10)
        torus("bun_tie", 0.08, 0.016, R_["tie"], at=on_head((0, 0.35, 0.94), 0.0), rot=(-20, 0, 0))
        for k in (-1, 1):
            segment(f"wisp{k}", (k * 0.27, -0.06, 0.02), (k * 0.27, -0.07, -0.16), 0.015, R_["hair"])
    elif style == "ponytail":
        shell("hair", lambda d, f: 0.03 + max(0.0, d.y) * 0.012)
        torus("pony_tie", 0.04, 0.016, R_["tie"], at=(0, HEAD_R - 0.02, 0.02), rot=(90, 0, 0))
        pts = [(0, 0.3, 0.02, 0.06), (0, 0.34, -0.06, 0.068), (0, 0.36, -0.15, 0.062), (0, 0.36, -0.24, 0.05), (0, 0.34, -0.32, 0.036), (0, 0.32, -0.38, 0.02)]
        for i, (x0, y0, z0, r) in enumerate(pts):
            sphere(f"tail{i}", r, R_["hair"], at=(x0, y0, z0), segs=14, rings=8, scale=(1, 0.85, 1.25))
    elif style == "bob":
        shell("hair", lambda d, f: 0.045 + max(0.0, -d.z) * 0.08,
              hl=curtain(-0.55))
    elif style == "wavy":
        shell("hair", lambda d, f: 0.045 + max(0.0, -d.z) * 0.16 + math.sin(d.z * 18) * 0.012 * max(0.0, -d.z),
              hl=curtain(-0.95))
    elif style == "braids":
        shell("hair", flat(0.033))
        for k in (-1, 1):
            for i in range(6):
                sphere(f"braid{k}_{i}", 0.052 - i * 0.003, R_["hair"], at=(k * (HEAD_R + 0.015), 0.03, -0.1 - i * 0.08), segs=12, rings=8, scale=(1, 1, 1.25))
            torus(f"braid_tie{k}", 0.03, 0.014, R_["tie"], at=(k * (HEAD_R + 0.015), 0.03, -0.56))
    elif style == "spacebuns":
        shell("hair", flat(0.032))
        for k in (-1, 1):
            sphere(f"spacebun{k}", 0.105, R_["hair"], at=on_head((k * 0.62, 0.12, 0.78), 0.04), segs=16, rings=10)
    elif style == "longtied":
        shell("hair", flat(0.035))
        sphere("lowbun", 0.085, R_["hair"], at=(0, 0.31, -0.08), segs=14, rings=8)
        torus("lowtie", 0.05, 0.014, R_["tie"], at=(0, 0.27, -0.06), rot=(90, 0, 0))
        for i in range(4):
            sphere(f"tail{i}", 0.06 - i * 0.01, R_["hair"], at=(0, 0.33, -0.17 - i * 0.08), segs=12, rings=8, scale=(1, 0.8, 1.3))


STYLES = ["messy", "bun", "ponytail", "bob", "braids", "wavy", "spacebuns", "slicked", "curly", "short", "longtied"]


# ——— Hats ————————————————————————————————————————————————————————————————
def hats():
    r = HEAD_R
    model("hat_cap", (-1.6, 10.4, 1.0)); turn_model()
    o = lathe("dome", [(0, r * 1.14), (r * 0.5, r * 1.06), (r * 0.9, r * 0.74), (r * 1.1, r * 0.32), (r * 1.13, r * 0.18), (0, r * 0.18)], R_["cap"], n=28)
    o.rotation_euler = (-0.18, 0, 0)
    cyl("brim", r * 0.75, r * 0.75, 0.03, R_["cap"], at=(0, -r * 0.82, 0.12), n=24, scale=(1, 0.8, 1), rot=(-6, 0, 0), bevel=0.008)
    sphere("button", 0.022, R_["cap"], at=(0, 0.03, r * 1.12), segs=10, rings=6)
    model("hat_fedora", (-0.9, 10.4, 1.0)); turn_model()
    cyl("brim", r * 1.55, r * 1.55, 0.025, R_["fedora"], at=(0, 0.01, 0.13), n=32, rot=(-6, 0, 0), bevel=0.008)
    lathe("crown", [(0, 0.33), (r * 0.6, 0.34), (r * 0.82, 0.36), (r * 0.95, 0.3), (r * 1.0, 0.14), (0, 0.14)], R_["fedora"], at=(0, 0.01, 0), n=28)
    lathe("band", [(0, 0.15), (r * 1.01, 0.15), (r * 1.005, 0.2), (0, 0.2)], R_["band"], at=(0, 0.01, 0), n=28)
    model("hat_police", (-0.2, 10.4, 1.0)); turn_model()
    lathe("crown", [(0, 0.3), (r * 1.25, 0.3), (r * 1.22, 0.27), (r * 1.0, 0.14), (0, 0.14)], R_["police"], n=28, bevel=0.006)
    cyl("visor", r * 0.8, r * 0.8, 0.025, R_["visor"], at=(0, -r * 0.65, 0.13), n=24, scale=(1, 0.7, 1), rot=(-8, 0, 0))
    sphere("badge", 0.035, P["brass"], at=(0, -r * 1.08, 0.23), scale=(1, 0.4, 1.1), segs=10, rings=6)


for f in (thigh, shin, upper_arm, forearm, torso_bartender, torso_barback, torso_cop, torso_guest, head):
    f()
for i, s in enumerate(STYLES):
    hair(s, -3 + i * 0.7)
hats()
result = {"models": [c.name for c in export_root().children]}
