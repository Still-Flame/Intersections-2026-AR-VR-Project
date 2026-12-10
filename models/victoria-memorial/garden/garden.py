"""Garden plane and planting for Victoria Memorial Hall (model frame: x across, z along the long axis, metres).
The plane is textured from the Esri aerial photo, turned to match the model. Trees are placed where the photo
shows tree canopy, hedges along the edges of the garden paths."""
import numpy as np, json
from PIL import Image, ImageFilter
from scipy import ndimage
SAT = '/mnt/user-data/uploads/Kolkata-AR-Exhibit/assets/targets/source/01_victoria_memorial_target_print.jpg'
MPP = 420 / 2400                 # metres per pixel of the print image
THETA = np.radians(80.7)         # yawDeg of the model on the map
BX, BZ = 2.0, -11.1              # building centre relative to the image centre (m, z towards the bottom)
HALF, RES = 95.0, 1024           # plane covers -95..95 m
sat = np.asarray(Image.open(SAT).convert('RGB')).astype(np.float32)
H, W, _ = sat.shape
# model-frame grid; texture row 0 = model z = -HALF (glTF v=0 at the top)
xs = np.linspace(-HALF, HALF, RES); zs = np.linspace(-HALF, HALF, RES)
X, Z = np.meshgrid(xs, zs)
xr = X * np.cos(THETA) + Z * np.sin(THETA)
zr = -X * np.sin(THETA) + Z * np.cos(THETA)
px = W / 2 + (xr + BX) / MPP; py = H / 2 + (zr + BZ) / MPP
img = np.stack([ndimage.map_coordinates(sat[:, :, c], [py, px], order=1) for c in range(3)], -1)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save('garden_raw.jpg', quality=90)

# ---------- classify ----------
r, g, b = img[..., 0], img[..., 1], img[..., 2]
lum = img.mean(-1)
greenness = g - (r + b) / 2
var = ndimage.uniform_filter(lum ** 2, 9) - ndimage.uniform_filter(lum, 9) ** 2
pathlike = (r > g - 6) & (lum > 120)                      # pale pink/beige gravel paths
veg = greenness > 6
dark = (greenness > 4) & (lum < 56)
dark = ndimage.binary_opening(dark, iterations=1)
terrace = (np.abs(X) < 45) & (np.abs(Z) < 68)            # the building and its plinth sit here
canopy = ndimage.binary_opening(dark, iterations=5)       # blobs wider than ~2 m: tree crowns
canopy = ndimage.binary_closing(canopy, iterations=2) & ~terrace
lab, n = ndimage.label(canopy); sizes = ndimage.sum(canopy, lab, range(1, n + 1))
canopy = np.isin(lab, np.nonzero((sizes > 60) & (sizes < 9000))[0] + 1)   # crowns, not whole dark lawns
path0 = ndimage.binary_opening(pathlike & ~terrace, iterations=2)
lab, n = ndimage.label(path0); sizes = ndimage.sum(path0, lab, range(1, n + 1))
path0 = np.isin(lab, np.nonzero(sizes > 3000)[0] + 1)    # the main gravel paths only
# hedges: a strip of lawn 0.6-1.2 m in from each path edge (clipped hedges line the paths)
near = ndimage.binary_dilation(path0, iterations=6) & ~ndimage.binary_dilation(path0, iterations=3)
hedge = near & veg & ~ndimage.binary_dilation(canopy, iterations=4) & ~terrace
lawn = veg & ~canopy & ~hedge
path = ndimage.binary_opening(pathlike & ~terrace, iterations=2)
edge = hedge
m = np.zeros((RES, RES, 3), np.uint8); m[lawn] = (60, 160, 60); m[canopy] = (10, 70, 10); m[path] = (220, 180, 160); m[edge] = (250, 250, 0); m[terrace] = (120, 120, 120)
Image.fromarray(m).save('garden_classes.png')

# ---------- trees: Poisson-disc samples inside the canopy ----------
rng = np.random.default_rng(5)
step = 2 * HALF / (RES - 1)
cand = np.argwhere(ndimage.binary_erosion(canopy, iterations=3))
rng.shuffle(cand)
trees = []
for (iy, ix) in cand:
    x, z = xs[ix], zs[iy]
    if all((x - t[0]) ** 2 + (z - t[1]) ** 2 > 7.0 ** 2 for t in trees):
        # crown size from how much canopy surrounds the point
        local = canopy[max(0, iy - 30):iy + 30, max(0, ix - 30):ix + 30].mean()
        trees.append((round(float(x), 2), round(float(z), 2), round(float(7 + 6 * local + rng.random() * 3), 2), int(rng.integers(0, 3)), round(float(rng.random() * 360))))
# ---------- hedges: points along path edges every ~1.6 m ----------
pts = np.argwhere(edge)
rng.shuffle(pts)
hedges = []
grid = {}
for (iy, ix) in pts:
    x, z = xs[ix], zs[iy]
    k = (int(x // 1.3), int(z // 1.3))
    if k in grid: continue
    grid[k] = 1; hedges.append((round(float(x), 2), round(float(z), 2)))
json.dump({'trees': trees, 'hedges': hedges, 'half': HALF}, open('planting.json', 'w'))
print('trees', len(trees), 'hedge blocks', len(hedges))
# a softened copy of the photo for the plane: blur the tree crowns a little so the 3D trees carry them
soft = np.asarray(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
lawncol = np.array([96, 128, 70], np.float32)
cm = ndimage.gaussian_filter((canopy | hedge).astype(np.float32), 2)[..., None]
out = soft * (1 - 0.55 * cm) + lawncol * 0.55 * cm            # under the crowns: shaded grass, not flat tree tops
Image.fromarray(np.clip(out * 1.05, 0, 255).astype(np.uint8)).save('garden_plane.jpg', quality=88)
