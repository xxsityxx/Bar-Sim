# BarShift Rush — the bar itself and the room around it: the guests' bar counter, the back counter,
# side returns, stockroom door, bar mats, guest tables. Wood and venue colours are roles the game
# recolours per bar (barTop, barDie, barPanel, backTop, tableTop, stool, mat).
import os, math, bpy
exec(open(os.path.join(os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender", "kit.py")).read())

P = palette()
R = {
    "barTop": mat("barTop", "#9a6a3c", 0, 0.5),
    "barDie": mat("barDie", "#6b4423", 0, 0.6),
    "barPanel": mat("barPanel", "#7d5230", 0, 0.6),
    "backTop": mat("backTop", "#9a6a3c", 0, 0.5),
    "kick": mat("kick", "#2a2124", 0, 0.8),
    "tableTop": mat("tableTop", "#9a6a3c", 0, 0.5),
    "stool": mat("stool", "#b8332e", 0, 0.5),
    "mat": mat("mat", "#2c2c34", 0, 0.9),
    "iron": mat("iron", "#2f2f35", 0.7, 0.5),
    "knob": mat("knob", "#d8a640", 1, 0.3),
}
W = 13.4          # length of the bar
BAR_H = 0.74
BACK_H = 0.62


def bar_counter():
    # Guest side is -Y. Origin: floor, middle of the 0.7 deep counter.
    model("bar_counter", (0, 4, 0))
    d = 0.7
    box("die", W, d - 0.08, BAR_H - 0.06, R["barDie"], at=(0, 0.04, 0), base=True)
    box("kick", W, 0.04, 0.1, R["kick"], at=(0, -d / 2 + 0.1, 0), base=True)
    # Raised panels on the guest face.
    n = 12
    pw = (W - 0.3) / n
    for i in range(n):
        x = -W / 2 + 0.15 + pw * (i + 0.5)
        box(f"panel{i}", pw - 0.12, 0.025, 0.38, R["barPanel"], at=(x, -d / 2 + 0.07, 0.17), base=True, bevel=0.012)
    # Top with an overhang and a rounded bullnose edge towards the guests.
    box("top", W, d + 0.06, 0.05, R["barTop"], at=(0, -0.03, BAR_H - 0.05), base=True, bevel=0.006)
    prism("bullnose", [(-0.03, -0.03), (0, -0.04), (0.03, -0.03), (0.04, 0), (0.03, 0.03), (0, 0.04), (-0.03, 0.03), (-0.04, 0)],
          W, R["barTop"], at=(0, -d / 2 - 0.06, BAR_H - 0.03))
    # Brass foot rail on brackets.
    rail_y = -d / 2 - 0.14
    tube("footrail", 0.025, W - 0.2, P["brass"], at=(-(W - 0.2) / 2, rail_y, 0.16), rot=(0, 90, 0), n=14)
    for i in range(9):
        x = -(W - 0.4) / 2 + i * (W - 0.4) / 8
        box(f"bracket{i}", 0.03, 0.12, 0.03, P["brass"], at=(x, rail_y + 0.06, 0.16), bevel=0.006)
    # Drink rail lip on the bartender side.
    box("lip", W, 0.03, 0.03, R["barTop"], at=(0, d / 2 + 0.015, BAR_H - 0.03), base=True, bevel=0.006)


def back_counter():
    # Bartender side is -Y. Origin: floor, middle of the 0.94 deep back counter.
    model("back_counter", (0, 6, 0))
    d = 0.94
    box("body", W, d - 0.04, BACK_H - 0.04, R["barDie"], at=(0, 0, 0), base=True)
    box("top", W, d, 0.04, R["backTop"], at=(0, 0, BACK_H - 0.04), base=True, bevel=0.006)
    box("kick", W, 0.04, 0.08, R["kick"], at=(0, d / 2 - 0.04, 0), base=True)
    # Cupboard doors on the room side (towards the camera in the game).
    n = 20
    dw = (W - 0.2) / n
    for i in range(n):
        x = -W / 2 + 0.1 + dw * (i + 0.5)
        box(f"door{i}", dw - 0.04, 0.025, BACK_H - 0.16, R["barPanel"], at=(x, d / 2 - 0.01, 0.1), base=True, bevel=0.01)
        sphere(f"knob{i}", 0.014, R["knob"], at=(x + (dw / 2 - 0.07) * (1 if i % 2 else -1), d / 2 + 0.008, 0.45), segs=10, rings=6)
    # Two-step bottle riser along the back edge.
    box("riser1", W - 0.2, 0.2, 0.06, R["barPanel"], at=(0, d / 2 - 0.15, BACK_H), base=True, bevel=0.006)


def side_return():
    model("side_return", (8, 4, 0))
    box("body", 0.56, 1.36, BACK_H - 0.04, R["barDie"], base=True)
    box("top", 0.6, 1.4, 0.04, R["backTop"], at=(0, 0, BACK_H - 0.04), base=True, bevel=0.006)
    box("kick", 0.04, 1.3, 0.08, R["kick"], at=(-0.28, 0, 0), base=True)


def stock_door():
    # Door in the side wall, facing +X in Blender (the lane, in the game). Origin: floor, door centre.
    model("stock_door", (-8, 4, 0))
    h, w = 1.75, 0.84
    box("frame_l", 0.12, 0.06, h + 0.06, R["barDie"], at=(0, -w / 2 - 0.03, 0), base=True, bevel=0.006)
    box("frame_r", 0.12, 0.06, h + 0.06, R["barDie"], at=(0, w / 2 + 0.03, 0), base=True, bevel=0.006)
    box("frame_t", 0.12, w + 0.12, 0.06, R["barDie"], at=(0, 0, h), base=True, bevel=0.006)
    box("door", 0.06, w, h, R["barPanel"], at=(0, 0, 0), base=True, bevel=0.008)
    box("panel_hi", 0.07, w - 0.2, 0.55, R["barDie"], at=(0, 0, 1.0), base=True, bevel=0.01)
    box("panel_lo", 0.07, w - 0.2, 0.62, R["barDie"], at=(0, 0, 0.18), base=True, bevel=0.01)
    box("kickplate", 0.065, w - 0.04, 0.14, P["steel"], at=(0, 0, 0.0), base=True)
    sphere("knob", 0.04, R["knob"], at=(-0.06, w / 2 - 0.1, 0.92), segs=12, rings=8)
    box("sign", 0.02, 0.4, 0.12, P["plasticDark"], at=(-0.045, 0, 1.62), base=True, bevel=0.004)


def bar_mat():
    model("bar_mat", (0, 2.5, BAR_H))
    slab("base", 0.86, 0.48, 0.016, 0.03, R["mat"])
    for i in range(7):
        box(f"rib{i}", 0.78, 0.018, 0.008, P["rubberRib"], at=(0, -0.18 + i * 0.06, 0.016), base=True)


def counter_spot():
    model("counter_spot", (1, 2.5, BAR_H))
    slab("board", 0.44, 0.44, 0.02, 0.03, mat("spot", "#b08458", 0, 0.6), bevel=0.004)  # * venue wood


def table_set():
    # Pub table with a stool either side. Origin: floor, table centre.
    model("table_set", (0, -5.5, 0))
    cyl("top", 0.42, 0.42, 0.05, R["tableTop"], at=(0, 0, 0.6), n=28, bevel=0.01)
    tube("post", 0.04, 0.58, R["iron"], at=(0, 0, 0.02), n=12)
    cyl("foot", 0.2, 0.16, 0.03, R["iron"], at=(0, 0, 0), n=20, bevel=0.006)
    for k in (-1, 1):
        x = k * 0.62
        cyl(f"seat{k}", 0.17, 0.17, 0.06, R["stool"], at=(x, 0, 0.4), n=20, bevel=0.015)
        for a in range(3):
            ang = a * math.tau / 3 + 0.3
            o = tube(f"leg{k}{a}", 0.014, 0.42, R["iron"], at=(x + math.cos(ang) * 0.13, math.sin(ang) * 0.13, 0), n=8)
            o.rotation_euler = (-math.sin(ang) * 0.18, math.cos(ang) * 0.18, 0)
        torus(f"ring{k}", 0.12, 0.01, R["iron"], at=(x, 0, 0.16), n=20, m=6)


for f in (bar_counter, back_counter, side_return, stock_door, bar_mat, counter_spot, table_set):
    f()
result = {"models": [c.name for c in export_root().children]}
