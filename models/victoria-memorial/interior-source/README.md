# Victoria Memorial Hall interior

`victoria-memorial_GLB.glb` is Lakshmi's interior as sent (13 MB): the round hall under the main dome with the statue of
Queen Victoria, the 16 columns, the balcony, the dome paintings and visitors. 29.6 m across, 40 m tall, floor at y = 0.

The exhibit loads `assets/locations/victoria-memorial/queens_hall_interior.glb` (6.6 MB), made with the scripts in
`models/indian-museum/build/` (textures to 1024 px JPEG, parts merged, then meshopt compression):

    node slim.mjs victoria-memorial_GLB.glb qh_s.glb 1 0 1024
    node mo.mjs qh_s.glb queens_hall_interior.glb
