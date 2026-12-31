import bpy, os, sys, zipfile, tempfile, shutil, time, re, json, unicodedata
from mathutils import Vector

ROOT = '/home/anton/work/logika/logika-lab'
SRC = os.path.join(ROOT, 'assets', 'source')
OUT_DIR = os.path.join(ROOT, 'static', 'pack-assets')
BACKUP_DIR = os.path.join(ROOT, 'assets', 'backups', 'pack-assets')
CATALOG_TS = os.path.join(ROOT, 'src', 'lib', 'game', 'packCatalog.ts')

ARCHIVES = {
    'home': 'VNB Low Poly Home Set.zip',
    'gaming': 'VNB Low Poly Gaming Set.zip',
    'xmas': 'VNB-Leo Low Poly Xmas Mini Set.zip',
    'office': 'VNB Low Poly Office Set V1.1.0.zip',
}
PACK_TITLES = {
    'home': 'Home Set',
    'gaming': 'Gaming Set',
    'xmas': 'Xmas Mini Set',
    'office': 'Office Set',
}

ARGS = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
FORCE = '--force' in ARGS
PACK_FILTERS = [a for a in ARGS if a in ARCHIVES]

def slugify(text):
    s = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode('ascii')
    s = s.lower().replace('&', ' and ')
    s = re.sub(r'[^a-z0-9]+', '_', s).strip('_')
    return s or 'model'

def categorize(pack, name):
    n = name.lower()
    if pack == 'gaming':
        if any(k in n for k in ['chair', 'shelf', 'library', 'desk', 'table', 'sofa', 'bed', 'dresser', 'drawer']):
            return 'Меблі'
        if any(k in n for k in ['console', 'controller', 'game_', 'expositor', 'cartridge']):
            return 'Консолі та ігри'
        if any(k in n for k in ['tv', 'monitor', 'pc_', 'keyboard', 'mouse', 'headset', 'mic', 'web_cam', 'speaker', 'tripod', 'green_screen', 'ring_lamp', 'tube_lamp', 'lamp', 'light', 'cable', 'power']):
            return 'ПК та стрім'
        if any(k in n for k in ['plant', 'poster', 'deco', 'soda', 'figure', 'box', 'trophy']):
            return 'Декор'
        return 'Різне'
    if pack == 'office':
        if any(k in n for k in ['desk', 'chair', 'stool', 'table', 'shelf', 'counter', 'cabinet', 'lamp', 'sofa', 'bench', 'drawer']):
            return 'Меблі'
        if any(k in n for k in ['pencil', 'pen', 'paper', 'notepad', 'marker', 'eraser', 'stapler', 'tape', 'sticknote', 'sticky', 'office_files', 'file', 'book', 'folder', 'clip']):
            return 'Канцелярія'
        if any(k in n for k in ['monitor', 'pc', 'laptop', 'printer', 'projector', 'phone', 'keyboard', 'mouse', 'router', 'microwave', 'watercup', 'clock', 'speaker']):
            return 'Техніка'
        if any(k in n for k in ['wall', 'floor', 'door', 'window', 'roof', 'column', 'board']):
            return 'Будівництво'
        if any(k in n for k in ['rug', 'painting', 'plant', 'nature', 'poster', 'fruit', 'deco', 'trash', 'bin']):
            return 'Декор'
        if any(k in n for k in ['lamp', 'light', 'fan']):
            return 'Освітлення'
        return 'Офіс'
    if pack == 'xmas':
        if any(k in n for k in ['tree', 'bush', 'log', 'rock', 'snow ball', 'fireplace', 'chopped']):
            return 'Ялинки та природа'
        if any(k in n for k in ['gift', 'bow', 'boot']):
            return 'Подарунки'
        if any(k in n for k in ['candy', 'chocolate', 'gingerbread', 'marshmallow', 'cookie', 'carrot', 'cup', 'plate']):
            return 'Солодощі та посуд'
        if any(k in n for k in ['toy', 'snow globe', 'figure']):
            return 'Іграшки'
        if any(k in n for k in ['table', 'candle', 'painting', 'hat', 'button', 'stick']):
            return 'Декор'
        return 'Різдво'
    # home
    if any(k in n for k in ['wall', 'floor', 'roof', 'door', 'window', 'stairs', 'column', 'terrain', 'fence', 'garden', 'brick', 'tile', 'frame ac', 'border']):
        return 'Будівництво'
    if any(k in n for k in ['bathtub', 'toilet', 'shower', 'faucet', 'towel', 'toothbrush', 'washing product', 'mirror']):
        return 'Ванна'
    if any(k in n for k in ['fridge', 'freezer', 'toaster', 'kettle', 'microwave', 'oven', 'stove', 'cooker', 'coffee', 'blender', 'mixer', 'dishwasher', 'cutting board', 'cup', 'mug', 'plate', 'fork', 'spoon', 'knife', 'bowl', 'pot', 'pan', 'bread', 'milk', 'food', 'jar', 'bottle', 'counter', 'kitchen', 'washing machine', 'dryer', 'faucet']):
        return 'Кухня'
    if any(k in n for k in ['lamp', 'light', 'chandelier', 'ceiling fan', 'blinds', 'curtains', 'candle']):
        return 'Світло'
    if any(k in n for k in ['tv', 'laptop', 'phone', 'computer', 'pc', 'speaker', 'radio', 'console', 'controller', 'camera', 'wifi', 'doorbell', 'monitor', 'keyboard', 'mouse', 'calculator']):
        return 'Електроніка'
    if any(k in n for k in ['sofa', 'chair', 'table', 'bed', 'wardrobe', 'shelf', 'drawer', 'cabinet', 'cupboard', 'counter', 'bench', 'stool', 'dresser', 'nightstand', 'bookcase', 'book']):
        return 'Меблі'
    if any(k in n for k in ['plant', 'flower', 'vase', 'painting', 'picture', 'poster', 'clock', 'rug', 'carpet', 'frame', 'book', 'box', 'basket', 'mirror', 'candle', 'toy', 'deco']):
        return 'Декор'
    if any(k in n for k in ['toy', 'car', 'plane']):
        return 'Іграшки'
    if any(k in n for k in ['wrench', 'tool', 'bin', 'trash', 'ladder', 'broom', 'tire', 'hose', 'grill', 'box', 'tape']):
        return 'Різне'
    return 'Дім'

