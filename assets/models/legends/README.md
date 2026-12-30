# Legend models (Tripo)

Put a legend's GLB in this folder and list it in `manifest.json`. The game then uses it instead of the recoloured stand-in. A legend that is not listed keeps the stand-in, so they can be replaced one at a time.

```json
{
  "legends": {
    "moremi": {
      "model": "moremi.glb",
      "clips": { "Run": "moremi_run.glb", "Jump": "moremi_jump.glb", "Slide": "moremi_slide.glb", "Idle": "moremi_idle.glb" },
      "yaw": 180,
      "height": 1.7
    }
  }
}
```

Ids: `macaulay`, `moremi`, `amina`, `funmilayo`, `jaja`.

- `model`: the character. Any size: it is scaled to `height` metres (default 1.8), centred, and stood on the road.
- `yaw`: degrees to turn it. The runner must show their back to the camera. Tripo models usually face the viewer, so start with `180`.
- `clips`: optional, one GLB per move, each holding that one animation on the same skeleton. Tripo exports one animation per file, so this is the usual layout. If `model` already holds clips named run, jump, slide or idle, they are picked up and `clips` is not needed.
- `animations`: optional, another legend's GLB to borrow run, jump and idle from. Works when both were rigged in Tripo with the Mixamo skeleton (same bone names); only the turns are copied, so the borrower keeps its own proportions. This is how the shipped legends work: `moremi.glb` holds the animations and the other four borrow them, so a new legend only needs Tripo's retopology (20,000 triangles), auto rig and a GLB export with the skeleton.
- `glow`: optional, 0 to 1 (default 0.3). How much the costume lights itself, since the camera sees the runner's shaded back. Raise it for dark outfits.
- `scale`: optional fixed scale, for a rig whose measured height comes out wrong. `lift`: optional metres to raise it.

Missing moves still work. No run clip: the model bounces. No slide clip: it squashes down. No jump clip: the run clip plays in the air. So an unrigged Tripo model is playable as soon as it is dropped in.

## Making one in Tripo

1. Generate from the prompt below (text to 3D), or from a front-view picture (image to 3D) for more control.
2. Ask for an A-pose or T-pose. Rigging fails on crossed arms, long capes and props held across the body.
3. In Tripo Studio: Rig, then Animate. Apply Run, Jump, Slide (or the closest: roll, dive) and Idle, exporting a GLB after each.
4. Export GLB at 20,000 faces or fewer with a 1024 texture. Five characters at that size keep the game light on phones.

## Prompts

One shared style line keeps the cast looking like one game:

> Stylised 3D game character, chunky toy-like proportions, large head, smooth simple shapes, bright flat colours, full body, standing in A-pose, arms away from the body, neutral face, plain background.

Add the character line after it. These are respectful stylised figures, not likenesses.

- **Herbert Macaulay**: elderly Nigerian gentleman of the 1920s, white hair and large white moustache, round glasses, cream three-piece suit, white shirt, dark bow tie, brown shoes.
- **Queen Moremi**: Yoruba queen of ancient Ile-Ife, orange-red wrapper and blouse, gold crown, coral bead necklaces and bracelets, bare arms, sandals.
- **Queen Amina**: Hausa warrior queen of Zazzau, deep blue tunic and trousers, white turban, leather chest armour, gold trim, riding boots. No weapon in hand.
- **Funmilayo Ransome-Kuti**: Nigerian woman activist of the 1950s, green ankara-print buba and wrapper, matching gele head tie, round glasses, flat shoes.
- **Jaja of Opobo**: Niger Delta merchant king of the 1880s, heavy build, dark royal robe with gold embroidery, round embroidered cap, coral beads, leather shoes.

Negative prompt: `weapon in hand, cape, crossed arms, sitting, extra limbs, text, base, pedestal`.

## Scenery

The street models in `assets/models/` can be replaced the same way by overwriting the file with a Tripo GLB of the same name, but they are not rescaled. Match these sizes in metres (wide by tall by long): danfo 2.6 by 3.6 by 5.2 including its roof load; keke 1.6 by 1.8 by 3.2; okada with rider 1.1 by 2.1 by 2.2. Vehicles face -Z and sit with their wheels at y = 0.
