"""Generate the original spruce cutouts used on crossed planes. Requires Pillow."""
from PIL import Image, ImageDraw
import random
from pathlib import Path
import math

W, H = 384, 640
atlas = Image.new("RGBA", (W*4, H))
for variant in range(4):
    r = random.Random(731+variant)
    tree = Image.new("RGBA", (W,H))
    pen = ImageDraw.Draw(tree)
    lean = r.uniform(-8,8)
    def axis(t):
        return W*.5 + math.sin(t*3.5)*lean
    pen.polygon([(W*.5-4,H),(W*.5+4,H),(axis(0)+1,6),(axis(0)-1,5)], fill=(78,68,52,255))
    for layer in reversed(range(68)):
        t = .03+.90*layer/68
        y=t*H
        breadth=W*(.045+.42*t**.86)*(1-.15*math.sin(t*12+variant))
        for j in range(6):
            side = 1 if j%2 else -1
            reach=breadth*r.uniform(.40,1.0)
            x=axis(t)
            droop=reach*r.uniform(.10,.32)+4
            tipx=x+side*reach
            tipy=y+droop
            lit=r.uniform(.76,1.12)*(1.08-.24*t)*(1.10 if side<0 else .92)
            color=tuple(int(c*lit) for c in (57,77,59))
            pen.line((x,y,tipx,tipy), fill=(*color,255), width=max(1,int(1+t*2)))
            for k in range(max(6,int(reach*.65))):
                f=k/max(6,int(reach*.65))
                tx=x+(tipx-x)*f
                ty=y+droop*f+math.sin(f*math.pi)*3
                length=(4+18*t)*(1-.58*f)*r.uniform(.60,1.35)
                twist=r.uniform(-.23,1)
                dx=side*length*twist
                dy=length*r.uniform(.54,1.24)
                light=lit*r.uniform(.79,1.19)
                ink=tuple(int(c*light) for c in (58,79,61))
                pen.polygon([(tx-2.2,ty-1),(tx+2,ty-2),(tx+dx+1,ty+dy*.72),(tx+dx,ty+dy)],fill=(*ink,255))
                if k%3==0:
                    pen.line((tx,ty,tx+side*4.5,ty-4),fill=(int(76*lit),int(92*lit),int(68*lit),255),width=1)
    atlas.paste(tree,(W*variant,0))
atlas.save(Path(__file__).resolve().parents[1]/'assets/pines.webp',lossless=True,method=6)
