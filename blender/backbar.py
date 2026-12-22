# BarShift Rush — back bar stations behind the bartenders: POS, glass rack, garnish station, sink,
# glasswasher, and the stainless run each one sits on. Sizes match the game layout; each station's
# origin is the centre of its steel top and the bartender stands on the -Y side.
import os, math, bpy
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
DEPTH = 0.67
TOP = 0.65          # back counter 0.62 + steel 0.03
screen = mat("screen", "#5ad1ff", 0, 0.2)     # the game swaps in a flashing material
owner = mat("owner", "#2b2b33", 0, 0.5)       # the POS owner's colour
dark = mat("posDark", "#2b2b33", 0, 0.5)
paper = mat("paper", "#fbf8f0", 0, 0.7)


def steel_run():
    # One metre long; the game stretches it to each station's width. Lip on the room side (+Y).
    model("steel_run", (2.7, -3, TOP - 0.03))
    box("slab", 1.0, 0.77, 0.03, P["steel"], base=True, bevel=0.004)
    box("lip", 1.0, 0.025, 0.09, P["steelDark"], at=(0, 0.395, 0.015), base=True)
    box("edge", 1.0, 0.02, 0.012, P["steelBright"], at=(0, -0.39, 0.03), base=True)


def pos():
    model("pos", (-3.4, -3, TOP))
    w = 0.67
    box("base", w, 0.26, 0.04, owner, at=(0, 0.08, 0), base=True, bevel=0.008)
    box("stand", 0.05, 0.05, 0.12, dark, at=(0, 0.12, 0.04), base=True, bevel=0.006)
    # Screen tilted well back towards the bartender, so its flash also shows from above.
    box("bezel", 0.42, 0.03, 0.27, dark, at=(0, 0.1, 0.22), rot=(-55, 0, 0), bevel=0.01)
    box("display", 0.37, 0.005, 0.22, screen, at=(0, 0.088, 0.232), rot=(-55, 0, 0))
    # Card reader on one side, receipt printer on the other.
    box("reader", 0.08, 0.14, 0.03, dark, at=(-0.26, -0.02, 0.04), base=True, rot=(15, 0, 0), bevel=0.008)
    box("reader_pad", 0.06, 0.05, 0.004, P["plasticDark"], at=(-0.26, -0.04, 0.072), base=True, rot=(15, 0, 0))
    box("printer", 0.13, 0.16, 0.08, P["plastic"], at=(0.25, 0.04, 0.04), base=True, bevel=0.015)
    box("receipt", 0.07, 0.004, 0.07, paper, at=(0.25, -0.02, 0.11), base=True, rot=(-15, 0, 0))


def glass_rack():
    model("glass_rack", (-2.2, -3, TOP))
    w = 1.17
    tray("drainboard", w, DEPTH, 0.03, 0.015, P["steelDark"], floor=0.008, bevel=0.003)
    for i in range(12):
        box(f"groove{i}", 0.006, DEPTH - 0.06, 0.004, P["steel"], at=(-w / 2 + 0.06 + i * (w - 0.12) / 11, 0, 0.008), base=True)
    # Rubber peg mat the glasses stand on.
    slab("pegmat", w - 0.06, DEPTH - 0.06, 0.012, 0.02, P["rubber"], at=(0, 0, 0.01))
    for ix in range(14):
        for iy in range(8):
            cyl(f"peg{ix}_{iy}", 0.007, 0.005, 0.02, P["rubberRib"], at=(-w / 2 + 0.07 + ix * (w - 0.14) / 13, -DEPTH / 2 + 0.07 + iy * (DEPTH - 0.14) / 7, 0.022), n=6, smooth=0)


def garnish():
    model("garnish", (-0.95, -3, TOP))
    w = 0.97
    board_d = 0.15
    # Cutting board at the front with a bar knife and half a lime.
    slab("board", w - 0.02, board_d, 0.016, 0.015, P["board"], at=(0, -DEPTH / 2 + board_d / 2, 0), bevel=0.003)
    box("blade", 0.16, 0.025, 0.004, P["steelBright"], at=(0.12, -DEPTH / 2 + board_d / 2, 0.016), base=True, rot=(0, 0, 12), bevel=0.001)
    box("handle", 0.09, 0.02, 0.014, P["plasticDark"], at=(0.25, -DEPTH / 2 + board_d / 2 + 0.03, 0.016), base=True, rot=(0, 0, 12), bevel=0.005)
    sphere("lime", 0.032, mat("lime", "#7cc142", 0, 0.5), at=(-0.2, -DEPTH / 2 + board_d / 2, 0.016), scale=(1, 1, 0.55))
    cyl("lime_cut", 0.028, 0.028, 0.002, mat("limePulp", "#d9f08a", 0, 0.5), at=(-0.2, -DEPTH / 2 + board_d / 2 - 0.001, 0.034), n=14)
    # Caddy: steel housing for the inserts (the game fills them), lid hinged up at the back.
    cd = DEPTH - board_d - 0.02
    cz = board_d / 2
    tray("caddy", w, cd, 0.06, 0.012, P["steelDark"], at=(0, cz, 0), bevel=0.003)
    box("lid", w - 0.01, 0.012, 0.14, P["plasticDark"], at=(0, cz + cd / 2 - 0.004, 0.06), base=True, rot=(-12, 0, 0), bevel=0.004)
    socket("inserts", (0, cz, 0.05))


