# Naija Legends Rush – Blender assets (headless, CPU)
Blender 4.5.17 LTS (official Linux tarball, ./blender-4.5.17-linux-x64/blender -b). Cycles, 48 spp, OIDN denoise, 'Standard' view transform.
- scripts/nlr_lib.py shared helpers; danfo.py keke.py okada.py billboard.py buildings.py road.py (+road_post.py) macaulay.py
- scripts/run_all.sh renders every PNG and exports every GLB (set NLR_GLB=1 for GLB mode: simple PBR, no procedural textures)
- renders/ transparent PNG sprites; glb/ game GLBs (+_stats.log); glb-check/ re-imported GLB test renders
- Vehicles/characters face +Y in Blender = -Z in glTF/three.js (i.e. running away from a camera on +Z). Z-up Blender -> Y-up glTF.
- Billboard: renders/_billboard_face.json has the ad-face corner quad; scripts/composite_ad.py ad.png out.png composites a brand image. In the GLB the face is its own node 'ad_face' (UV 0-1, neutral grey material 'ad_face_material') – swap its texture at runtime.
- Macaulay clips (30 fps): Run 1-25 loop, Jump 1-28, Slide 1-28, Idle 1-61 loop. Bones: root, hips, spine, chest, neck, head, upper_arm/lower_arm/hand .L/.R, thigh/shin/foot .L/.R (L = -X because he faces +Y).
