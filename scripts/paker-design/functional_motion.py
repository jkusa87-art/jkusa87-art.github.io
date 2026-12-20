#!/usr/bin/env python3
"""Functional, non-scaling animations for reviewed original game artwork.

Paker Design System: use render.py for new 3D geometry; this companion
preserves the approved PNG and animates the gameplay-specific detail.
Run from any directory: python scripts/paker-design/functional_motion.py
Requires Pillow with animated WebP support.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "gry" / "img"
IDS = ("kolko", "pong", "2048", "mastermind", "lights", "hanoi", "nonogram", "szachy")
N = 10
MS = 120
AMBER = (255, 164, 64)
ICE = (89, 222, 255)
GREEN = (83, 255, 172)
S = 3

def clamp(x):
    return min(1., max(0., x))

def ease(x):
    x = clamp(x)
    return x*x*(3-2*x)

def pulse(t, center, width=.26):
    return max(0., 1.-abs(t-center)/width)**1.4

def mix(a, b, t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))

class Effect:
    def __init__(self):
        self.layer = Image.new("RGBA", (256*S,256*S))
        self.draw = ImageDraw.Draw(self.layer)
    def line(self, pts, rgb, a, width=2):
        if a <= 0 or len(pts)<2: return
        self.draw.line([(round(x*S),round(y*S)) for x,y in pts], fill=(*rgb,round(255*clamp(a))), width=round(width*S), joint="curve")
    def ring(self, x, y, rx, ry, rgb, a, width=2):
        if a<=0:return
        self.draw.ellipse(tuple(round(z*S) for z in (x-rx,y-ry,x+rx,y+ry)),outline=(*rgb,round(255*clamp(a))),width=round(width*S))
    def dot(self,x,y,r,rgb,a):
        if a<=0:return
        self.draw.ellipse(tuple(round(z*S) for z in (x-r,y-r,x+r,y+r)),fill=(*rgb,round(255*clamp(a))))
    def diamond(self,x,y,rx,ry,rgb,a):
        self.line([(x,y-ry),(x+rx,y),(x,y+ry),(x-rx,y),(x,y-ry)],rgb,a,1.8)
    def composite(self,base):
        sharp=self.layer.resize((256,256),Image.Resampling.LANCZOS)
        glow=sharp.filter(ImageFilter.GaussianBlur(2.4))
        glow.putalpha(glow.getchannel("A").point(lambda x:round(x*.8)))
        return Image.alpha_composite(Image.alpha_composite(base,glow),sharp)

def make_frame(base, ident, t):
    if t<=0 or t>=1:return base.copy()
    f=Effect()
    fade=math.sin(math.pi*t)**.65
    if ident=="kolko":
        # Winning diagonal on the existing isometric board.
        pts=[(139,77),(130,124),(125,165)]
        p=ease(t*1.65)
        f.line([pts[0],mix(pts[0],pts[1],min(1,p*2))],AMBER,.9*fade,2.4)
        if p>.5:f.line([pts[1],mix(pts[1],pts[2],2*p-1)],AMBER,.9*fade,2.4)
        for k,(x,y) in enumerate(pts):
            f.ring(x,y,16,10,AMBER,.82*pulse(t,.22+k*.22,.28),2)
    elif ident=="pong":
        # Trace the projected ball path between the two paddles.
        p=ease(t)
        x,y=mix((75,113),(178,146),p)
        for j in range(4):
            q=clamp(p-j*.065);a,b=mix((75,113),(178,146),q)
            f.dot(a,b,1.4+(.4 if j==0 else 0),ICE,fade*(1-j*.2))
        f.ring(x,y,7,5,ICE,.65*fade,1.7)
    elif ident=="2048":
        # Two adjacent highlights converge into the central score mark.
        p=ease(min(1,t*1.8))
        for start in [(78,120),(177,115)]:
            x,y=mix(start,(128,126),p)
            f.diamond(x,y,12,7,AMBER,.72*fade*(1-p*.45))
        f.ring(128,126,22+8*p,14+4*p,AMBER,.72*pulse(t,.65,.34),2)
    elif ident=="mastermind":
        for k,(x,y,c) in enumerate([(96,115,ICE),(127,93,AMBER),(159,111,ICE),(127,134,GREEN)]):
            a=pulse(t,.16+k*.20,.22)
            f.ring(x,y,16,10,c,.90*a,2.1)
            f.dot(x,y-7,1.8,(245,255,255),a)
    elif ident=="lights":
        # A projected plus pattern highlights the five lit switches in sequence.
        for k,(x,y) in enumerate([(128,129),(128,95),(183,129),(128,165),(73,129)]):
            a=pulse(t,.15+k*.16,.23)
            f.diamond(x,y,17,10,AMBER,.95*a)
            f.dot(x,y,2.0,(255,239,181),.95*a)
    elif ident=="hanoi":
        # Show a legal transfer of the small top disk between the outer pegs.
        p=ease(t);x,y=mix((79,110),(176,84),p)
        y-=26*math.sin(math.pi*p)
        f.ring(x,y,10,4,ICE,.90*fade,2.5)
        for j in range(1,4):
            q=clamp(p-j*.065);a,b=mix((79,110),(176,84),q);b-=26*math.sin(math.pi*q)
            f.dot(a,b,1.2,ICE,fade*(1-j*.2))
    elif ident=="nonogram":
        # Scan the row of cells along the actual isometric puzzle grid.
        p=ease(t)
        a=mix((68,117),(125,83),p)
        b=mix((127,157),(185,121),p)
        f.line([a,b],ICE,.90*fade,2.4)
        f.dot(*mix(a,b,.54),2.1,(240,255,255),.86*fade)
    elif ident=="szachy":
        # Knight's L move shown as a short luminous path near its pedestal.
        p=ease(t)
        pts=[(101,202),(145,202),(145,180)]
        f.line([pts[0],mix(pts[0],pts[1],min(1,p*1.5))],ICE,.86*fade,2)
        if p>2/3:f.line([pts[1],mix(pts[1],pts[2],(p-2/3)*3)],ICE,.86*fade,2)
        f.ring(145,180,4,4,ICE,.8*pulse(t,.8,.2),1.7)
    return f.composite(base)

def gif_frame(im):
    im=im.resize((128,128),Image.Resampling.LANCZOS)
    rgb=im.convert("RGB").quantize(colors=255,method=Image.Quantize.MEDIANCUT)
    palette=rgb.getpalette()
    rgb.putpalette((palette+[0]*768)[:768])
    rgb.paste(255,mask=im.getchannel("A").point(lambda v:255 if v<128 else 0))
    rgb.info["transparency"]=255
    return rgb

def paths(ident):
    return ART/f"{ident}.png",ART/f"{ident}-motion14-anim.webp",ART/f"{ident}-motion14-anim.gif"

def verify(ident):
    source,webp,gif=paths(ident)
    assert source.is_file()
    for path,fmt,size,limit in [(webp,"WEBP",256,200*1024),(gif,"GIF",128,256*1024)]:
        assert 0<path.stat().st_size<=limit,(path,path.stat().st_size)
        with Image.open(path) as im:
            assert im.format==fmt and im.size==(size,size)
            assert im.n_frames==N,(path,im.n_frames)
            assert (im.info.get("loop")==1 if fmt=="WEBP" else "loop" not in im.info),(path,im.info.get("loop"))
            frames=[];duration=0
            for i in range(im.n_frames):
                im.seek(i);im.load()
                duration+=im.info.get("duration",0)
                frames.append(im.convert("RGBA"))
            assert duration==N*MS,(path,duration)
            assert frames[0].getchannel("A").getextrema()==(0,255)
            assert len({hashlib.sha256(f.tobytes()).digest() for f in frames})>=7
            # A static icon before and after the animation; no generic scaling.
            assert frames[0].getchannel("A").getbbox()==frames[-1].getchannel("A").getbbox()
            assert ImageChops.difference(frames[0].convert("RGB"),frames[N//2].convert("RGB")).getbbox()
    print(ident,webp.stat().st_size,gif.stat().st_size,"validated")

def render(ident):
    source,webp,gif=paths(ident)
    with Image.open(source) as im:base=im.convert("RGBA").resize((256,256),Image.Resampling.LANCZOS)
    frames=[make_frame(base,ident,i/(N-1)) for i in range(N)]
    for q in (82,76,68,60,52,44):
        frames[0].save(webp,save_all=True,append_images=frames[1:],duration=MS,loop=1,quality=q,method=4,minimize_size=True)
        if webp.stat().st_size<=200*1024:break
    gs=[gif_frame(im) for im in frames]
    gs[0].save(gif,save_all=True,append_images=gs[1:],duration=MS,disposal=2,transparency=255,optimize=False)
    verify(ident)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--verify",action="store_true")
    args=parser.parse_args()
    manifest=ROOT/"apps.json"
    data=json.loads(manifest.read_text(encoding="utf-8-sig"))
    apps={a["id"]:a for a in data["apps"]}
    assert len(apps)==len(data["apps"])
    for ident in IDS:
        a=apps[ident]; source,webp,gif=paths(ident)
        assert urlsplit(a["icon"]).path=="/gry/img/"+source.name
        digest=hashlib.sha256(source.read_bytes()).digest()
        if not args.verify:render(ident)
        else:verify(ident)
        assert digest==hashlib.sha256(source.read_bytes()).digest()
        for key,path in (("anim",webp),("animGif",gif)):
            old=urlsplit(a[key]);new=old._replace(path="/gry/img/"+path.name,query="",fragment="").geturl()
            if args.verify:assert a[key]==new
            else:a[key]=new
    if not args.verify:
        # Keep existing formatting/translation fields and change only these URLs.
        manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":main()
