# Victoria Memorial Hall: textured model

`assets/locations/victoria-memorial/victoria_memorial_textured.glb` is Nehal's model (`victoria_3d_top_view_original.glb`) with:
- SketchUp's scale figure removed
- scaled to real size (56.08 m to the top of the angel; 82 x 128 m including the terrace) and centred
- one baked colour texture (`vm_atlas.jpg`, 4096 px) made from tiled stone textures, tinted per surface
  (white marble walls and dome, weathered flat roofs, terrace paving, plinth, bronze angel) and shaded with ambient
  occlusion so windows, arches and corners read as recesses

To redo it after Nehal changes the model: export her model to .glb, then
    python3 texture_vm.py          (needs trimesh, xatlas, embreex, pillow)
    node vm_finish.mjs vm_tex_raw.glb victoria_memorial_textured.glb
Paths at the top of texture_vm.py point to where the files live.

Textures: marble_01, large_floor_tiles_02 and white_plaster_02 by Rob Tuytel, Poly Haven (CC0).
