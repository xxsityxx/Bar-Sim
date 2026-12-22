# BarShift Rush — glassware, tins and garnishes.
# Glass shapes come from the same bowl profiles the game uses for the liquid inside them
# (PROFILES in render3d.js; keep the two in step), so drinks always fit their glass.
# Origins: a glass stands on its origin; a garnish's origin is the point where it meets the rim.
import os, math, bpy
from mathutils import Vector
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
U = 0.0105          # profile units → metres, as in the game
PROFILES = {
    "shot": {"bowl": [(5.5, 1), (7, 14)]}, "rocks": {"bowl": [(10.5, 2), (12, 20)]}, "highball": {"bowl": [(7.5, 2), (8.5, 36)]},
    "coupe": {"bowl": [(0.5, 18), (9, 20), (14, 25), (15, 27)], "stem": 18}, "martini": {"bowl": [(0.5, 15), (16, 32)], "stem": 15},
    "flute": {"bowl": [(0.5, 14), (5, 18), (6, 38)], "stem": 14}, "wine": {"bowl": [(0.5, 13), (10, 18), (11, 26), (9, 34)], "stem": 13},
    "mule": {"bowl": [(11, 1), (11, 24)], "metal": "#c9743c"}, "tin": {"bowl": [(8, 1), (10, 34)], "metal": "#b9c4cc"}, "mixglass": {"bowl": [(11, 1), (12, 28)]},
}
WALL = 0.55
rim = mat("rim", "#ffffff", 0, 0.1)
copper = mat("copper", "#c9743c", 1, 0.3)
tinMetal = mat("tinMetal", "#b9c4cc", 1, 0.25)


def glass(kind, x):
    p = PROFILES[kind]
    model("glass_" + kind, (x, -7, 0))
    bowl = p["bowl"]
    top_r, top_y = bowl[-1]
    # Outside: foot and stem for stemware, a heavy base for tumblers, then the bowl up to the rim.
    if "stem" in p:
        outer = [(0, 0), (8, 0), (8.2, 0.6), (7, 1.1), (1.6, 2.2), (1, 3.5), (1, p["stem"] - 1.5), (1.8, p["stem"] - 0.3)] + [(r + WALL, y) for r, y in bowl[1:]]
    else:
        outer = [(0, 0), (bowl[0][0] - 0.3, 0), (bowl[0][0] + WALL, 0.6)] + [(r + WALL, y) for r, y in bowl]
    inner = [(r, y) for r, y in reversed(bowl)]
    if "stem" not in p:
        inner[-1] = (bowl[0][0], bowl[0][1])
    pts = outer + [(top_r + WALL * 0.5, top_y + 0.3)] + inner + [(0, bowl[0][1])]
    metal = p.get("metal")
    material = copper if kind == "mule" else tinMetal if kind == "tin" else P["glass"]
    n = 12 if kind == "mixglass" else 28
    lathe("shell", [(r * U, y * U) for r, y in pts], material, n=n, smooth=(30 if kind == "mixglass" else 60))
    if not metal:
        torus("rim", top_r * U + WALL * U * 0.5, 0.0045, rim, at=(0, 0, (top_y + 0.2) * U), n=n, m=6)
    if kind == "mule":
        # Copper handle on the right as the bartender holds it.
        h = mat("copperDark", "#a5582b", 1, 0.35)
        torus("handle", 0.05, 0.011, h, at=((top_r + WALL) * U + 0.03, 0, top_y * U * 0.5), rot=(90, 0, 0), n=20, m=8)
    if kind == "tin":
        torus("bead", (top_r + WALL) * U, 0.004, P["steelBright"], at=(0, 0, top_y * U), n=28, m=6)
        lathe("weight", [(0, 0), ((bowl[0][0] + WALL + 0.25) * U, 0), ((bowl[0][0] + WALL + 0.25) * U, 7 * U), (0, 7 * U)], P["steel"], n=28)
    if kind == "mixglass":
        # Pour spout on the rim.
        box("spout", 0.03, 0.02, 0.012, P["glass"], at=(0, -(top_r + WALL) * U, top_y * U - 0.004), rot=(-20, 0, 0), bevel=0.004)


# ——— Garnishes ——————————————————————————————————————————————————————————
def citrus_wheel(name, rind_hex, pulp_hex, x, half=False):
    model("garnish_" + name, (x, -8, 0))
    rind, pulp = mat(name + "_rind", rind_hex, 0, 0.5), mat(name + "_pulp", pulp_hex, 0, 0.4)
    pith = mat("pith", "#fbf5dc", 0, 0.6)
    # Wheel standing upright, slotted onto the rim (origin), facing the camera.
    rot = (90, 0, 0)
    c = (0, 0, 0.022)
    lathe("pulp", [(0, -0.006), (0.04, -0.006), (0.04, 0.006), (0, 0.006)], pulp, at=c, rot=rot, n=24)
    torus("pith", 0.04, 0.004, pith, at=c, rot=rot, n=24, m=6)
    torus("rind", 0.044, 0.0065, rind, at=c, rot=rot, n=24, m=6)
    for i in range(8):
        a = i / 8 * math.tau
        box(f"seg{i}", 0.036, 0.0135, 0.0025, pith, at=(math.cos(a) * 0.018, 0, c[2] + math.sin(a) * 0.018), rot=(0, -math.degrees(a), 0))
    if half:
        # Cut the bottom half away: hide it below the rim inside the glass by sinking the slice.
        for o in CUR["coll"].objects:
            o.location.z -= 0.012


