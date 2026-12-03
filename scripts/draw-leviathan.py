"""Original abyssal Leviathan sprite. Run with Pillow from repository root."""
from PIL import Image, ImageDraw, ImageColor, ImageFilter
import random, math
R=random.Random(910045)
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
# An abyssal shell, long bent abdomen, barbed fan and unequal sickles.
def curve(pts, steps=14):
    result=[]
    p=pts[0]
    result.append(p)
    for c1,c2,q in pts[1:]:
        for j in range(1,steps+1):
            t=j/steps;u=1-t
            result.append(tuple(u**3*p[i]+3*u*u*t*c1[i]+3*u*t*t*c2[i]+t**3*q[i] for i in range(2)))
        p=q
    return result
def organic(pts,*args,**kw):plate(curve(pts),*args,**kw)
def scratch(pts,c,w=1):line(curve(pts),c,w)
def seam(x,y,r,side=1):
    path=[(x,y),((x+side*r*.59,y-r*.35),(x+side*r*.88,y+r*.08),(x+side*r,y+r*.27))]
    scratch(path,'#283039',1.8)
    scratch([(x,y+2),((x+side*r*.59,y-r*.35+2),(x+side*r*.88,y+r*.08+2),(x+side*r,y+r*.27+2))],'#716977',.7)
# Rear body curls off-center, with layered overlapping cartilage and a damaged tail-fan.
organic([(203,105),((218,79),(219,66),(243,58)),((267,52),(275,33),(271,14)),((299,36),(298,59),(282,81)),((270,100),(242,109),(224,125)),((212,133),(202,125),(203,105))],
 '#52505a','#282634',grain=3.4)
organic([(223,81),((240,66),(258,71),(267,45)),((270,37),(271,30),(270,20)),((289,36),(294,54),(276,77)),((258,73),(249,93),(230,96)),((224,92),(222,87),(223,81))],
 '#77717b','#493c4d',grain=3.5)
organic([(257,73),((265,67),(270,60),(271,53)),((280,50),(282,56),(286,57)),((281,67),(279,73),(276,78)),((271,74),(266,75),(257,73))],
 '#b1a799','#605666',grain=2.6)
for x,y,r in [(217,98,22),(224,88,23),(235,75,22),(249,67,15),(266,57,12),(270,48,11)]:seam(x,y,r)
# Sickle claws have broken shell on the outside and a long hollow grip.
organic([(120,127),((87,119),(65,115),(42,129)),((22,144),(18,165),(29,191)),((13,181),(8,162),(12,143)),((20,104),(68,81),(114,102)),((127,105),(130,115),(120,127))],
 '#706973','#31333d',grain=3.9)
organic([(112,136),((87,143),(75,153),(75,175)),((75,184),(79,194),(90,199)),((68,198),(57,188),(56,169)),((54,151),(71,127),(99,126)),((106,125),(111,128),(112,136))],
 '#635867','#32323d',grain=3.3)
organic([(40,130),((23,144),(20,161),(25,179)),((16,169),(17,155),(18,145)),((22,134),(27,124),(40,118)),((44,120),(44,123),(40,130))],
 '#bdb39e','#837685',grain=3.8)
organic([(181,141),((212,124),(243,139),(267,167)),((288,190),(293,214),(269,245)),((279,218),(263,196),(238,186)),((221,178),(208,179),(193,177)),((182,174),(170,157),(181,141))],
 '#77717b','#393642',grain=4.2)
organic([(198,184),((230,175),(239,193),(247,209)),((253,222),(246,236),(229,246)),((233,229),(220,214),(202,213)),((192,213),(189,195),(198,184))],
 '#655f6f','#3c3744',grain=3.5)
organic([(264,174),((291,203),(289,221),(273,240)),((277,227),(275,219),(267,211)),((271,212),(275,209),(273,204)),((267,198),(259,190),(258,183)),((260,178),(260,176),(264,174))],
 '#bbae9f','#7d7084',grain=4)
# Ventral ribs from a fossil armour ridge, mostly hidden by the carapace.
organic([(111,94),((133,63),(186,61),(205,91)),((231,123),(207,154),(214,185)),((219,225),(196,258),(167,278)),((136,288),(104,267),(88,243)),((68,207),(88,176),(85,151)),((80,129),(94,103),(111,94))],
 '#494958','#262734',grain=3.7)