def sink():
    model("sink", (0.2, -3, TOP))
    w = 1.07
    bowl_d = DEPTH * 0.72
    bz = -DEPTH / 2 + bowl_d / 2 + 0.02
    tray("bowl", w - 0.08, bowl_d, 0.035, 0.02, P["steel"], at=(0, bz, 0), floor=0.004, bevel=0.004)
    box("basin", w - 0.13, bowl_d - 0.05, 0.003, P["binDark"], at=(0, bz, 0.004), base=True)
    cyl("drain", 0.025, 0.025, 0.003, P["steelDark"], at=(0, bz, 0.008), n=14)
    # Gooseneck faucet with two handles, behind the bowl.
    fz = DEPTH / 2 - 0.06
    cyl("faucet_base", 0.03, 0.025, 0.03, P["steelBright"], at=(0, fz, 0), n=14)
    tube("faucet_post", 0.014, 0.22, P["steelBright"], at=(0, fz, 0.03), n=10)
    torus("faucet_neck", 0.07, 0.013, P["steelBright"], at=(0, fz - 0.07, 0.25), rot=(0, 90, 0), n=20, m=8)
    tube("faucet_spout", 0.012, 0.06, P["steelBright"], at=(0, fz - 0.14, 0.2), n=10)
    for k in (-1, 1):
        cyl(f"tap{k}", 0.012, 0.012, 0.04, P["steelBright"], at=(k * 0.08, fz, 0.0), n=10)
        box(f"tap_lever{k}", 0.012, 0.05, 0.01, mat("tapRed" if k < 0 else "tapBlue", "#d8424a" if k < 0 else "#3d7ad6"), at=(k * 0.08, fz - 0.02, 0.04), base=True, bevel=0.003)
    # Glass rinser off to the side.
    cyl("rinser", 0.045, 0.04, 0.025, P["steelDark"], at=(w / 2 - 0.1, DEPTH / 2 - 0.08, 0), n=16, bevel=0.003)
    cyl("rinser_jet", 0.012, 0.012, 0.01, P["steelBright"], at=(w / 2 - 0.1, DEPTH / 2 - 0.08, 0.025), n=8)
    cyl("soap", 0.03, 0.03, 0.1, mat("soap", "#61c2a2", 0, 0.3), at=(-w / 2 + 0.08, DEPTH / 2 - 0.08, 0), n=14, bevel=0.006)


def washer():
    model("washer", (1.4, -3, TOP))
    w = 1.07
    box("body", w, DEPTH, 0.38, mat("washerBody", "#cdd3d8", 0.6, 0.35), base=True, bevel=0.012)
    box("panel", w - 0.06, 0.012, 0.07, dark, at=(0, -DEPTH / 2, 0.29), base=True, bevel=0.003)
    for i in range(3):
        cyl(f"button{i}", 0.012, 0.012, 0.008, P["plastic"], at=(-0.3 + i * 0.06, -DEPTH / 2 - 0.006, 0.325), rot=(90, 0, 0), n=10)
    box("handle", w * 0.6, 0.03, 0.02, P["steelBright"], at=(0, -DEPTH / 2 - 0.012, 0.24), base=True, bevel=0.006)
    # Loading rack showing through the open top.
    box("cavity", w - 0.08, DEPTH - 0.12, 0.006, mat("washerCavity", "#33424a", 0, 0.6), at=(0, 0, 0.38), base=True)
    for i in range(1, 8):
        box(f"rack_x{i}", 0.006, DEPTH - 0.14, 0.008, P["steelBright"], at=(-w / 2 + 0.04 + i * (w - 0.08) / 8, 0, 0.386), base=True)
    for i in range(1, 5):
        box(f"rack_y{i}", w - 0.1, 0.006, 0.008, P["steelBright"], at=(0, -DEPTH / 2 + 0.06 + i * (DEPTH - 0.12) / 5, 0.386), base=True)
    socket("led", (w / 2 - 0.06, -DEPTH / 2 - 0.004, 0.325))


for f in (steel_run, pos, glass_rack, garnish, sink, washer):
    f()
result = {"models": [c.name for c in export_root().children]}
