import bpy, os, sys, zipfile, tempfile, shutil, math, time
from mathutils import Vector

ROOT = '/home/anton/work/logika/logika-lab'
ZIP_PATH = os.path.join(ROOT, 'assets', 'source', 'Low Poly Household Items.zip')
OUT_DIR = os.path.join(ROOT, 'assets', 'room-models')
BACKUP_DIR = os.path.join(ROOT, 'assets', 'backups', 'room-models')
ARGS = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
FORCE = '--force' in ARGS

# id -> (category, fbx filename, scale)
MODELS = {
    # Kitchen
    'kitchen_cupboard_sink': ('Kitchen', 'Cupboard Sink.fbx', 0.2),
    'kitchen_cupboard_c': ('Kitchen', 'Cupboard C.fbx', 0.2),
    'kitchen_cupboard_d': ('Kitchen', 'Cupboard D.fbx', 0.2),
    'kitchen_cupboard_e': ('Kitchen', 'Cupboard E.fbx', 0.2),
    'kitchen_oven': ('Kitchen', 'Oven.fbx', 0.2),
    'kitchen_fridge_b': ('Kitchen', 'Fridge B.fbx', 0.2),
    'kitchen_microwave': ('Kitchen', 'Microwave.fbx', 0.2),
    'kitchen_kettle': ('Kitchen', 'Kettle.fbx', 0.15),
    'kitchen_toaster': ('Kitchen', 'Toaster.fbx', 0.15),
    'kitchen_knife_block': ('Kitchen', 'Knife Block.fbx', 0.18),
    'kitchen_kitchen_roll': ('Kitchen', 'Kitchen Roll.fbx', 0.2),
    'kitchen_blender': ('Kitchen', 'Blender.fbx', 0.15),
    'dining_table': ('Tables', 'Table A.fbx', 0.2),
    'dining_chair_a': ('Chairs', 'Chair A.fbx', 0.2),
    'dining_chair_b': ('Chairs', 'Chair B.fbx', 0.2),
    'misc_bowl': ('Miscellaneous', 'Bowl.fbx', 0.18),
    'misc_plate': ('Miscellaneous', 'Plate.fbx', 0.18),
    'misc_mug': ('Miscellaneous', 'Mug.fbx', 0.2),
    'misc_pot': ('Miscellaneous', 'Pot.fbx', 0.18),
    'misc_pan': ('Miscellaneous', 'Pan.fbx', 0.18),
    'misc_bin': ('Miscellaneous', 'Bin.fbx', 0.2),
    'misc_plant_a': ('Miscellaneous', 'Plant A.fbx', 0.2),
    'misc_radiator_a': ('Miscellaneous', 'Radiator A.fbx', 0.2),
    # Bathroom
    'bath_bath': ('Bathroom', 'Bath.fbx', 0.2),
    'bath_shower': ('Bathroom', 'Shower.fbx', 0.2),
    'bath_sink': ('Bathroom', 'Sink.fbx', 0.2),
    'bath_toilet': ('Bathroom', 'Toilet.fbx', 0.17),
    'bath_towel_holder': ('Bathroom', 'Towel Holder.fbx', 0.16),
    'bath_toilet_roll_holder': ('Bathroom', 'Toilet Roll Holder.fbx', 0.2),
    'bath_toilet_rolls': ('Bathroom', 'Toilet Rolls.fbx', 0.2),
    'bath_mirror_b': ('Miscellaneous', 'Mirror B.fbx', 0.2),
    'bath_washing_machine': ('Kitchen', 'Washing Machine.fbx', 0.2),
    'bath_radiator_b': ('Miscellaneous', 'Radiator B.fbx', 0.2),
    'bath_plant_b': ('Miscellaneous', 'Plant B.fbx', 0.2),
    'bath_bin': ('Miscellaneous', 'Bin.fbx', 0.16),
    'misc_light_switch': ('Miscellaneous', 'Light Switch.fbx', 0.18),
    'misc_ceiling_light': ('Lights', 'Ceiling Light.fbx', 0.16),
}

ONLY = [a for a in ARGS if a in MODELS]

PALETTE = {
    'White': (0.965, 0.925, 0.86),
    'Grey': (0.74, 0.69, 0.63),
    'Grey 2': (0.40, 0.36, 0.33),
    'Blue': (0.49, 0.66, 0.79),
    'Blue 2': (0.36, 0.72, 0.66),
    'Brown': (0.64, 0.43, 0.29),
    'Brown 2': (0.79, 0.59, 0.42),
    'Red': (0.79, 0.39, 0.29),
}

def to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def recolor():
    done = set()
    for mat in bpy.data.materials:
        if mat in done:
            continue
        done.add(mat)
        base = mat.name.split('.')[0]
        rgb = PALETTE.get(base)
        if not rgb:
            continue
        lin = tuple(to_linear(v) for v in rgb)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        if bsdf:
            bsdf.inputs['Base Color'].default_value = (lin[0], lin[1], lin[2], 1.0)
            bsdf.inputs['Roughness'].default_value = 0.72
            if 'Metallic' in bsdf.inputs:
                bsdf.inputs['Metallic'].default_value = 0.0
        mat.diffuse_color = (lin[0], lin[1], lin[2], 1.0)

def convert_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    tmpdir = tempfile.mkdtemp(prefix='ankers-')
    with zipfile.ZipFile(ZIP_PATH) as z:
        z.extractall(tmpdir)
    for model_id, (category, filename, scale) in MODELS.items():
        if ONLY and model_id not in ONLY:
            continue
        out_path = os.path.join(OUT_DIR, model_id + '.glb')
        if os.path.exists(out_path) and not FORCE:
            print('SKIP', model_id, 'exists (use --force)')
            continue
        fb_path = os.path.join(tmpdir, 'Low Poly Furniture', category, filename)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.fbx(filepath=fb_path)
        meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        if not meshes:
            print('MISSING MESH', model_id)
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1:
            bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        obj.name = model_id
        obj.data.name = model_id
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        # Normalize: scale, center footprint at origin, bottom at Z=0
        obj.scale = (scale, scale, scale)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bpy.context.view_layer.update()
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        mn = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
        mx = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
        obj.location.x -= (mn.x + mx.x) / 2
        obj.location.y -= (mn.y + mx.y) / 2
        obj.location.z -= mn.z
        bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
        recolor()
        dims = (mx.x - mn.x, mx.y - mn.y, mx.z - mn.z)
        mesh = obj.data
        mesh.calc_loop_triangles()
        tris = len(mesh.loop_triangles)
        if os.path.exists(out_path):
            os.makedirs(BACKUP_DIR, exist_ok=True)
            stamp = time.strftime('%Y-%m-%d_%H-%M-%S')
            shutil.copy2(out_path, os.path.join(BACKUP_DIR, model_id + '-' + stamp + '.glb'))
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format='GLB',
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_materials='EXPORT'
        )
        print('OK', model_id, 'tris', tris, 'dims', [round(v, 2) for v in dims])
    shutil.rmtree(tmpdir, ignore_errors=True)

convert_all()