def wedge(name, rind_hex, pulp_hex, x):
    model("garnish_" + name, (x, -8, 0))
    rind, pulp = mat(name + "_rind", rind_hex, 0, 0.5), mat(name + "_pulp", pulp_hex, 0, 0.4)
    # Crescent wedge perched on the rim: flat cut face up, rind curving underneath.
    prof = [(math.cos(a) * 0.035, math.sin(a) * 0.03 - 0.03) for a in (math.pi + i / 10 * math.pi for i in range(11))]
    prism("flesh", [(y, z) for y, z in prof], 0.075, pulp, at=(0, 0, 0.032), rot=(0, 0, 90))
    prism("rind", [(y * 1.12, z * 1.12 - 0.002) for y, z in prof], 0.078, rind, at=(0, 0, 0.032), rot=(0, 0, 90))


def garnishes():
    citrus_wheel("lime_wheel", "#5e9e2e", "#c6e57a", -2.0)
    citrus_wheel("lemon_wheel", "#e8c81f", "#fbef8f", -1.8)
    citrus_wheel("orange_slice", "#e8840f", "#ffbf5e", -1.6, half=True)
    wedge("lime_wedge", "#4f8f25", "#b9de6e", -1.4)
    wedge("pineapple_wedge", "#a9792a", "#ffe066", -1.2)
    wedge("grapefruit_wedge", "#e0644e", "#ff9a8a", -1.0)
    model("garnish_cherry", (-0.8, -8, 0))
    sphere("cherry", 0.022, mat("cherry", "#a5122a", 0, 0.15), at=(0, 0, 0.012), segs=14, rings=10, scale=(1, 1, 0.9))
    _rod("stem", (0, 0, 0.03), (0.012, 0.004, 0.075), 0.0025, mat("stem", "#5b3a1c"))
    model("garnish_olive", (-0.6, -8, 0))
    pick = mat("pick", "#e94f37", 0, 0.4)
    _rod("pick", (-0.025, 0, -0.02), (0.03, 0, 0.07), 0.0028, pick)
    sphere("olive", 0.016, mat("olive", "#7d8f2a", 0, 0.3), at=(0.0, 0, 0.022), scale=(1.35, 1, 1), rot=(0, -58, 0), segs=12, rings=8)
    sphere("pimento", 0.006, mat("pimento", "#d43a2a", 0, 0.4), at=(0.022, 0, 0.036), segs=8, rings=6)
    for name, hex_ in (("lemon_twist", "#f9e86a"), ("orange_peel", "#f39b2b")):
        model("garnish_" + name, (-0.4 if name == "lemon_twist" else -0.2, -8, 0))
        peel = mat(name + "_peel", hex_, 0, 0.4)
        # Spiral ribbon of peel hanging over the rim.
        def pt(i, j, hex_=hex_):
            t = i / 39
            a = t * math.tau * 1.6
            r = 0.016
            w = (j - 0.5) * 0.012
            return Vector((math.cos(a) * r, math.sin(a) * r, 0.05 - t * 0.075 + w))
        o = grid("peel", 40, 2, pt, peel, wrap_u=False)
        s = o.modifiers.new("Solidify", "SOLIDIFY"); s.thickness = 0.003
    model("garnish_mint_sprig", (0.0, -8, 0))
    leaf = mat("mint", "#2f8f3a", 0, 0.5)
    _rod("stem", (0, 0, 0), (0, 0, 0.06), 0.003, mat("mintStem", "#3f7a32"))
    for i, (a, z) in enumerate(((0, 0.07), (2.1, 0.055), (4.2, 0.05), (1.0, 0.04), (3.2, 0.035))):
        sphere(f"leaf{i}", 0.018, leaf, at=(math.cos(a) * 0.012, math.sin(a) * 0.012, z), scale=(0.75, 0.3, 1.35), rot=(math.degrees(math.sin(a)) * 0.5, -math.degrees(math.cos(a)) * 0.5, math.degrees(a)), segs=12, rings=8)
    model("garnish_coffee_beans", (0.2, -8, 0))
    bean = mat("bean", "#3b2314", 0, 0.3)
    for i, x in enumerate((-0.022, 0, 0.022)):
        sphere(f"bean{i}", 0.01, bean, at=(x, 0, 0.004), scale=(1.4, 1, 0.7), rot=(0, 0, 40 * i), segs=10, rings=6)
        box(f"groove{i}", 0.02, 0.0016, 0.002, mat("beanGroove", "#1f120a"), at=(x, 0, 0.0108), rot=(0, 0, 40 * i))


def _rod(name, a, b, r, material, n=8):
    a, b = Vector(a), Vector(b)
    o = tube(name, r, (b - a).length, material, at=a, n=n)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    return o


for i, k in enumerate(PROFILES):
    glass(k, -2.0 + i * 0.4)
garnishes()
result = {"models": [c.name for c in export_root().children if c.name.startswith(("glass_", "garnish_"))]}
