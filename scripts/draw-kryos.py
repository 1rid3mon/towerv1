"""Original Kryos glacier-crab sprite. Run with Pillow from repository root."""
from PIL import Image, ImageDraw, ImageColor, ImageFilter
import random, math
R=random.Random(191035)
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
            n=R.gauss(0,grain)+math.sin(x*.091+y*.131)*grain*.60+math.sin(x*.038-y*.065)*grain*.47
            pix[x,y]=tuple(max(0,min(255,round(v+n))) for v in tone)+(255,)
    im.alpha_composite(tile,(l,t))
    if edge:line(points+[points[0]],edge,1.6)
    if bevel:
        h=mix(aa,(231,213,178),.27)
        line([points[-1],points[0],points[1]],h,1)
def shadow():
    global draw
    draw.ellipse(box((35,55,292,281)),fill=(14,13,11,138))
shadow(); im=im.filter(ImageFilter.GaussianBlur(8*S)); draw=ImageDraw.Draw(im)
# Start from dark slate attached to amber-gray sediment; ivory appears only on fracture planes.
def shard(points,base,shade='#283c3c',facet='#809194',frost='#c5cbc0'):
    plate(points,base,shade,grain=3.0,edge='#262b2b')
    p,q,r=points[0],points[1],points[2]
    tip=((p[0]+q[0]+r[0])/3+1,(p[1]+q[1]+r[1])/3+5)
    plate([p,q,tip,points[-1]],facet,base,grain=3.1,edge=None,bevel=False)
    line([points[-1],p,q],frost,1.15)
    # Rime thins as it runs into the inner facet; broken mineral grains, not an outline.
    for i in range(28):
        f=R.uniform(.08,.86); g=R.uniform(.02,.17)
        x=(1-g)*(p[0]+(q[0]-p[0])*f)+g*tip[0]
        y=(1-g)*(p[1]+(q[1]-p[1])*f)+g*tip[1]
        c=mix(rgb(facet),rgb(frost),R.uniform(.23,.68))
        line([(x,y),(x+(tip[0]-x)*R.uniform(.007,.045),y+(tip[1]-y)*R.uniform(.007,.045))],c,R.uniform(.55,1))
    line([q,tip,points[-2]],'#424e4b',1.35)
def jag(seq, color, width=1.3): line(seq,color,width)
# Splayed rocky supports, broad asymmetrical front claws, and unmistakable crown silhouette.
supports=[
 ([(101,108),(76,71),(36,57),(59,96),(44,125),(88,141)],'#576663','#778682'),
 ([(85,151),(49,128),(27,137),(37,177),(53,183),(55,159),(94,188)],'#495e5a','#8c9a8d'),
 ([(95,184),(58,188),(32,231),(49,253),(61,233),(60,220),(108,214)],'#586c68','#96a193'),
 ([(104,213),(82,236),(81,264),(97,251),(108,269),(129,231)],'#465b58','#81948d'),
 ([(208,106),(232,66),(274,50),(271,82),(253,113),(224,136)],'#4e6665','#9aaba2'),
 ([(222,140),(251,114),(287,114),(288,150),(270,168),(264,146),(227,174)],'#536662','#81948e'),
 ([(225,178),(268,169),(296,198),(288,219),(278,220),(274,201),(225,214)],'#4d625e','#9ba695'),
 ([(213,205),(252,219),(267,243),(249,265),(242,246),(223,242),(195,230)],'#4f6865','#8d9e94')]
for pts,col,edge in supports:
    shard(pts,col,facet=edge,frost='#acbaaf')
# Layered low-profile exoskeleton.
plate([(105,78),(152,55),(200,66),(224,91),(234,154),(225,207),(200,238),(157,252),(111,239),(86,205),(85,152)],
      '#59665e','#283b3c',grain=3.2)
# Sweeping frozen fins break the symmetrical outline.
shard([(104,95),(97,46),(112,24),(129,63),(124,104),(114,128)],'#657d7b',facet='#aebcb2')
shard([(147,82),(144,40),(179,17),(173,49),(195,66),(176,96)],'#687e77',facet='#a7b4aa')
shard([(191,92),(202,39),(220,24),(227,62),(210,108)],'#5c7776',facet='#acbab0')
# Larger shell plates separate the silhouette from the fractured interior.
shard([(111,101),(143,76),(165,91),(158,119),(139,146),(99,139)],'#738a80',facet='#a6b3a0')
shard([(162,90),(188,75),(215,98),(225,123),(191,148),(158,121)],'#6b857f',facet='#9ea99a')
shard([(104,143),(138,139),(160,150),(155,181),(125,199),(94,180)],'#617973',facet='#919f90')
shard([(159,147),(187,138),(218,144),(225,170),(203,196),(156,181)],'#647f7b',facet='#9eb0a1')
shard([(115,201),(147,185),(157,195),(154,229),(132,240),(107,219)],'#57716c',facet='#83998d')
shard([(165,193),(193,185),(216,193),(201,222),(174,240),(154,224)],'#5b7774',facet='#9ead9a')
# Deep head sits low in the front carapace; no emissive treatment.
plate([(148,207),(176,208),(194,229),(188,253),(171,278),(151,277),(131,255),(129,231)],'#485954','#242e2a',grain=3.2)
shard([(134,230),(150,216),(162,224),(159,246),(144,252),(132,245)],'#82948b',facet='#a6b6a9')
shard([(161,225),(176,217),(192,230),(188,246),(176,257),(161,246)],'#788d82',facet='#9cae9c')
plate([(143,250),(160,244),(177,251),(172,265),(158,268),(145,261)],'#2f3731','#141d1e',grain=3.2)
line([(149,252),(154,251)],'#c3bb87',2.2)
line([(165,252),(169,254)],'#c3bb87',1.9)
# A few long multipoint frost fractures, fine crushed-ice grains, and warm dark mineral veins.
for seq in [[(105,107),(120,111),(126,128),(137,135)],[(152,78),(150,98),(159,110),(154,120)],
            [(199,91),(193,116),(196,130),(185,140)],[(220,160),(195,155),(185,166),(169,167)],
            [(115,156),(123,164),(132,166),(136,183)],[(135,201),(143,213),(134,227)],
            [(181,199),(192,211),(177,217)],[(107,54),(117,69),(111,83)],[(259,67),(251,83),(250,101)]]:
    jag(seq,'#324949',2)
    jag([(x-.6,y+1.4) for x,y in seq],'#b1b9a7',.8)
for x,y,w,h in [(108,120,19,7),(117,93,31,4),(179,99,17,8),(175,163,30,7),(131,198,13,7),(151,222,4,10),(194,191,10,4)]:
    for _ in range(16):
        xx,yy=x+R.random()*w,y+R.random()*h
        L=R.uniform(.6,3.8)
        line([(xx,yy),(xx+L,yy+R.uniform(-1,1.1))],R.choice(['#cbd2bc','#a1ac9d','#707d71','#7a705b']),R.uniform(.55,1))
final=im.crop(box((10,8,310,305))).resize((256,256),Image.Resampling.LANCZOS)
final.save('assets/enemies/v17/studio/frost_boss.webp',quality=87,method=6)
