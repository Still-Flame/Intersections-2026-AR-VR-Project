"""Small modelling kit: builds a scene from primitives, in metres, Y up, and exports GLB + DAE.
Each named group becomes one node (a SketchUp group after import)."""
import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial


def mat(name, rgb, metal=0.0, rough=0.8):
    r, g, b = [int(rgb[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return PBRMaterial(name=name, baseColorFactor=[r, g, b, 1.0], metallicFactor=metal, roughnessFactor=rough)


class Builder:
    def __init__(self):
        self.parts = {}  # (group, material name) -> [meshes]
        self.mats = {}

    def material(self, name, rgb, metal=0.0, rough=0.8):
        self.mats[name] = mat(name, rgb, metal, rough)

    def add(self, m, group, material):
        self.parts.setdefault((group, material), []).append(m)
        return m

    # ---- primitives -------------------------------------------------
    def box(self, group, material, center, size, rot_y=0.0):
        m = trimesh.creation.box(extents=size)
        if rot_y:
            m.apply_transform(trimesh.transformations.rotation_matrix(rot_y, [0, 1, 0]))
        m.apply_translation(center)
        return self.add(m, group, material)

    def cyl(self, group, material, center_xz, y0, y1, r, sections=24, r_top=None):
        if r_top is None:
            m = trimesh.creation.cylinder(radius=r, height=y1 - y0, sections=sections)
        else:
            m = trimesh.creation.cone(radius=r, height=y1 - y0, sections=sections) if r_top == 0 else \
                frustum(r, r_top, y1 - y0, sections)
            m.apply_translation([0, 0, -(y1 - y0) / 2])
        m.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))  # z-up -> y-up
        m.apply_translation([center_xz[0], (y0 + y1) / 2, center_xz[1]])
        return self.add(m, group, material)

    def dome(self, group, material, center_xz, y0, r, h, sections=32, rings=12):
        """Upper half of an ellipsoid: radius r, rise h, sitting at y0."""
        m = trimesh.creation.uv_sphere(radius=1.0, count=[rings * 2, sections])
        v = m.vertices.copy()
        keep = v[:, 2] >= -1e-6
        # clamp the lower half onto the base plane (closes the dome)
        v[~keep, 2] = 0.0
        m.vertices = v
        m.apply_scale([r, r, h])
        m.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
        m.apply_translation([center_xz[0], y0, center_xz[1]])
        m.merge_vertices()
        return self.add(m, group, material)

    def beam(self, group, material, a, b, w, h=None):
        """Box from point a to point b with a w x h section."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        d = b - a
        L = np.linalg.norm(d)
        if L < 1e-6:
            return None
        m = trimesh.creation.box(extents=[w, h or w, L])  # along z
        z = np.array([0, 0, 1.0])
        dn = d / L
        axis = np.cross(z, dn)
        s = np.linalg.norm(axis)
        if s < 1e-9:
            R = np.eye(4) if dn[2] > 0 else trimesh.transformations.rotation_matrix(np.pi, [1, 0, 0])
        else:
            R = trimesh.transformations.rotation_matrix(np.arctan2(s, np.dot(z, dn)), axis / s)
        m.apply_transform(R)
        m.apply_translation((a + b) / 2)
        return self.add(m, group, material)

    def prism(self, group, material, poly_xz, y0, y1):
        """Extrude a 2D outline (list of (x, z)) from y0 to y1."""
        from shapely.geometry import Polygon
        m = trimesh.creation.extrude_polygon(Polygon(poly_xz), y1 - y0)  # extrudes along +z
        m.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
        # after rotation, polygon (x, y) -> (x, z=-y); flip z back
        m.apply_transform(np.diag([1, 1, -1, 1]))
        m.invert()  # the mirror flipped the winding
        m.apply_translation([0, y0, 0])
        return self.add(m, group, material)

    # ---- output ----------------------------------------------------
    def scene(self):
        sc = trimesh.Scene()
        groups = {}
        for (g, mname), ms in self.parts.items():
            m = trimesh.util.concatenate(ms)
            m.visual = trimesh.visual.TextureVisuals(material=self.mats[mname])
            groups.setdefault(g, []).append((mname, m))
        for g, items in groups.items():
            for mname, m in items:
                sc.add_geometry(m, node_name=f"{g}__{mname}", geom_name=f"{g}__{mname}")
        return sc

    def export(self, stem):
        sc = self.scene()
        sc.export(stem + ".glb")
        write_dae(self, stem + ".dae")
        tris = sum(len(g.faces) for g in sc.geometry.values())
        return sc, tris


def write_dae(builder, path):
    """COLLADA with metres declared, one node per group (a SketchUp group on import),
    readable geometry names and one shared material per surface type."""
    import collada
    from collada import material as cmat, source, geometry, scene, asset
    c = collada.Collada()
    c.assetInfo.unitname = "meter"
    c.assetInfo.unitmeter = 1.0
    c.assetInfo.upaxis = asset.UP_AXIS.Y_UP
    mats = {}
    for name, pbr in builder.mats.items():
        rgb = tuple(float(v) for v in pbr.baseColorFactor[:3]) + (1.0,)
        eff = cmat.Effect(f"{name}-effect", [], "lambert", diffuse=rgb)
        m = cmat.Material(f"{name}-material", name, eff)
        c.effects.append(eff); c.materials.append(m); mats[name] = m
    groups = {}
    for (g, mname), ms in builder.parts.items():
        groups.setdefault(g, []).append((mname, trimesh.util.concatenate(ms)))
    nodes = []
    for g, items in groups.items():
        children = []
        for mname, m in items:
            m.merge_vertices()
            gid = f"{g}-{mname}"
            v = np.asarray(m.vertices, dtype=np.float32).ravel()
            n = np.asarray(m.face_normals, dtype=np.float32)
            vs = source.FloatSource(gid + "-verts", v, ("X", "Y", "Z"))
            ns = source.FloatSource(gid + "-norms", n.ravel(), ("X", "Y", "Z"))
            geom = geometry.Geometry(c, gid, gid, [vs, ns])
            il = source.InputList()
            il.addInput(0, "VERTEX", "#" + gid + "-verts")
            il.addInput(1, "NORMAL", "#" + gid + "-norms")
            f = np.asarray(m.faces, dtype=np.int64)
            fi = np.arange(len(f))
            idx = np.stack([f[:, 0], fi, f[:, 1], fi, f[:, 2], fi], axis=1).ravel()
            tset = geom.createTriangleSet(idx, il, mname + "-sym")
            geom.primitives.append(tset)
            c.geometries.append(geom)
            mn = scene.MaterialNode(mname + "-sym", mats[mname], inputs=[])
            children.append(scene.GeometryNode(geom, [mn]))
        nodes.append(scene.Node(g, children=children))
    sc = scene.Scene("scene", nodes)
    c.scenes.append(sc)
    c.scene = sc
    c.write(path)


def frustum(r0, r1, h, sections):
    ang = np.linspace(0, 2 * np.pi, sections, endpoint=False)
    bot = np.c_[r0 * np.cos(ang), r0 * np.sin(ang), np.zeros(sections)]
    top = np.c_[r1 * np.cos(ang), r1 * np.sin(ang), np.full(sections, h)]
    v = np.vstack([bot, top, [[0, 0, 0], [0, 0, h]]])
    f = []
    for i in range(sections):
        j = (i + 1) % sections
        f += [[i, j, sections + j], [i, sections + j, sections + i]]
        f += [[2 * sections, j, i], [2 * sections + 1, sections + i, sections + j]]
    return trimesh.Trimesh(v, f, process=True)
