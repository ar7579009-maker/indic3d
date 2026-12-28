# Run:        blender -b -P tools/make_spin.py -- model.glb model.spin
# Quick test: blender -b -P tools/make_spin.py -- model.glb model.spin --test
# Frames are kept in model.spin.frames so an interrupted run resumes. Delete that folder if you change the model.
import bpy, sys, os, math, json, struct
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index("--")+1:]
src, out = os.path.abspath(args[0]), os.path.abspath(args[1])
TEST = "--test" in args
ANGLES, HEIGHTS = 72, list(range(-20, 61, 10))
SIZE, SS, SAMPLES, QUALITY = 720, 1 if TEST else 2, 4 if TEST else 48, 80
work = out + (".test-frames" if TEST else ".frames")
os.makedirs(work, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
points = [obj.matrix_world @ Vector(corner) for obj in scene.objects if obj.type == "MESH" for corner in obj.bound_box]
if not points:
    raise RuntimeError("The model has no mesh objects to render.")
lo = Vector([min(point[i] for point in points) for i in range(3)])
hi = Vector([max(point[i] for point in points) for i in range(3)])
mid, radius = (lo + hi) / 2, (hi - lo).length / 2
camera = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.lens = 70
distance = radius / math.sin(camera.data.angle / 2) * 1.05
camera.data.clip_start, camera.data.clip_end = distance / 100, distance * 4
for rotation, power in (((45, 0, 30), 3.0), ((60, 0, -120), 1.5)):
    light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    scene.collection.objects.link(light)
    light.data.energy = power
    light.rotation_euler = [math.radians(angle) for angle in rotation]
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.3, 0.3, 0.32, 1)
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.render.resolution_x = scene.render.resolution_y = SIZE * SS
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

FONT = {
    "I": "111 010 010 010 111", "N": "101 111 111 111 101", "D": "110 101 101 101 110",
    "C": "111 100 100 100 111", "3": "111 001 111 001 111", "P": "111 101 111 100 100",
    "R": "110 101 110 101 101", "E": "111 100 111 100 111", "V": "101 101 101 101 010",
    "W": "101 101 111 111 101", " ": "000 000 000 000 000",
}
rows = [np.array([[int(bit) for bit in FONT[ch].split()[y]] + [0] for ch in "INDIC3D PREVIEW"]).ravel() for y in range(5)]
word = np.kron(np.array(rows, np.float32), np.ones((3, 3), np.float32))
mark = np.zeros((SIZE, SIZE), np.float32)
for n, y in enumerate(range(SIZE // 8, SIZE - word.shape[0], SIZE // 4)):
    for x in range((n * 70) % 140, SIZE - word.shape[1], word.shape[1] + 120):
        mark[y:y + word.shape[0], x:x + word.shape[1]] = word

def finish(png, webp):
    image = bpy.data.images.load(png)
    pixels = np.empty(len(image.pixels), np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    pixels = pixels.reshape(SIZE * SS, SIZE * SS, 4)
    pixels[..., :3] *= pixels[..., 3:]
    pixels = pixels.reshape(SIZE, SS, SIZE, SS, 4).mean((1, 3))
    pixels[..., :3] /= np.maximum(pixels[..., 3:], 1e-6)
    watermark = (mark[::-1] * 0.25)[..., None]
    pixels[..., :3] = pixels[..., :3] * (1 - watermark) + watermark
    result = bpy.data.images.new("o", SIZE, SIZE, alpha=True)
    result.pixels.foreach_set(pixels.astype(np.float32).ravel())
    result.file_format = "WEBP"
    result.filepath_raw = webp
    result.save(quality=QUALITY)
    bpy.data.images.remove(result)

files = []
for elevation, degrees in enumerate(HEIGHTS):
    for angle in range(ANGLES):
        webp = os.path.join(work, f"e{elevation}_a{angle:02d}.webp")
        files.append(webp)
        if os.path.exists(webp):
            continue
        azimuth, tilt = math.radians(angle * 360 / ANGLES), math.radians(degrees)
        camera.location = mid + distance * Vector((math.cos(tilt) * math.sin(azimuth),
                                                    -math.cos(tilt) * math.cos(azimuth), math.sin(tilt)))
        camera.rotation_euler = (mid - camera.location).to_track_quat("-Z", "Y").to_euler()
        png = os.path.join(work, "render.png")
        scene.render.filepath = png
        bpy.ops.render.render(write_still=True)
        finish(png, webp + ".part.webp")
        os.replace(webp + ".part.webp", webp)
        print(f"VIEW {len(files)}/{ANGLES * len(HEIGHTS)}", flush=True)

blobs = []
for filename in files:
    with open(filename, "rb") as stream:
        blobs.append(stream.read())
header = json.dumps({
    "angles": ANGLES,
    "heights": len(HEIGHTS),
    "size": SIZE,
    "lengths": [len(blob) for blob in blobs],
}).encode()
with open(out, "wb") as stream:
    stream.write(struct.pack("<I", len(header)) + header + b"".join(blobs))
print(f"DONE {out} ({os.path.getsize(out) / 1e6:.1f} MB)")
