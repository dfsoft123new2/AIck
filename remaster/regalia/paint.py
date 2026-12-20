"""Render the eleven title emblems at build time. Requires Pillow and numpy."""
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np, math, random, os
from pathlib import Path
out=Path(__file__).resolve().parent
W,H=1800,600
X,Y=435,300
rad=math.radians
sin,cos=math.sin,math.cos
white='#fffbee'; dark='#080a1e'; gold='#ffce7e'
palettes=[('61fbff','1559f8'),('ffda86','854ffe'),('62fff2','984bff'),('ff4578','713fff'),('ff9947','d50732'),('6affa9','008bb3'),('ff99e5','592bfa'),('ffe698','db305d'),('73ceff','4133ed'),('a7fff9','cc6aff'),('ffdb8a','ae7039')]
def pol(a,r,b=None):return (cos(rad(a))*r,sin(rad(a))*(r if b==None else b))
def xy(p):return (round(X+p[0]),round(Y+p[1]))
def line(pts,c=white,s=2):d.line(list(map(xy,pts)),fill=c,width=s,joint='curve')
def poly(pts,c,edge=None):d.polygon(list(map(xy,pts)),fill=c,outline=edge,width=2)
def dot(p,r,c):
    x,y=xy(p);d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def arc(r,c=white,s=2,a=0,b=360,ry=None,tilt=0):
    t=rad(tilt);x,y=cos(t),sin(t)
    line([(x*u-y*v,y*u+x*v) for u,v in [pol(j,r,ry) for j in np.linspace(a,b,int(abs(b-a))+2)]],c,s)
def star(p,r,c=white,k=1):
    u,v=p;poly([(u+x,v+y*k) for x,y in [pol(j*45,r if j%2==0 else r*.15) for j in range(8)]],c)
def gear(r,n=72):
    arc(r-4,A,1)
    for i in range(n):
        a=i*360/n;l=17 if i%6==0 else 7 if i%3==0 else 3
        line([pol(a,r),pol(a,r+l)],white if l==17 else A,3 if l>7 else 2)
        if l==17:dot(pol(a,r+22),3,A)
def facet(a,r,h,b,c):
    u,v=pol(a,r);x,y=pol(a,h);m,n=pol(a+90,b)
    p=[(u+x,v+y),(u+m,v+n),(u-x,v-y),(u-m,v-n)]
    poly(p,dark,c);poly(p[:3],c);line(p[:2],white,3);line(p[2:]+p[:1],B,2)
def gem(r,n=6):
    for j in range(n):
        a=j*360/n-90;b=a+360/n
        p,q=pol(a,r),pol(b,r);z=pol((a+b)/2,r*.52)
        poly([p,q,z],[A,B,dark][j%3],white);poly([p,z,(0,0)],A if j%2 else dark,A);line([z,q,(0,0)],white,2)
    star((0,0),r*.66,white,1.42)
def ring(r,n=6,off=0):
    for j in range(n):
        a=j*360/n+off;b=a+360/n
        arc(r,A,5,a+6,b-6);arc(r+6,white,2,a+8,b-9);arc(r-7,B,6,a+8,b-18);facet(a,r,19,9,white)
def blackhole(final):
    t=-12 if final else 17
    if final:
        for a in range(0,360,30):
            facet(a,213,69 if a%90==0 else 26,11,gold)
            arc(204,white,2,a+3,a+22)
        gear(180,120);ring(156,3,-90)
    else:
        for a in range(0,360,60):
            p=[pol(a+u,r) for u,r in [(0,132),(14,251),(17,196),(37,133),(10,160)]]
            poly(p,dark,A);line(p[:2],white,4);line([p[1],p[3]],B,4)
        arc(226,A,2,0,360,73,t+80)
    for j in range(125):
        r=random.uniform(92,170);a=random.randrange(360);arc(r,random.choice([A,B,dark]),random.randint(1,4),a,a+random.randrange(6,70),r*.87,t)
    dot((0,0),105,dark);arc(104,A,8);arc(98,white,5)
    for j in range(45):
        r=random.uniform(160,412);a=random.randrange(180);arc(r,random.choice([A,B,white]),random.randint(1,3),a,a+random.randrange(9,135),r*.113,t)
    arc(343,white,5,0,180,33,t);star(pol(t+180,124),51);star(pol(t,132),38)
    if final:star((0,0),16,white,2.2)