def relink_textures(tex_dir):
    files = {}
    aliases = {}
    for f in os.listdir(tex_dir):
        if not f.lower().endswith(('.png', '.jpg', '.jpeg')):
            continue
        path = os.path.join(tex_dir, f)
        low = f.lower()
        files[low] = path
        norm = low.replace(' ', '').replace('_', '').replace('-', '')
        if norm.startswith('vnb'):
            norm = norm[3:]
        aliases.setdefault(norm, path)
        stem_norm = os.path.splitext(norm)[0]
        aliases.setdefault(stem_norm, path)
    for img in list(bpy.data.images):
        raw = (img.filepath or '').replace('\\', '/')
        base = os.path.basename(raw).lower()
        if not base:
            continue
        cand = files.get(base)
        if not cand:
            norm = base.replace(' ', '').replace('_', '').replace('-', '')
            if norm.startswith('vnb'):
                norm = norm[3:]
            cand = aliases.get(norm) or aliases.get(os.path.splitext(norm)[0])
        if not cand:
            stem = os.path.splitext(base)[0]
            cand = next((v for k, v in files.items() if os.path.splitext(k)[0] == stem), None)
        if not cand and 'palette' in base:
            cand = next((v for k, v in sorted(aliases.items()) if 'palette' in k), None)
        if cand:
            try:
                img.filepath = cand
                img.source = 'FILE'
                img.reload()
            except Exception:
                pass
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            if node.type == 'TEX_IMAGE' and node.image:
                w, h = node.image.size[:]
                if 0 < w <= 32 and 0 < h <= 32:
                    node.interpolation = 'Closest'

def mesh_stats(mesh):
    mesh.calc_loop_triangles()
    tris = len(mesh.loop_triangles)
    return tris

def export_mesh_object(obj, out_path, entry):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials='EXPORT'
    )

def normalize_object(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    mx = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    dims = [round(mx.x - mn.x, 3), round(mx.y - mn.y, 3), round(mx.z - mn.z, 3)]
    obj.location.x -= (mn.x + mx.x) / 2
    obj.location.y -= (mn.y + mx.y) / 2
    obj.location.z -= mn.z
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    return dims

def process_fbx(pack, src_path, tex_dir, name):
    out_id = pack + '__' + slugify(name)
    out_path = os.path.join(OUT_DIR, out_id + '.glb')
    entry = {
        'id': out_id,
        'name': name,
        'pack': pack,
        'packTitle': PACK_TITLES[pack],
        'category': categorize(pack, name),
        'tris': 0,
        'dims': [0, 0, 0],
        'url': '/api/client/pack-assets/' + out_id,
    }
    if os.path.exists(out_path) and not FORCE:
        return entry, False
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=src_path)
    relink_textures(tex_dir)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes:
        return None, False
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = out_id
    obj.data.name = out_id
    dims = normalize_object(obj)
    entry['dims'] = dims
    entry['tris'] = mesh_stats(obj.data)
    if os.path.exists(out_path):
        os.makedirs(BACKUP_DIR, exist_ok=True)
        stamp = time.strftime('%Y-%m-%d_%H-%M-%S')
        shutil.copy2(out_path, os.path.join(BACKUP_DIR, out_id + '-' + stamp + '.glb'))
    export_mesh_object(obj, out_path, entry)
    entry['bytes'] = os.path.getsize(out_path)
    return entry, True

