"""Attach stable word-ink sample cells to CoreText geometry JSON.

Usage: python3 sample-material.py geometry.json transparent-word.png step
The output JSON is replaced in place; the source font and video are untouched.
"""
import json
import sys
from pathlib import Path
from PIL import Image

geometry_path,mask_path,step=Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3])
if step<4:
    raise SystemExit('sample step must be >=4 source pixels')
geometry=json.loads(geometry_path.read_text())
image=Image.open(mask_path).convert('RGBA')
baseline=image.height-24-geometry['descent']
points=[]
for y in range(step//2,image.height,step):
    for x in range(step//2,image.width,step):
        if image.getpixel((x,y))[3]>125:
            points.append({'id':f'material-{len(points):04d}','x':round(x-24,3),'y':round(y-baseline,3)})
geometry['materialPoints']=points
geometry['maskSize']=[image.width,image.height]
geometry['maskBaseline']=baseline
geometry_path.write_text(json.dumps(geometry,ensure_ascii=False,indent=2)+'\n')
print(geometry_path, len(points),'material cells')
