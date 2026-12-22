# BarShift Rush — modelling kit shared by the model scripts in this folder.
#
# Every collection inside the "Export" collection is one game model; export.py writes them all to
# ../models/models.json. Conventions:
#   * Blender metres, Z up. Each model is built around its own origin.
#   * The person using a station stands on the -Y side, so Blender's Front view (numpad 1) shows a
#     station the way the bartender sees it. export.py turns models round to match the game's axes.
#   * Material names are roles. The game recolours some roles (skin, shirt, wood...) and keeps the
#     colour set here for the rest.
#   * Empties become named points (sockets) the game can place things at.
#   * Objects whose names start with "_" are helpers and are not exported.
import bpy, bmesh, math
from mathutils import Matrix, Vector

D2R = math.pi / 180


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def mat(name, hex_color, metal=0.0, rough=0.5, alpha=1.0):
    """Material named by its role, coloured for the viewport and for export."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    rgb = [srgb_to_linear(int(hex_color[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    m["hex"] = hex_color
    m.diffuse_color = (*rgb, alpha)
    m.metallic, m.roughness = metal, rough
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*rgb, 1)
        bsdf.inputs["Metallic"].default_value = metal
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Alpha"].default_value = alpha
    return m


def export_root():
    root = bpy.data.collections.get("Export")
    if not root:
        root = bpy.data.collections.new("Export")
        bpy.context.scene.collection.children.link(root)
    return root


CUR = {"coll": None, "offset": Vector((0, 0, 0))}


def model(name, offset=(0, 0, 0)):
    """Start (or rebuild) the model `name`. `offset` only moves it in the Blender scene for viewing."""
    root = export_root()
    c = bpy.data.collections.get(name)
    if c:
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        c = bpy.data.collections.new(name)
        root.children.link(c)
    c["offset"] = list(offset)
    CUR["coll"], CUR["offset"] = c, Vector(offset)
    return c


def _finish(name, bm, material, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=35, bevel=0, segs=2, subsurf=0, parent=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if isinstance(material, (list, tuple)):
        for m in material:
            me.materials.append(m)
    else:
        me.materials.append(material)
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=smooth * D2R)
    o = bpy.data.objects.new(name, me)
    CUR["coll"].objects.link(o)
    o.location = Vector(at) + (CUR["offset"] if parent is None else Vector())
    o.rotation_euler = [a * D2R for a in rot]
    o.scale = scale
    if parent is not None:
        o.parent = parent
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, segs, "ANGLE"
        b.angle_limit = 40 * D2R
    if subsurf:
        s = o.modifiers.new("Subsurf", "SUBSURF")
        s.levels = s.render_levels = subsurf
    return o


def box(name, w, d, h, material, at=(0, 0, 0), base=False, **kw):
    """w along X, d along Y, h along Z, centred on `at` (or sitting on it when base=True)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h + (h / 2 if base else 0)))
    return _finish(name, bm, material, at, **kw)


def lathe(name, pts, material, at=(0, 0, 0), n=24, **kw):
    """Spin a profile of (radius, z) points round the Z axis. Radius 0 points close the ends."""
    bm = bmesh.new()
    rings = []
    for r, z in pts:
        if r <= 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1:
                bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[j], a[i], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(name, bm, material, at, **kw)


def cyl(name, r_bottom, r_top, h, material, at=(0, 0, 0), n=20, **kw):
    """Capped cylinder along Z, standing on `at`."""
    return lathe(name, [(0, 0), (r_bottom, 0), (r_top, h), (0, h)], material, at, n=n, **kw)


def tube(name, r, h, material, at=(0, 0, 0), n=12, **kw):
    return cyl(name, r, r, h, material, at, n=n, **kw)


def sphere(name, r, material, at=(0, 0, 0), segs=20, rings=12, **kw):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    kw.setdefault("smooth", 180)
    return _finish(name, bm, material, at, **kw)


def torus(name, R, r, material, at=(0, 0, 0), n=24, m=10, **kw):
    """Ring lying flat in the XY plane."""
    bm = bmesh.new()
    rings = []
    for i in range(n):
        a = i / n * math.tau
        rings.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                      for b in (j / m * math.tau for j in range(m))])
    for i in range(n):
        A, B = rings[i], rings[(i + 1) % n]
        for j in range(m):
            k = (j + 1) % m
            bm.faces.new((A[j], B[j], B[k], A[k]))
    kw.setdefault("smooth", 180)
    return _finish(name, bm, material, at, **kw)


def prism(name, profile, length, material, at=(0, 0, 0), **kw):
    """Extrude a closed (y, z) profile along X, centred on `at`."""
    bm = bmesh.new()
    a = [bm.verts.new((-length / 2, y, z)) for y, z in profile]
    b = [bm.verts.new((length / 2, y, z)) for y, z in profile]
    n = len(profile)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(list(reversed(a)))
    bm.faces.new(b)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(name, bm, material, at, **kw)


