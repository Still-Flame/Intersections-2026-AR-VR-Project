# Victoria Memorial gardens

- `garden.py` turns the Esri aerial photo into the garden plane (`garden_plane.jpg`, 190 m square, turned to match
  the model) and finds where to plant: trees where the photo shows tree crowns, hedges along the main gravel paths
  (`planting.json`).
- `plants.py` makes the low-poly tree and hedge models (`tree_0-2.glb`, `hedge.glb`).
- `garden_compose.mjs` puts the textured hall, the plane, 67 trees and about 1,500 hedge blocks into
  `victoria_memorial_garden.glb` (trees and hedges are instanced, so they draw in a few calls).

Rebuild: python3 garden.py && python3 plants.py && node garden_compose.mjs victoria_memorial_textured.glb victoria_memorial_garden.glb
Aerial imagery: Esri, Maxar, Earthstar Geographics.