def emblem(i):
    if i==0:
        gear(187);ring(138,6);arc(104,A,3);gem(76)
        for a in range(0,360,60):
            p=[pol(a+u,r) for u,r in [(-23,184),(-7,232),(7,232),(23,184),(18,160),(0,184),(-18,160)]]
            poly(p,dark,A);line(p[:4],white,4);facet(a,199,25,12,B)
        arc(309,A,3,0,360,51,-16);arc(319,white,2,25,145,54,-16)
    elif i==1:
        gear(209);ring(174,3,30)
        for a in range(0,360,60):
            line([pol(a-90,188),pol(a+30,188)],gold,3);facet(a-90,211,53,13,gold)
        for t in (0,60,120):arc(132,white,3,0,360,52,t)
        gem(80,8);star((0,0),116,white,1.33)
    elif i==2:
        for a in (0,120,240):
            for j in range(45):
                r=random.uniform(0,1);pts=[]
                for k in range(145):
                    t=k/144;pts.append(pol(a+218*t+22*r*(1-t),68+300*t*t+52*sin(t*4)*r))
                line(pts,random.choice([B,A,A,dark]) if j%9 else white,random.choice([1,2,3]))
            facet(a+16,133,30,12,white)
        ring(81,3);dot((0,0),56,dark);arc(58,white,6);star((0,0),41,A)
    elif i==3:
        for a in [45,135,225,315]:
            for k in range(17):
                r=random.randrange(85,320);t=a+random.uniform(-19,19);facet(t,r,random.randrange(12,75),random.randrange(2,11),random.choice([A,B]))
            p=[pol(a+u,r) for u,r in [(-16,77),(0,354),(3,178),(18,121),(7,126),(0,76)]]
            poly(p,dark,A);line(p[:2],white,5);line(p[1:4],B,6)
        facet(90,0,232,45,A);gem(94,4);line([(-292,0),(292,0)],white,3)
    elif i==4:blackhole(False)
    elif i==5:
        gear(186);arc(129,A,3);arc(89,white,2)
        for t in [0,-32,32]:
            arc(253,A,3,0,360,76,t);dot(pol(t,253),10,white);dot(pol(t+180,253),6,A)
        for a in range(0,360,45):star(pol(a,130),14);facet(a,200,32,10,A)
        dot((0,0),53,dark);star((0,0),65,white,1.5)
    elif i==6:
        for j in range(2200):
            r=random.random()**.8*300;t=rad(r*.68+random.choice([0,120,240])+random.gauss(0,11));x=r*cos(t);y=r*sin(t)*.57
            dot((x*.87+y*.5,y*.87-x*.5),random.choice([1,2,3]),random.choice([A,B,white]))
        for t in [-52,-25,18]:arc(285,A,2,0,360,91,t)
        for a in range(0,360,45):
            x,y=pol(a+17,187,155);u,v=pol(a,38);m,n=pol(a+90,24);p=[(x+k*u+h*m,y+k*v+h*n) for k,h in [(1,1),(1,-1),(-1,-1),(-1,1)]]
            poly(p,dark,white);star((x,y),17,A)
        star((0,0),106,white,1.25);dot((0,0),28,white)
    elif i==7:
        def branch(p,a,h,step):
            x,y=pol(a,h);q=(x+p[0],y+p[1]);line([p,q],gold if step%2 else white,step+1);dot(q,step+2,A)
            if step:
                for k in [-1,1]:branch(q,a+k*31,h*.71,step-1)
            else:star(q,9,white)
        for a in (-90,90):branch((0,0),a,83,4)
        for j in range(12):line([(sin(rad(k))*(246-j*4),sin(rad(2*k))*(67+j*3)) for k in range(361)],A if j%3 else B,2)
        arc(209,A,2);ring(177,4,45);gem(48,4)
    elif i==8:
        gear(207,120);ring(164,6,30)
        for a in range(0,360,60):
            for j in [0,1,2]:
                r=132+j*48;line([pol(a-30,r),pol(a+30,r)],white if j==0 else A,2)
            facet(a-30,181,65,16,A);star(pol(a,143),17)
        for a in [0,90]:line([pol(a,268),pol(a+180,268)],A,2)
        gem(86);arc(98,white,3)
    elif i==9:
        for a in range(4):
            for k in range(6):
                r=65+k*27;u=a*90-90+k*5;p=[pol(u,r,r*1.22),pol(u+90,r,r*1.22)]
                line(p,[white,A,B][k%3],4);star(p[0],14,white)
        for s in [-1,1]:
            for v in [-1,1]:
                p=[(s*x,v*y) for x,y in [(29,83),(76,230),(212,34),(132,55),(68,21)]]
                poly(p,dark,A);poly(p[:3],B,white);line([p[1],p[3],p[0]],white,4);line([p[2],p[4]],A,4)
        facet(90,0,267,44,A);star((0,0),73,white,3.45)
    else:blackhole(True)

