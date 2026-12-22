# BarShift Rush — assembles the bar in Blender the way the game does, for viewing only.
# It reads ../models/layout.json (saved from a running shift with R3D.saveLayout() in the browser
# console) and places a linked copy of each Export model where the game puts it, in a
# "Bar Preview" collection that export.py ignores. Editing a model in Export updates every copy.
# Not shown: what the game draws itself (drinks' liquid, faces, floors, effects) and its recolouring
# (each bar's wood and walls, each person's skin, hair and clothes): copies use the Blender colours.
import os, json, bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(bpy.data.filepath) or r"C:\Users\ctaud\OneDrive\Desktop\BarShift\game\blender"
LAYOUT = os.path.join(HERE, "..", "models", "layout.json")

# Game axes (Y up, camera on +Z) from Blender's (Z up): the inverse of export.py's to_game.
TO_GAME = Matrix(((-1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
TURN = Matrix.Rotation(3.141592653589793, 4, "Z")   # characters are exported turned half round


def run():
    data = json.load(open(LAYOUT))["models"]
    root = bpy.data.collections.get("Export")
    prev = bpy.data.collections.get("Bar Preview")
    if prev:
        for o in list(prev.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        prev = bpy.data.collections.new("Bar Preview")
        bpy.context.scene.collection.children.link(prev)
    # Each model's copies are placed by its origin, not where it sits in the parts layout.
    for c in root.children:
        c.instance_offset = Vector(c.get("offset", (0, 0, 0)))
    missing = set()
    for item in data:
        coll = bpy.data.collections.get(item["n"])
        if coll is None:
            missing.add(item["n"])
            continue
        e = item["m"]   # column-major 4x4 from three.js
        game = Matrix(((e[0], e[4], e[8], e[12]), (e[1], e[5], e[9], e[13]), (e[2], e[6], e[10], e[14]), (0, 0, 0, 1)))
        model_to_game = TO_GAME @ TURN if coll.get("turn") else TO_GAME
        o = bpy.data.objects.new(item["n"], None)
        o.instance_type, o.instance_collection = "COLLECTION", coll
        o.empty_display_size = 0.02
        o.matrix_world = TO_GAME.inverted() @ game @ model_to_game
        prev.objects.link(o)
    # Floors the game draws itself, so the bar doesn't float.
    for name, (w, d, x, y, hexc) in {"_floor_lane": (12, 1.5, 0, -0.18, "#5b4a3a"), "_floor_room": (30, 5, 0, -4.2, "#3d2c24"),
                                     "_floor_back": (30, 8, 0, 5.46, "#2a2020")}.items():
        me = bpy.data.meshes.new(name)
        me.from_pydata([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0)], [], [(0, 1, 2, 3)])
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.diffuse_color = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)] + [1]
        me.materials.append(m)
        o = bpy.data.objects.new(name, me)
        o.location = (-x, y, -0.002)
        prev.objects.link(o)
    # Show the preview, hide the loose parts (they still export).
    vl = bpy.context.view_layer.layer_collection
    vl.children["Export"].hide_viewport = True
    vl.children["Bar Preview"].hide_viewport = False
    return {"placed": len(data) - sum(1 for i in data if i["n"] in missing), "missing": sorted(missing)}


result = run()