for x,y,r in [(111,190,25),(103,202,27),(103,215,29),(112,231,29),(123,244,23),(180,210,24),(182,227,22),(172,243,21)]:
    seam(x,y,r,side=-1 if x<150 else 1)
# Interlocking curved shell panels. Missing bites and deep fissures remain weighty at 30px.
organic([(101,130),((97,104),(113,86),(147,78)),((151,90),(148,111),(138,140)),((126,151),(112,148),(101,130))],
 '#847988','#4a4356',grain=5)
organic([(146,84),((169,73),(194,83),(204,104)),((199,113),(203,118),(210,119)),((206,135),(189,152),(167,152)),((151,148),(140,120),(146,84))],
 '#a19799','#615367',grain=4.4)
organic([(101,133),((109,145),(132,150),(148,142)),((149,159),(151,182),(132,204)),((120,208),(101,193),(95,183)),((87,166),(91,143),(101,133))],
 '#786c80','#464254',grain=4.6)
organic([(153,151),((166,161),(185,156),(200,144)),((215,154),(210,173),(206,188)),((199,208),(179,216),(160,204)),((147,193),(142,173),(153,151))],
 '#8b818c','#4c4257',grain=4.6)
organic([(124,199),((132,206),(151,204),(162,198)),((169,202),(176,216),(181,224)),((172,245),(152,256),(132,246)),((113,237),(103,219),(106,209)),((110,203),(119,200),(124,199))],
 '#766575','#484253',grain=4.2)
organic([(128,237),((133,244),(150,248),(164,239)),((170,242),(170,248),(169,251)),((159,259),(160,267),(153,273)),((145,281),(131,276),(123,271)),((114,265),(117,253),(128,237))],
 '#ad9a89','#6e5d72',grain=4.0)
# Thin dorsal backing pinions and an unlit face emerge under the head.
organic([(137,257),((148,261),(158,261),(165,255)),((168,263),(164,269),(163,276)),((154,277),(150,284),(140,282)),((131,277),(133,267),(137,257))],
 '#252533','#161820',grain=2.7)
scratch([(139,268),((141,267),(143,268),(144,270))],'#cbb7a4',1.4)
scratch([(153,269),((155,267),(158,267),(159,267))],'#cbb7a4',1.4)
# Per-panel bone patches and radial growth marks. The texture is deliberately uneven.
for pts in [[(115,122),((119,115),(130,115),(133,107)),((135,102),(137,98),(140,95))],
 [(153,99),((150,112),(160,114),(158,121)),((160,127),(168,127),(165,140))],
 [(189,101),((181,110),(186,120),(180,122)),((178,127),(172,131),(169,129))],
 [(105,155),((113,158),(113,169),(118,171)),((116,174),(121,180),(120,188))],
 [(176,161),((183,168),(178,178),(189,180)),((193,182),(194,181),(198,185))],
 [(131,217),((135,221),(141,221),(142,227)),((147,233),(143,237),(140,240))]]:
    scratch(pts,'#38313e',2.2)
    scratch([(pts[0][0]+1,pts[0][1]+2)]+[tuple((x+1,y+2) for x,y in tri) for tri in pts[1:]],'#a293a2',.8)
for x,y,w,h in [(159,89,24,8),(111,97,24,10),(173,148,22,8),(100,170,18,13),(164,190,19,9),
                  (122,220,19,7),(246,166,18,11),(28,123,14,11),(219,94,9,9),(248,62,10,8)]:
    for j in range(30):
        a,b=x+R.random()*w,y+R.random()*h
        col=R.choice(['#a6999e','#b4a69c','#8a7e8b','#655d71','#615462'])
        line([(a,b),(a+R.uniform(.5,4),b+R.uniform(-1,1.1))],col,R.uniform(.55,.95))
final=im.crop(box((4,5,308,304))).resize((256,256),Image.Resampling.LANCZOS)
final.save('assets/enemies/v17/studio/leviathan.webp',quality=87,method=6)