def rounded_rect(w, d, r, steps=4):
    """Points round a rounded rectangle, for prism/plates."""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(steps + 1):
            a = (a0 + 90 * i / steps) * D2R
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts


def slab(name, w, d, h, r, material, at=(0, 0, 0), **kw):
    """Plate with rounded corners in plan, standing on `at`."""
    bm = bmesh.new()
    pts = rounded_rect(w, d, r)
    bot = [bm.verts.new((x, y, 0)) for x, y in pts]
    top = [bm.verts.new((x, y, h)) for x, y in pts]
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(name, bm, material, at, **kw)


def tray(name, w, d, h, wall, material, at=(0, 0, 0), floor=None, **kw):
    """Open-topped rectangular bin (walls and a floor), standing on `at`."""
    floor = wall if floor is None else floor
    bm = bmesh.new()
    def ring(ww, dd, z):
        return [bm.verts.new((x * ww / 2, y * dd / 2, z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ob, ot = ring(w, d, 0), ring(w, d, h)
    ib, it = ring(w - wall * 2, d - wall * 2, floor), ring(w - wall * 2, d - wall * 2, h)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((ob[i], ob[j], ot[j], ot[i]))
        bm.faces.new((it[i], it[j], ib[j], ib[i]))
        bm.faces.new((ot[i], ot[j], it[j], it[i]))
    bm.faces.new(list(reversed(ob)))
    bm.faces.new(ib)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(name, bm, material, at, **kw)


def socket(name, at):
    """Named point the game can read (where contents go, where a hand grips...)."""
    e = bpy.data.objects.new(name, None)
    e.empty_display_type, e.empty_display_size = "PLAIN_AXES", 0.04
    CUR["coll"].objects.link(e)
    e.location = Vector(at) + CUR["offset"]
    return e


def palette():
    """Shared materials. Role names the game recolours are marked *."""
    return {
        "steel": mat("steel", "#9aa5ad", 0.9, 0.3),
        "steelDark": mat("steelDark", "#5d6870", 0.9, 0.4),
        "steelBright": mat("steelBright", "#d5dce1", 1.0, 0.15),
        "rubber": mat("rubber", "#24252b", 0, 0.9),
        "rubberRib": mat("rubberRib", "#34363e", 0, 0.9),
        "plastic": mat("plastic", "#f1f1ee", 0, 0.4),
        "plasticDark": mat("plasticDark", "#30323a", 0, 0.5),
        "glass": mat("glass", "#dff2ff", 0, 0.05, 0.3),        # * drawn see-through
        "ice": mat("ice", "#eef8ff", 0, 0.1),
        "iceShade": mat("iceShade", "#cfe6f3", 0, 0.1),
        "binDark": mat("binDark", "#46525a", 0.6, 0.5),
        "brass": mat("brass", "#d8a640", 1.0, 0.3),
        "hose": mat("hose", "#3a3f44", 0, 0.6),
        "wood": mat("wood", "#8a5a33", 0, 0.6),               # * venue bar wood
        "board": mat("board", "#efe3c8", 0, 0.6),
    }


def grid(name, nu, nv, point, material, wrap_u=True, **kw):
    """Surface from point(i, j) over an nu x nv grid (None leaves a hole). wrap_u joins the last column to the first."""
    bm = bmesh.new()
    vs = {}
    for i in range(nu):
        for j in range(nv):
            p = point(i, j)
            if p is not None:
                vs[i, j] = bm.verts.new(p)
    for i in range(nu if wrap_u else nu - 1):
        i2 = (i + 1) % nu
        for j in range(nv - 1):
            q = [vs.get((i, j)), vs.get((i2, j)), vs.get((i2, j + 1)), vs.get((i, j + 1))]
            if all(q):
                bm.faces.new(q)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    kw.setdefault("smooth", 180)
    return _finish(name, bm, material, **kw)


def wrap(name, rx, ry, a0, a1, z0, z1, material, thick=0.01, n=16, m=6, bulge=None, **kw):
    """Curved panel wrapped round an elliptical body (clothing): angle 0 is the front (-Y)."""
    def pt(i, j):
        a = a0 + (a1 - a0) * i / (n - 1)
        z = z0 + (z1 - z0) * j / (m - 1)
        k = 1 + (bulge(a, z) if bulge else 0)
        return Vector((math.sin(a) * rx * k, -math.cos(a) * ry * k, z))
    o = grid(name, n, m, pt, material, wrap_u=False, **kw)
    s = o.modifiers.new("Solidify", "SOLIDIFY")
    s.thickness, s.offset = thick, 1
    return o


def turn_model():
    """Mark the current model as facing -Y in Blender (characters): export turns it to face the camera."""
    CUR["coll"]["turn"] = True
