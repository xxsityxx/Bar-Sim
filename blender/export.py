# BarShift Rush — writes every model in the "Export" collection to ../models/models.json.
# Run inside Blender (Scripting tab → open → Run), or headless:
#   blender barshift.blend --background --python export.py
import bpy, json, base64, array, os, math
from mathutils import Vector

HERE = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "models", "models.json")


def to_game(v):
    # Blender (Z up, user on -Y) → game (Y up, user on -Z, camera side +Z): turned half round.
    return (-v[0], v[2], v[1])


def b64(typecode, values):
    a = array.array(typecode, values)
    return base64.b64encode(a.tobytes()).decode("ascii")


def export_model(coll, dg):
    # Characters are modelled facing -Y like everything else is seen from, so they turn the other way.
    conv = (lambda v: (v[0], v[2], -v[1])) if coll.get("turn") else to_game
    offset = Vector(coll.get("offset", (0, 0, 0)))
    mats, groups = [], {}
    sockets = {}
    for ob in coll.all_objects:
        if ob.name.startswith("_"):
            continue
        if ob.type == "EMPTY":
            sockets[ob.name.split(".")[0]] = [round(c, 5) for c in conv(ob.matrix_world.translation - offset)]
            continue
        if ob.type not in {"MESH", "CURVE", "META", "SURFACE", "FONT"}:
            continue
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        if me is None:
            continue
        mw = ob.matrix_world.copy()
        mw.translation -= offset
        nm = mw.to_3x3().inverted_safe().transposed()
        me.calc_loop_triangles()
        cn = me.corner_normals
        for tri in me.loop_triangles:
            slot = ob.material_slots[tri.material_index].material if tri.material_index < len(ob.material_slots) else None
            name = slot.name if slot else "default"
            if name not in groups:
                groups[name] = []
                mats.append({"name": name, "color": slot.get("hex", "#cccccc") if slot else "#cccccc",
                             "alpha": round(slot.diffuse_color[3], 3) if slot else 1})
            for li in tri.loops:
                p = mw @ me.vertices[me.loops[li].vertex_index].co
                n = (nm @ Vector(cn[li].vector)).normalized()
                groups[name].append((conv(p), conv(n)))
        ev.to_mesh_clear()

    # Index the corners per material; also average a smooth normal per position for outlines.
    key = lambda p: (round(p[0], 4), round(p[1], 4), round(p[2], 4))
    smooth = {}
    for corners in groups.values():
        for i in range(0, len(corners), 3):
            a, b, c = (Vector(corners[i + k][0]) for k in range(3))
            fn = (b - a).cross(c - a)  # area weighted
            for k in range(3):
                kk = key(corners[i + k][0])
                smooth[kk] = smooth.get(kk, Vector()) + fn
    pos, nrm, onr, idx, out_groups = [], [], [], [], []
    seen = {}
    for m in mats:
        corners = groups[m["name"]]
        start = len(idx)
        for p, n in corners:
            k = (key(p), round(n[0], 3), round(n[1], 3), round(n[2], 3), m["name"])
            if k not in seen:
                seen[k] = len(pos) // 3
                pos.extend(p)
                nrm.extend(n)
                s = smooth.get(key(p), Vector((0, 1, 0)))
                s = s.normalized() if s.length > 1e-9 else Vector(n)
                onr.extend(s)
            idx.append(seen[k])
        out_groups.append([start, len(idx) - start])
    big = len(pos) // 3 > 65535
    lo = [min(pos[i::3]) for i in range(3)] if pos else [0, 0, 0]
    hi = [max(pos[i::3]) for i in range(3)] if pos else [0, 0, 0]
    return {
        "materials": mats, "groups": out_groups, "sockets": sockets,
        "bounds": [[round(v, 4) for v in lo], [round(v, 4) for v in hi]],
        "position": b64("f", pos), "normal": b64("f", nrm), "outline": b64("f", onr),
        "index": b64("I" if big else "H", idx), "index32": big,
    }


def run():
    root = bpy.data.collections.get("Export")
    dg = bpy.context.evaluated_depsgraph_get()
    models = {c.name: export_model(c, dg) for c in root.children} if root else {}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump({"version": 1, "models": models}, f, separators=(",", ":"))
    return {name: {"tris": sum(g[1] for g in m["groups"]) // 3, "mats": [x["name"] for x in m["materials"]], "sockets": list(m["sockets"])} for name, m in models.items()}


if __name__ == "__main__":
    print(run())