def process_xmas(src_path, tex_dir):
    entries = []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=src_path)
    relink_textures(tex_dir)
    originals = [o for o in list(bpy.context.scene.objects) if o.type == 'MESH']
    for original in sorted(originals, key=lambda o: o.name):
        name = original.name
        out_id = 'xmas__' + slugify(name)
        out_path = os.path.join(OUT_DIR, out_id + '.glb')
        entry = {
            'id': out_id,
            'name': name,
            'pack': 'xmas',
            'packTitle': PACK_TITLES['xmas'],
            'category': categorize('xmas', name),
            'tris': 0,
            'dims': [0, 0, 0],
            'url': '/api/client/pack-assets/' + out_id,
        }
        if os.path.exists(out_path) and not FORCE:
            entries.append(entry)
            continue
        mesh = original.data.copy()
        mesh.transform(original.matrix_world)
        mesh.calc_loop_triangles()
        entry['tris'] = len(mesh.loop_triangles)
        xs = [v.co.x for v in mesh.vertices]
        ys = [v.co.y for v in mesh.vertices]
        zs = [v.co.z for v in mesh.vertices]
        if not xs:
            bpy.data.meshes.remove(mesh)
            continue
        mnx, mxx = min(xs), max(xs)
        mny, mxy = min(ys), max(ys)
        mnz, mxz = min(zs), max(zs)
        entry['dims'] = [round(mxx - mnx, 3), round(mxy - mny, 3), round(mxz - mnz, 3)]
        import mathutils
        mat = mathutils.Matrix.Translation((-(mnx + mxx) / 2, -(mny + mxy) / 2, -mnz))
        mesh.transform(mat)
        temp = bpy.data.objects.new(out_id, mesh)
        bpy.context.scene.collection.objects.link(temp)
        temp.name = out_id
        mesh.name = out_id
        if os.path.exists(out_path):
            os.makedirs(BACKUP_DIR, exist_ok=True)
            stamp = time.strftime('%Y-%m-%d_%H-%M-%S')
            shutil.copy2(out_path, os.path.join(BACKUP_DIR, out_id + '-' + stamp + '.glb'))
        export_mesh_object(temp, out_path, entry)
        entry['bytes'] = os.path.getsize(out_path)
        bpy.data.objects.remove(temp, do_unlink=True)
        bpy.data.meshes.remove(mesh)
        entries.append(entry)
    return entries

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    tmpdir = tempfile.mkdtemp(prefix='vnbp-')
    for pack, archive in ARCHIVES.items():
        if PACK_FILTERS and pack not in PACK_FILTERS:
            continue
        with zipfile.ZipFile(os.path.join(SRC, archive)) as z:
            z.extractall(os.path.join(tmpdir, pack))
    entries = []
    done = 0
    for pack in ['home', 'gaming', 'office']:
        if PACK_FILTERS and pack not in PACK_FILTERS:
            continue
        pack_root = os.path.join(tmpdir, pack)
        fbx_dir = None
        tex_dir = None
        for dirpath, dirnames, filenames in os.walk(pack_root):
            if os.path.basename(dirpath) == 'Separated' and any(f.lower().endswith('.fbx') for f in filenames):
                fbx_dir = dirpath
            if os.path.basename(dirpath) == 'Textures':
                tex_dir = dirpath
        if not fbx_dir:
            fbx_dir = os.path.join(pack_root, 'FBX', 'Separated')
        if not tex_dir:
            tex_dir = os.path.join(pack_root, 'Textures')
        files = sorted(f for f in os.listdir(fbx_dir) if f.lower().endswith('.fbx'))
        print('PACK', pack, 'models', len(files), flush=True)
        for f in files:
            name = os.path.splitext(f)[0]
            entry, changed = process_fbx(pack, os.path.join(fbx_dir, f), tex_dir, name)
            if entry:
                entries.append(entry)
            done += 1
            if done % 25 == 0:
                print('PROGRESS', done, flush=True)
    if (not PACK_FILTERS) or ('xmas' in PACK_FILTERS):
        xmas_root = os.path.join(tmpdir, 'xmas')
        xmas_entries = process_xmas(
            os.path.join(xmas_root, 'Models (FBX)', 'ChristmasSet.fbx'),
            os.path.join(xmas_root, 'Textures')
        )
        entries.extend(xmas_entries)
        print('XMAS models', len(xmas_entries), flush=True)
    entries.sort(key=lambda e: (e['pack'], e['category'], e['name']))
    # Only rewrite catalog on full run or merge existing catalog if filtered
    if PACK_FILTERS and os.path.exists(CATALOG_TS):
        print('Filtered run: catalog not rewritten')
    else:
        ts = """export type PackCatalogEntry = {
	id: string;
	name: string;
	pack: 'home' | 'gaming' | 'office' | 'xmas';
	packTitle: string;
	category: string;
	tris: number;
	dims: [number, number, number];
	bytes?: number;
	url: string;
};

export const PACK_CATALOG: PackCatalogEntry[] = """ + json.dumps(entries, ensure_ascii=False, indent=2) + """;

export const PACK_CATEGORIES: string[] = Array.from(new Set(PACK_CATALOG.map((entry) => entry.category)));
"""
        with open(CATALOG_TS, 'w', encoding='utf-8') as fh:
            fh.write(ts)
        print('CATALOG entries', len(entries), flush=True)
    shutil.rmtree(tmpdir, ignore_errors=True)
    total = sum(e.get('bytes', 0) for e in entries)
    print('DONE entries', len(entries), 'total_mb', round(total / 1048576, 2), flush=True)

main()
