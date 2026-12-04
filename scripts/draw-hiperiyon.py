"""Original top-down Hiperiyon art. Regenerate with Pillow; no input art.
From repo root: python scripts/draw-hiperiyon.py
"""
from PIL import Image, ImageDraw, ImageColor, ImageFilter
import random, math
R=random.Random(41002)
S=2; N=320; D=N*S
im=Image.new("RGBA",(D,D)); draw=ImageDraw.Draw(im)
def rgb(c): return ImageColor.getrgb(c) if isinstance(c,str) else c
def pt(p): return tuple(round(v*S) for v in p)
def box(p): return pt(p)
def line(points,c,w=1):
    draw.line([pt(p) for p in points],fill=c,width=max(1,round(S*w)),joint='curve')
def ellipse(b,c):draw.ellipse(box(b),fill=c)
def mix(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def plate(points,a,b=None,grain=2,edge='#18191a', bevel=True):
    global draw
    coords=[pt(p) for p in points]
    l,t,r,bot=(min(x for x,y in coords),min(y for x,y in coords),max(x for x,y in coords)+1,max(y for x,y in coords)+1)
    mask=Image.new('L',(r-l,bot-t)); md=ImageDraw.Draw(mask)
    md.polygon([(x-l,y-t) for x,y in coords],fill=255)
    tile=Image.new('RGBA',mask.size)
    pix=tile.load(); aa,bb=rgb(a),rgb(b or a)
    for y in range(bot-t):
        for x in range(r-l):
            if not mask.getpixel((x,y)):continue
            f=min(1,(.69*y/(bot-t)+.31*x/(r-l)))
            tone=mix(aa,bb,f)
            n=R.gauss(0,grain)+math.sin(x*.15+y*.2)*grain*.24
            pix[x,y]=tuple(max(0,min(255,round(v+n))) for v in tone)+(255,)
    im.alpha_composite(tile,(l,t))
    if edge:line(points+[points[0]],edge,1.6)
    if bevel:
        h=mix(aa,(231,213,178),.27)
        line([points[-1],points[0],points[1]],h,1)
def rounddot(x,y,r=3, c='#b2a48a'):
    ellipse((x-r-1,y-r-1,x+r+1,y+r+1),'#1a1917')
    ellipse((x-r,y-r,x+r,y+r),c)
    line([(x-r*.58,y+r*.30),(x+r*.46,y-r*.20)],'#302b24',.9)
    ellipse((x-r*.57,y-r*.63,x-r*.10,y-r*.17),'#d0c1a4')
def shaft(p,q,w,f='#6c6a60',g='#312f2c'):
    x,y=p; u,v=q; h=math.hypot(u-x,v-y); n=((v-y)/h*w/2,-(u-x)/h*w/2)
    X,Y=n
    plate([(x+X,y+Y),(u+X,v+Y),(u-X,v-Y),(x-X,y-Y)],f,g)
def shadow():
    global draw
    draw.ellipse(box((35,55,292,281)),fill=(14,13,11,138))
shadow(); im=im.filter(ImageFilter.GaussianBlur(8*S)); draw=ImageDraw.Draw(im)
# Wide chassis crawls on offset quarry-machine outriggers: asymmetry keeps a recognizable shape.
legs=[([(118,113),(76,87),(49,79),(39,111)],18), ([(107,177),(55,156),(36,177),(33,206)],23),
      ([(114,214),(75,238),(61,267)],21), ([(198,113),(250,83),(269,93),(280,117)],20),
      ([(213,162),(271,154),(289,181),(284,201)],22), ([(213,212),(252,233),(263,257)],24)]
for pts,w in legs:
    for j,(p,q) in enumerate(zip(pts,pts[1:])):
        shaft(p,q,w+5-j*3,'#242522','#101211')
        shaft(p,q,w-1-j*3,'#777366','#353533')
    for x,y in pts[1:-1]:
        ellipse((x-11,y-11,x+11,y+11),'#272622')
        ellipse((x-8,y-8,x+8,y+8),'#686254')
        rounddot(x,y,4)
    x,y=pts[-1]
    plate([(x-13,y-7),(x+12,y-7),(x+15,y+7),(x+8,y+14),(x-13,y+9)],'#55504a','#232321')
    line([(x-7,y+6),(x+7,y+8)],'#898170',1.4)
    rounddot(x,y,2)
# Exposed belly and heat-backed central body. Front is down, as required by the sprite registry.
plate([(116,64),(196,63),(226,94),(230,199),(205,237),(149,248),(105,224),(91,165),(95,101)],'#545247','#292824')
plate([(120,69),(172,63),(210,83),(217,146),(203,181),(125,180),(105,146),(105,96)],'#827967','#423d34')
plate([(124,76),(158,68),(191,83),(191,114),(169,126),(127,118),(116,101)],'#969075','#595548')
plate([(127,82),(156,76),(182,87),(178,111),(160,116),(128,110),(122,100)],'#302c28','#171919')
# Cooling fins and spent brass at rear.
for z in range(5):
    y=85+z*4.6
    line([(131,y),(160,y-3),(172,y-.1)],'#8f816c',1.35)
    line([(131,y+1.8),(159,y-1.1),(173,y+1.9)],'#262621',1.3)
plate([(189,77),(211,90),(216,122),(202,130),(191,113)],'#8a6447','#422d26')
for z in range(4): line([(196,90+z*5),(206,98+z*5)],'#2e2826',1.7)
# Sloped off-white hull plates over darker edge facets.
plate([(110,126),(131,118),(159,136),(158,167),(142,187),(114,174),(103,147)],'#b9a688','#766553')
plate([(160,137),(185,120),(206,135),(206,160),(185,183),(159,169)],'#ab9777','#685a49')
plate([(129,181),(158,171),(183,177),(197,197),(189,222),(165,235),(138,223),(121,199)],'#766b57','#3d382e')
plate([(145,181),(173,181),(182,198),(172,216),(151,213),(139,197)],'#242729','#121819')
plate([(148,187),(171,187),(176,194),(167,205),(151,201),(144,195)],'#636963','#343e3d')
line([(151,190),(169,191)],'#ada68a',1.6)
line([(148,194),(161,195),(169,193)],'#838973',1.25)
# Offset matte red identification stripes, chipped rather than luminous.
for i in range(3):
    x=110+i*4
    plate([(x,137),(x+2,135),(x+10,154),(x+8,156)],'#b57654','#744a38',edge=None,bevel=False)
plate([(174,130),(181,127),(193,135),(191,139),(181,136),(175,138)],'#a47545','#75543d',edge=None,bevel=False)
for x,y in [(119,128),(143,171),(120,162),(182,140),(200,150),(183,171),(134,204),(189,205),(166,224),(116,92),(194,82),(121,108)]:rounddot(x,y,2.1)
# Mechanical shoulder blocks and twin artillery barrels, clear even when downsampled.
def cannon(x,y,angle,weight):
    co=math.cos(angle); si=math.sin(angle)
    def T(v):
        a,b=v
        return (x+a*co-b*si,y+a*si+b*co)
    def P(v,*args,**kw):plate([T(p) for p in v],*args,**kw)
    def L(v,c,w=1):line([T(p) for p in v],c,w)
    P([(-19,-18),(10,-23),(19,-12),(20,29),(14,39),(-15,40),(-23,23),(-22,-6)],'#695f50','#292a27')
    P([(-17,-16),(12,-18),(17,0),(13,25),(-16,26),(-19,11)],'#c1976e' if weight else '#8b8677','#694836' if weight else '#373b37')
    P([(-14,19),(12,18),(15,37),(13,51),(-13,51),(-16,39)],'#716f63','#30302c')
    P([(-10,39),(10,38),(10,92),(6,101),(-6,101),(-11,92)],'#77746b','#292c2c')
    P([(-8,52),(-6,44),(-4,43),(-4,92),(-6,97),(-8,91)],'#c7b79a','#766f63',edge=None,bevel=False)
    P([(-13,79),(12,79),(15,85),(14,100),(8,106),(-8,108),(-15,99),(-16,87)],'#6e6b61','#383932')
    P([(-10,93),(9,93),(11,98),(7,105),(-6,107),(-11,101)],'#111514','#212422')
    L([(-11,91),(9,90)],'#827b68',1.6)
    for j in range(3):L([(-13,2+j*5),(9,1+j*5)],'#312d2a',1.8)
    for a,b in [(-11,-11),(9,-11),(-9,33),(8,34)]:rounddot(*T((a,b)),2)
cannon(96,143,.15,True)
cannon(225,135,-.15,False)
# Small scuffs, chipped edges, restrained brass dust; all manually placed regions.
for (x,y,w,h) in [(110,145,34,14),(166,151,28,14),(132,193,10,11),(128,75,43,3),
                   (111,119,17,3),(199,103,11,4),(182,180,9,12),(135,220,20,4)]:
    for _ in range(13):
        xx,yy=x+R.random()*w,y+R.random()*h
        l=R.uniform(.6,4.5)
        line([(xx,yy),(xx+l,yy+R.uniform(-1,1.6))],R.choice(['#c3af89','#978369','#655546','#4b4439']),R.uniform(.55,1))
# A raised sensor prong makes the left and right body recognizable in motion.
shaft((201,82),(220,43),4,'#8c7965','#373733')
ellipse((217,40,222,46),'#c7a264')
rounddot(200,81,4)
final=im.crop(box((9,14,305,304))).resize((256,256),Image.Resampling.LANCZOS)
final.save('assets/enemies/v17/studio/ranged_boss.webp',quality=87,method=6)
