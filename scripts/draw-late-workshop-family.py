"""Four original late-wave bodies; regenerate with Pillow from the repo root.

Facing down, centered on the old art pivot. The broad planes are drawn to be
recognizable at ~30px; small tramlines and fasteners only appear on larger units.
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor

N, S = 192, 3
OUT = Path("assets/enemies/v17/studio")
OUT.mkdir(parents=True, exist_ok=True)
INK = '#201d21'
EDGE = '#c1b39b'
BONE = ('#d2c5a8', '#9e9178')
TAR = ('#47444a', '#27272f')
RUST = ('#b47d6d', '#754d50')
WINE = ('#a58b9d', '#6c5772')
DUST = ('#a9a3ad', '#6f697a')

def xy(p):
    return tuple(round(v*S) for v in p)

def line(points, color, width=1):
    ImageDraw.Draw(im).line([xy(p) for p in points], fill=color, width=max(1,round(S*width)), joint='curve')

def disk(b, c):
    ImageDraw.Draw(im).ellipse(xy(b), fill=c)

def poly(points, colors, edge=INK, bright=True):
    points = list(points)
    coords = [xy(p) for p in points]
    x0,y0 = min(x for x,y in coords),min(y for x,y in coords)
    w,h = max(x for x,y in coords)-x0+1,max(y for x,y in coords)-y0+1
    mask=Image.new('L',(w,h))
    ImageDraw.Draw(mask).polygon([(x-x0,y-y0) for x,y in coords], fill=255)
    pixels=[]
    a,b = map(ImageColor.getrgb, colors)
    for y in range(h):
        for x in range(w):
            t = min(1,.72*y/h+.28*x/w)
            n = rng.gauss(0,1.9) + math.cos(x*.043+y*.103)*1.6 + math.sin(y*.017-x*.089)*.9
            pixels.append(tuple(max(0,min(255,round(a[i]*(1-t)+b[i]*t+n))) for i in range(3)))
    layer=Image.new('RGB',(w,h))
    layer.putdata(pixels)
    im.paste(layer,(x0,y0),mask)
    if edge:
        line(points+[points[0]],edge,1.6)
    if bright:
        line([points[0],points[1],points[2]],'#d2c3aa',.68)

def ridge(p,c='#c8b699'):
    line(p,INK,2.5)
    line([(x-.7,y-.8) for x,y in p],c,.75)

def rivet(x,y):
    disk((x-2.6,y-2.6,x+2.6,y+2.6),'#312b2d')
    disk((x-1.3,y-1.6,x+.9,y+.7),'#bcac91')

def shell(p, colors):
    poly(p,colors,'#29242c')
    line([p[-1],p[0],p[1],p[2]],EDGE,1.8)

def pulse():
    # Hollow counterweights and a single recessed viewfinder, not a glowing eye.
    shell([(43,36),(73,22),(121,23),(151,41),(166,77),(161,121),(140,154),(107,166),(70,161),(41,149),(24,119),(24,77)],DUST)
    poly([(40,58),(65,38),(83,42),(75,62),(55,74),(49,106),(59,133),(47,143),(35,122),(32,92)],TAR)
    poly([(144,49),(156,67),(159,98),(151,129),(137,148),(129,142),(141,119),(142,84),(133,63)],RUST)
    poly([(73,34),(121,33),(137,50),(131,69),(112,75),(76,68),(59,56)],BONE)
    poly([(59,74),(82,58),(112,57),(138,78),(142,107),(123,133),(93,141),(61,123),(49,102)],TAR)
    poly([(72,93),(91,79),(109,79),(129,94),(113,116),(93,124),(73,114),(61,101)],RUST)
    poly([(75,99),(94,88),(111,89),(121,96),(109,108),(92,111),(72,105)],('#bba898','#987876'),INK,False)
    poly([(87,100),(97,93),(106,96),(113,103),(100,106),(91,106)],TAR,None,False)
    poly([(71,140),(90,149),(113,146),(131,137),(124,154),(103,167),(87,165),(65,154)],BONE)
    ridge([(57,54),(47,61),(42,76)])
    ridge([(147,126),(139,134),(135,143)])
    for x,y in [(73,53),(123,51),(60,137),(130,135)]: rivet(x,y)

def bubble():
    # Sealed carrier with two blunt side reservoirs and a lower delivery throat.
    shell([(38,37),(64,27),(78,38),(83,69),(75,107),(66,139),(42,153),(24,137),(15,104),(20,64)],RUST)
    shell([(115,36),(139,22),(161,32),(174,55),(177,88),(169,118),(154,142),(131,143),(119,121),(117,85)],RUST)
    poly([(31,51),(47,35),(63,46),(67,69),(60,111),(47,132),(36,128),(26,109),(24,82)],WINE)
    poly([(130,46),(149,31),(163,43),(171,64),(170,89),(159,117),(147,128),(132,116),(127,78)],WINE)
    poly([(17,83),(34,78),(61,85),(65,97),(57,106),(32,98),(17,103)],BONE)
    poly([(126,77),(149,69),(175,73),(175,87),(154,84),(126,94)],BONE)
    shell([(67,45),(92,31),(114,40),(131,62),(136,111),(128,146),(109,166),(80,165),(60,147),(56,109)],TAR)
    poly([(71,49),(94,38),(112,47),(120,60),(111,78),(78,83),(64,70)],DUST)
    poly([(66,100),(88,89),(112,91),(131,106),(129,128),(114,150),(103,160),(81,157),(64,141),(60,118)],RUST)
    poly([(81,121),(105,117),(119,126),(117,141),(103,155),(89,154),(75,143),(75,132)],TAR)
    ridge([(84,130),(93,127),(105,127),(112,131)],'#c2ae91')
    poly([(82,149),(104,151),(114,143),(116,155),(104,170),(87,170),(76,159)],BONE)
    for x,y in [(46,67),(152,59),(76,66),(116,64),(70,120),(123,119)]: rivet(x,y)

def butterfly():
    # Fast low-mass drone; broken porcelain wing vanes clearly split from its spine.
    for s in [-1,1]:
        def m(p):
            return [(96+s*x,y) for x,y in p]
        shell(m([(14,79),(34,56),(73,37),(81,42),(74,75),(61,92),(65,109),(53,129),(32,141),(20,116)]),BONE)
        poly(m([(17,83),(34,66),(70,45),(59,77),(43,86),(26,97)]),('#c5b9b9','#8e8190'))
        poly(m([(31,100),(51,94),(58,101),(53,119),(37,133),(29,126)]),WINE)
        poly(m([(48,54),(72,40),(78,44),(66,63),(55,65)]),('#c7b99f','#938477'))
        ridge(m([(28,88),(44,78),(51,69),(63,65)]),'#c1b39b')
        ridge(m([(36,124),(42,114),(48,110)]),'#9d94a4')
        rivet(96+s*54,69)
    shell([(84,60),(96,49),(110,62),(119,98),(112,127),(106,157),(96,167),(85,157),(79,129),(73,100)],TAR)
    poly([(85,77),(97,65),(109,79),(114,100),(110,121),(96,137),(84,120),(79,101)],DUST)
    poly([(86,140),(97,132),(106,142),(102,155),(96,164),(88,155)],BONE)
    ridge([(96,84),(96,108),(98,119)],'#ad9890')
    rivet(88,119);rivet(104,119)

def candy():
    # Heavier broad mineral carrier, with layered weathered slabs and a low foreplate.
    shell([(33,41),(58,32),(69,19),(91,23),(108,17),(129,22),(153,37),(156,49),(176,60),(181,91),(174,104),(177,119),(160,146),(131,166),(89,170),(53,162),(25,139),(16,120),(20,103),(12,82),(17,61)],WINE)
    poly([(22,70),(45,56),(61,73),(66,107),(55,134),(31,143),(18,120),(15,94)],RUST)
    poly([(146,53),(165,61),(175,85),(171,122),(155,147),(130,146),(124,126),(139,95)],DUST)
    poly([(46,39),(75,27),(90,38),(84,65),(62,81),(41,69),(35,53)],BONE)
    poly([(84,34),(116,21),(139,34),(150,52),(133,71),(102,82),(81,64)],RUST)
    poly([(66,82),(93,61),(120,67),(142,95),(132,125),(107,145),(71,136),(53,109)],DUST)
    poly([(75,86),(94,73),(106,75),(119,104),(112,123),(90,129),(70,116)],('#c0a6a0','#84717c'))
    poly([(52,120),(73,126),(94,145),(121,137),(144,118),(149,144),(125,162),(91,168),(60,158),(41,141)],TAR)
    poly([(67,140),(91,153),(121,144),(133,148),(121,159),(89,165),(64,155)],BONE)
    ridge([(112,81),(115,93),(109,105),(112,115)],'#b9a69a')
    ridge([(21,92),(37,98),(44,112)],'#ab8f8c')
    ridge([(153,69),(147,83),(152,95)],'#9e929e')
    for x,y in [(51,57),(135,51),(56,112),(129,116),(58,142),(136,143)]: rivet(x,y)

for index,(name,draw) in enumerate((('pulse',pulse),('bubble',bubble),('butterfly',butterfly),('candy',candy))):
    rng=random.Random(623900+index)
    im=Image.new('RGBA',(N*S,N*S))
    draw()
    im.resize((N,N),Image.Resampling.LANCZOS).save(OUT/(name+'.webp'), 'WEBP',quality=87,method=6)
