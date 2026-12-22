#!/usr/bin/env python3
"""Build 1200x630 OG cards for each consecutive pair of upcoming Thursday flyers."""
import re, os, sys, datetime
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB=os.path.join(ROOT,'public'); OUT=os.path.join(PUB,'assets','og-upcoming')
FROM=sys.argv[1] if len(sys.argv)>1 else '2026-12-24'
CINZEL='/usr/share/fonts/truetype/sand-box/google/Cinzel/Cinzel-VariableFont_wght.ttf'
QUICK='/usr/share/fonts/truetype/sand-box/google/Quicksand/Quicksand-VariableFont_wght.ttf'
def font(p,s,w=None,fb='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'):
    try:
        f=ImageFont.truetype(p,s)
        if w:
            try: f.set_variation_by_axes([w])
            except Exception: pass
        return f
    except Exception: return ImageFont.truetype(fb,s)
html=open(os.path.join(PUB,'somatic-tribal-ecstatic-dance','index.html'),encoding='utf8').read()
ev={}
for m in re.finditer(r'data-full="\.\./(carousel-assets/flyers/full/(\d{4}-\d\d-\d\d)[^"]*)".*?<b>([^<]+)</b>',html):
    d=m.group(2)
    if d>=FROM and d not in ev: ev[d]=(m.group(1),re.sub(r'\s+\d{4}$','',m.group(3).strip()))
events=sorted(ev.items())
os.makedirs(OUT,exist_ok=True)
W,H=1200,630; S=436; R=20
def bg():
    im=Image.new('RGB',(W,H),'#1d140e'); g=Image.new('L',(W,H),0); d=ImageDraw.Draw(g)
    d.ellipse((W/2-700,H/2-420,W/2+700,H/2+460),fill=90); g=g.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(Image.new('RGB',(W,H),'#5a3a20'),im,g)
def tracked(d,y,text,f,fill,sp):
    ws=[d.textlength(c,font=f) for c in text]; tw=sum(ws)+sp*(len(text)-1); x=(W-tw)/2
    for c,w in zip(text,ws): d.text((x,y),c,font=f,fill=fill); x+=w+sp
def card(a,b):
    im=bg().convert('RGBA'); d=ImageDraw.Draw(im)
    tracked(d,26,'UPCOMING EVENTS',font(CINZEL,40,600),'#f2dfc2',7)
    tracked(d,82,'SOMATIC TRIBAL ECSTATIC DANCE · ETAGE TROPICAL GENT',font(CINZEL,17,500),'#d8b786',3.2)
    ov=Image.new('RGBA',(W,H)); od=ImageDraw.Draw(ov); od.line((W/2-300,116,W/2+300,116),fill=(216,183,134,115),width=1)
    gap=72; x0=(W-2*S-gap)//2; y=130
    for i,(dt,(src,lab)) in enumerate((a,b)):
        x=x0+i*(S+gap)
        sh=Image.new('RGBA',(W,H)); ImageDraw.Draw(sh).rounded_rectangle((x+4,y+10,x+S+4,y+S+10),R,fill=(0,0,0,150))
        im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(12)))
        fl=Image.open(os.path.join(PUB,src)).convert('RGB')
        w,h=fl.size; m=min(w,h); fl=fl.crop(((w-m)//2,(h-m)//2,(w-m)//2+m,(h-m)//2+m)).resize((S,S),Image.LANCZOS)
        mk=Image.new('L',(S*4,S*4),0); ImageDraw.Draw(mk).rounded_rectangle((0,0,S*4-1,S*4-1),R*4,fill=255); mk=mk.resize((S,S),Image.LANCZOS)
        im.paste(fl,(x,y),mk)
        od.rounded_rectangle((x,y,x+S-1,y+S-1),R,outline=(216,183,134,170),width=1)
        f=font(QUICK,30,700,'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'); tw=d.textlength(lab,font=f)
        od.text((x+(S-tw)/2,y+S+14),lab,font=f,fill='#f5e8d3')
    im=Image.alpha_composite(im,ov).convert('RGB')
    p=os.path.join(OUT,a[0]+'.jpg'); im.save(p,'JPEG',quality=86,optimize=True,progressive=True)
    if os.path.getsize(p)>220000: im.save(p,'JPEG',quality=78,optimize=True,progressive=True)
    return p
for i in range(len(events)-1):
    p=card(events[i],events[i+1]); print(os.path.basename(p),os.path.getsize(p))
