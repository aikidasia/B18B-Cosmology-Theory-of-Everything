import bpy
import bmesh
import math
import os


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color, roughness=0.4, metallic=0.1, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_vertex_color_gradient(obj, bottom_col, top_col):
    mesh = obj.data
    if not mesh.color_attributes:
        mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    col_attr = mesh.color_attributes.active_color
    zs = [v.co.z for v in mesh.vertices]
    min_z, max_z = (min(zs), max(zs)) if zs else (0.0, 1.0)
    span = max(max_z - min_z, 1e-4)
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index]
            t = (v.co.z - min_z) / span
            r = bottom_col[0] * (1 - t) + top_col[0] * t
            g = bottom_col[1] * (1 - t) + top_col[1] * t
            b = bottom_col[2] * (1 - t) + top_col[2] * t
            col_attr.data[loop_idx].color = (r, g, b, 1.0)


def ensure_uvs(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def ground_objects(objs):
    min_z = float("inf")
    for obj in objs:
        bpy.context.view_layer.update()
        for corner in obj.bound_box:
            w = obj.matrix_world @ bpy.mathutils.Vector(corner) if hasattr(bpy, "mathutils") else None
    import mathutils
    min_z = float("inf")
    for obj in objs:
        for corner in obj.bound_box:
            w = obj.matrix_world @ mathutils.Vector(corner)
            if w.z < min_z:
                min_z = w.z
    if min_z != float("inf"):
        for obj in objs:
            obj.location.z -= min_z


def build_surface_lab():
    clear_scene()
    objs = []

    mat_hull = make_material("LabHull", (0.76, 0.86, 0.96), roughness=0.35, metallic=0.25)
    mat_dark = make_material("LabTrim", (0.12, 0.18, 0.28), roughness=0.45, metallic=0.65)
    mat_glow = make_material("LabWindow", (0.2, 0.88, 1.0), roughness=0.1, metallic=0.1, emission=(0.25, 0.9, 1.0), emission_strength=2.2)
    mat_gold = make_material("LabGold", (1.0, 0.78, 0.28), roughness=0.25, metallic=0.85, emission=(1.0, 0.72, 0.2), emission_strength=1.4)

    # Support stilts (6 radial pillars)
    for i in range(6):
        ang = i * (math.pi * 2 / 6)
        r = 1.65
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.14, depth=0.9, location=(math.cos(ang) * r, math.sin(ang) * r, 0.45))
        p = bpy.context.active_object
        p.name = f"Stilt_{i}"
        p.data.materials.append(mat_dark)
        add_vertex_color_gradient(p, (0.5, 0.6, 0.75), (0.95, 0.98, 1.0))
        objs.append(p)

    # Lower octagonal deck platform
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=2.15, depth=0.32, location=(0, 0, 0.98))
    deck = bpy.context.active_object
    deck.name = "LabDeck"
    deck.data.materials.append(mat_dark)
    add_vertex_color_gradient(deck, (0.55, 0.65, 0.8), (0.95, 0.98, 1.0))
    objs.append(deck)

    # Main geodesic observatory body (beveled octagonal prism)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=1.85, depth=1.1, location=(0, 0, 1.68))
    body = bpy.context.active_object
    body.name = "LabBody"
    body.data.materials.append(mat_hull)
    add_vertex_color_gradient(body, (0.72, 0.82, 0.95), (1.0, 1.0, 1.0))
    objs.append(body)

    # Glowing observation window ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=1.9, depth=0.28, location=(0, 0, 1.78))
    win = bpy.context.active_object
    win.name = "LabWindows"
    win.data.materials.append(mat_glow)
    add_vertex_color_gradient(win, (0.8, 0.95, 1.0), (1.0, 1.0, 1.0))
    objs.append(win)

    # Upper dome cap
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.45, location=(0, 0, 2.22))
    dome = bpy.context.active_object
    dome.name = "LabDome"
    dome.scale = (1.0, 1.0, 0.52)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    dome.data.materials.append(mat_hull)
    add_vertex_color_gradient(dome, (0.75, 0.85, 0.98), (1.0, 1.0, 1.0))
    objs.append(dome)

    # Comms mast & golden beacon
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.07, depth=1.3, location=(0.8, 0.5, 2.8))
    mast = bpy.context.active_object
    mast.name = "CommsMast"
    mast.data.materials.append(mat_dark)
    add_vertex_color_gradient(mast, (0.6, 0.7, 0.85), (1.0, 1.0, 1.0))
    objs.append(mast)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.14, location=(0.8, 0.5, 3.5))
    beacon = bpy.context.active_object
    beacon.name = "LabBeacon"
    beacon.data.materials.append(mat_gold)
    add_vertex_color_gradient(beacon, (1.0, 0.85, 0.5), (1.0, 1.0, 0.9))
    objs.append(beacon)

    # Ice drill borehole collar in center
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.42, depth=0.95, location=(0, 0, 0.48))
    collar = bpy.context.active_object
    collar.name = "BoreholeCollar"
    collar.data.materials.append(mat_gold)
    add_vertex_color_gradient(collar, (0.75, 0.65, 0.4), (1.0, 0.92, 0.7))
    objs.append(collar)

    for obj in objs:
        ensure_uvs(obj)

    ground_objects(objs)

    bpy.ops.export_scene.gltf(
        filepath="/workspace/assets/models/surface_lab.glb",
        export_format="GLB",
        export_lights=False,
        export_vertex_color="ACTIVE",
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print("Exported assets/models/surface_lab.glb")


def build_dom_module():
    clear_scene()
    objs = []

    mat_glass = make_material("DomGlass", (0.52, 0.86, 1.0), roughness=0.12, metallic=0.1, emission=(0.15, 0.65, 0.95), emission_strength=0.65)
    mat_harness = make_material("DomHarness", (0.14, 0.2, 0.3), roughness=0.35, metallic=0.8)
    mat_pmt = make_material("DomPMT", (1.0, 0.76, 0.24), roughness=0.22, metallic=0.75, emission=(1.0, 0.72, 0.22), emission_strength=1.25)

    # Outer borosilicate sphere
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.5, location=(0, 0, 0.55))
    sphere = bpy.context.active_object
    sphere.name = "DomSphere"
    sphere.data.materials.append(mat_glass)
    add_vertex_color_gradient(sphere, (0.65, 0.85, 1.0), (1.0, 1.0, 1.0))
    objs.append(sphere)

    # Equatorial titanium harness belt
    bpy.ops.mesh.primitive_torus_add(major_radius=0.52, minor_radius=0.055, major_segments=16, minor_segments=8, location=(0, 0, 0.55))
    belt = bpy.context.active_object
    belt.name = "DomBelt"
    belt.data.materials.append(mat_harness)
    add_vertex_color_gradient(belt, (0.6, 0.7, 0.85), (1.0, 1.0, 1.0))
    objs.append(belt)

    # Bottom golden photomultiplier sensor cap
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.28, depth=0.18, location=(0, 0, 0.14))
    pmt = bpy.context.active_object
    pmt.name = "DomPMT"
    pmt.data.materials.append(mat_pmt)
    add_vertex_color_gradient(pmt, (0.9, 0.7, 0.3), (1.0, 0.95, 0.75))
    objs.append(pmt)

    # Top cable clamp
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.12, depth=0.22, location=(0, 0, 1.05))
    clamp = bpy.context.active_object
    clamp.name = "DomClamp"
    clamp.data.materials.append(mat_harness)
    add_vertex_color_gradient(clamp, (0.6, 0.7, 0.85), (1.0, 1.0, 1.0))
    objs.append(clamp)

    for obj in objs:
        ensure_uvs(obj)

    ground_objects(objs)

    bpy.ops.export_scene.gltf(
        filepath="/workspace/assets/models/dom_module.glb",
        export_format="GLB",
        export_lights=False,
        export_vertex_color="ACTIVE",
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print("Exported assets/models/dom_module.glb")


if __name__ == "__main__":
    build_surface_lab()
    build_dom_module()