def render(i, custom=None, palette=None, target=None):
    global A,B,d
    random.seed(i+82);rng=np.random.default_rng(i);A,B=['#'+t for t in (palette or palettes[i])]
    def rgb(c):return np.array(list(bytes.fromhex(c[1:])),np.float32)
    y,x=np.mgrid[-Y:H-Y,-X:W-X].astype('f');r=np.hypot(x,y)
    def noise(n):return np.asarray(Image.fromarray(rng.random((n,n*3),dtype='f')).resize((W,H),Image.Resampling.BICUBIC))-.5
    f=sum(noise(3*2**j)*.66**j for j in range(8));wave=y+sin(i*1.7)*x*.21+f*150
    cloud=np.exp(-abs(wave)/98)*(f+.85)**2; mask=np.exp(-np.maximum(0,x-280)/480)
    sky=(np.array([4,6,18])+((cloud*.52+.38*np.exp(-r/270))*mask)[:,:,None]*rgb(B)+((cloud**2*.25+.55*np.exp(-r/109))*mask)[:,:,None]*rgb(A)+rng.normal(0,1.95,(H,W,1)))
    bg=Image.fromarray(np.clip(sky,0,255).astype('uint8'));d=ImageDraw.Draw(bg)
    for j in range(1350):
        p=(random.randrange(-X,W-X),random.randrange(-Y,H-Y));c=random.choice([A,B,white]);size=random.choices([0,1,2,3],[1,8,2,1])[0];dot(p,size,c)
        if j<29:star(p,random.randrange(5,16),white,1.5)
    art=Image.new('RGB',(W,H));d=ImageDraw.Draw(art)
    for j in range(112):
        a=random.randrange(360);r=random.randrange(105,510);line([pol(a,r),pol(a,r+random.randrange(3,99))],random.choice([A,B]),1)
    (custom or emblem)(i)
    for j in range(3):
        yy=random.randint(-2,2);line([(-410,yy),(random.randint(280,750),yy)],A if j else white,1)
    res=ImageChops.screen(bg.point(lambda p:p*.75),art)
    for radius,amount in [(4,.44),(14,.34),(46,.29)]:
        bloom=art.filter(ImageFilter.GaussianBlur(radius)).point(lambda p:p*amount);res=ImageChops.screen(res,bloom)
    if i in (4,10):
        d=ImageDraw.Draw(res);dot((0,0),87,'#020109');arc(89,gold if i==10 else '#ff7140',3);star((0,0),13,white,2) if i==10 else None
    if target:
        res.crop((X-300,0,X+300,600)).resize((180,180),Image.Resampling.LANCZOS).save(target, quality=94,method=5)
        return
    res.resize((1350,450),Image.Resampling.LANCZOS).save(out/f'{i}.webp',quality=92,method=5)
if __name__=='__main__':
    for i in range(11):render(i)
