#!/bin/bash
# Final render + GLB export of everything (CPU, ~48spp). Usage: scripts/run_all.sh
cd /workspace/blender-assets
B=./blender-4.5.17-linux-x64/blender
SPP=${SPP:-48}
rm -f renders/_times.log glb/_stats.log
for n in danfo keke okada; do $B -b -P scripts/$n.py -- $SPP; NLR_GLB=1 $B -b -P scripts/$n.py; done
$B -b -P scripts/billboard.py -- $SPP; NLR_GLB=1 $B -b -P scripts/billboard.py
$B -b -P scripts/buildings.py -- $SPP; NLR_GLB=1 $B -b -P scripts/buildings.py
$B -b -P scripts/road.py -- $SPP && venv/bin/python scripts/road_post.py
echo ALLDONE
