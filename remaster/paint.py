"""Astral foundry. Render the relief, sky and typography together, never at draw time."""
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import numpy as np, math,random,hashlib,sys,json,concurrent.futures
from pathlib import Path
from math import cos,sin,pi
root=Path(__file__).resolve().parent
W=768; C=384; H=365
Y,X=np.ogrid[:W,:W];X=X.astype('f');Y=Y.astype('f')
x=X-C;y=Y-H;R=np.hypot(x,y);A=np.arctan2(y,x)
# shadow, enamel, key light, secondary light, bevel
palette='''0b1524 325670 9de5ff ff9d54 e5f4ff
021b21 006059 35ffbf ffd368 a6ffe1
060a2c 0c46b6 3ebcff f6ae65 adf1ff
150937 6130b1 b378ff ff9470 e9bfff
260b15 9f4618 ffaf28 58e7ff ffd690
230313 b21417 ff4115 ffa315 ffac63
170721 781047 ff2388 efadff ffb6dc
001423 056182 05ffe2 f7a53c abfff6
120728 4921c2 935cff 72ffff e1ceff
080a11 414e55 d2f2f2 ff0c18 efffff
1c0303 b8470a ffcc58 ff2d00 ffe69b
031720 085941 18ffc8 ff3263 afffe1
02051b 122579 0bdfff ffb535 c0f9ff'''.splitlines()
def rgb(h):return np.array(list(bytes.fromhex(h)),dtype='f')
def col(a):return tuple(np.clip(a,0,255).astype('uint8'))
def mix(a,b,f):return a+(b-a)*f
def frame(a):return Image.fromarray(a.clip(0,255).astype('uint8'))
def pos(a,d):return (C+cos(a)*d,H+sin(a)*d)
def noise(g,h,w):return np.asarray(Image.fromarray(g.standard_normal((h,w),dtype='f')).resize((W,W),Image.Resampling.BICUBIC))
def emboss(canvas,sym,metal,grain):
    mask=Image.new('L',(W,W));d=ImageDraw.Draw(mask)
    path='C:/Windows/Fonts/'+('cambria.ttc' if sym=='ℵ' else 'palab.ttf')
    f=ImageFont.truetype(path,290);l,u,r,b=f.getbbox(sym)
    f=ImageFont.truetype(path,int(290*min(307/(r-l),184/(b-u))));l,u,r,b=f.getbbox(sym)
    d.text((C-(l+r)/2,H-5-(u+b)/2),sym,font=f,fill=255)
    # Cast steel sides, occlusion, gilded bevel, polished reflection.
    for k in [23,10,5]:canvas.paste('#01020a',(0,0,W,W),mask.filter(ImageFilter.GaussianBlur(k)))
    for k,tone in [(12,.14),(9,.54),(6,.20)]:canvas.paste(col(metal*tone),(0,k,W,W+k),mask.filter(ImageFilter.MaxFilter(9)))
    canvas.paste((12,6,10),(0,0,W,W),mask.filter(ImageFilter.MaxFilter(9)))
    canvas.paste(col(metal*1.3),(0,0,W,W),mask.filter(ImageFilter.MaxFilter(3)))
    field=np.asarray(mask.filter(ImageFilter.GaussianBlur(2)),dtype='f');dy,dx=np.gradient(field)
    s=y+x*.18
    v=np.interp(s,[-116,-64,-9,-5,15,68,105],[.85,1.32,.87,.52,.74,1.11,.64]).astype('f')
    v+=.025*grain+(dy+dx*.56)*.011+.26*np.exp(-abs(x+2*y+90)/17)
    canvas.paste(frame(v[:,:,None]*(metal*.67+91)),(0,0),mask)

def paint(entry):
    name,t,sym=entry;seed=int(hashlib.sha1(name.encode()).hexdigest()[:8],16);g=np.random.default_rng(seed);r=random.Random(seed);u=r.uniform
    a,b,c,e,m=map(rgb,palette[t].split());black=a*.24;phase=u(0,6.28)
    c*=g.uniform(.83,1.17,3).astype('f');b*=g.uniform(.76,1.22,3).astype('f')
    cloud=sum(noise(g,k,k)*(.63**i) for i,k in enumerate([4,8,16,32,64,128,256,512]));grain=noise(g,W,W)
    q=u(-.63,.63);ax=x*cos(q)-y*sin(q);ay=x*sin(q)+y*cos(q)
    img=a+np.clip(.6+.17*cloud+.2*y/384,0,1.4)[:,:,None]*b*.63
    def light(val,hue,amt=1):img[:]+=val[:,:,None]*hue*amt
    def edge(d,hue,p=1):light(np.exp(-abs(d)/2)+.36*np.exp(-abs(d)/18),hue,p)
    # Turbulent corona, dust lanes and distant rim.
    ray=np.sin(A*65+.35*cloud+phase)*np.sin(A*124)+np.sin(A*218+phase)*.5
    corona=np.exp(-abs(R-238+cloud*23)/67+cloud*.37+.31*ray)
    light(corona,c,.63);light(np.exp(-abs(ay+cloud*42)/72+.45*cloud),e,.49)
    light(np.exp(-abs(y-256+x*x/2200)/38+.36*cloud),c,.68)
    if t==0:
        for j in [-1,1]:edge(ay-j*166,c,.42)
    if t==1:
        for j in range(3):light(np.exp(-abs(y+137+82*np.sin(x/97+phase)+j*47)/54)*(.36+.17*noise(g,2,140)),c,.7)
    if t==2:
        d=np.hypot(ax,ay*3.35);light(np.exp(-abs(d-324)/49)*(.73+.24*np.sin(d*.25)+.13*np.cos(d*1.42)),c,1.3);edge(d-360,e,.95)
    if t==3:
        light(np.exp(-abs(abs(x)-229)/85)*np.maximum(0,noise(g,2,112)+1),c,.42)
    if t in (4,10):
        light(np.exp(-abs(R-259)/68+ray*.77),c,.8);edge(x,c,1.55);edge(y,e,.5)
    if t==5:
        d=ay-42*np.sin(ax/185);light(np.exp(-abs(d)/34+.44*cloud+.2*np.sin(d)),e,1.5);edge(d,m,1.8);edge(R-210+cloud*9,c,1.3)
    if t==6:edge(R-230+18*np.sin(A*8+phase),c,.7)
    if t==7:
        d=np.abs(np.sin(A*2+R/50+.095*cloud));light(np.exp(-d*4-abs(R-244)/129+.54*cloud+.32*grain),m,2.25);edge(x,c);edge(y,e)
    if t==8:
        for i in range(9):
            z=i*pi/9+phase;edge(np.hypot(x*cos(z)-y*sin(z),(y*cos(z)+x*sin(z))*1.64)-323,c if i%3 else e,.58)
    if t in (9,11):
        light(np.exp(-abs(y)/98)*noise(g,142,3),c,.94);edge(y,e,2);edge(x,e,.7)
    if t==12:
        # Opposed stellar streams meet at the crossing of the two sabres.
        img*=.43
        for j,tone in [(-1,c),(1,e)]:
            k=y-j*x*1.04
            light(np.exp(-abs(k+cloud*16)/48+.4*cloud+.34*ray),tone,1.31)
            edge(k-50,tone,.84);edge(k+51,tone,.86)
            d=np.hypot(x-288*j,y)
            light(np.exp(-abs(d-40)/45+cloud*.32),tone,1.6)
        edge(x,c,.72);edge(y,m,.76);edge(R-226,c,.78)
        light(np.exp(-abs(R-247+cloud*4)/47+.54*ray),b,1.53)
        light(np.exp(-abs(y-274+x*x/1300)/32+cloud*.3),c,1.8)
    # Deep negative space behind the embossed lab initials.
    inner=[177,169,177,166,179,182,177,177,167,158,144,159,175][t] + r.randrange(-4,6)
    img*=np.clip((R-inner+29)/58,.045,1)[:,:,None]
    light(np.exp(-abs(R-inner)/15),c,.48);light(np.exp(-abs(R-inner+37)/29),b,.33)
    canvas=frame(img);D=ImageDraw.Draw(canvas,'RGBA')
    def line(pts,hue,width=1,alpha=255):D.line(pts,col(hue)+(alpha,),width)
    def poly(pts,hue,alpha=255):D.polygon(pts,col(hue)+(alpha,))
    def arc(d,hue,width=1,start=0,end=360,alpha=255):D.arc((C-d,H-d,C+d,H+d),start,end,col(hue)+(alpha,),width)
    def flare(px,py,k,hue):
        for i in [1,2,4]:
            s=k/i;poly([(px-s,py),(px-1,py-1),(px,py-s*1.6),(px+1,py-1),(px+s,py),(px+1,py+1),(px,py+s*1.6),(px-1,py+1)],hue,115)
    for i in range(1400):
        px,py=r.randrange(W),r.randrange(W);l=r.random()**17*2.4
        D.ellipse((px-l,py-l,px+l,py+l),col(m)+(r.randint(39,221),))
        if i%79==0:flare(px,py,u(6,19),m*1.35)
    # A model's individual orbit, satellites and occultations remain fixed across finishes.
    if t<9:
        z=u(-2.64,-.49);d=u(313,369);px,py=pos(z,d);k=u(22,79)
        if abs(px-C)<305 and py>k*.56:
            for i in range(9,0,-1):
                l=k+i*2;D.ellipse((px-l,py-l,px+l,py+l),col(c)+(12,))
            D.ellipse((px-k,py-k,px+k,py+k),col(a*.52),col(m),2)
            for i in range(int(k*.45)):
                l=k-i-1;D.arc((px-l,py-l,px+l,py+l),math.degrees(z)+111+i,math.degrees(z)+249-i,col(c)+(int(242*(1-i/(k*.45))**3),),3)
            flare(px-cos(z)*k,py-sin(z)*k,16,m*1.5)
        for i in range(r.randrange(2,8)):
            px=u(-20,740);py=u(6,236);a0=u(.3,1);length=u(52,240)
            for j in range(16):
                line([(px+length*jj*cos(a0)/16,py-length*jj*sin(a0)/16) for jj in [j,j+1]],m,2 if j<3 else 1,245-15*j)
            flare(px,py,7,m*1.6)
    # Separate foreground silhouettes: the mark always stays above the horizon.
    def horizon(y0,slope=0,curve=0):
        return [(i,y0+slope*(i-C)+curve*(i-C)**2) for i in range(-2,W+4,2)]
    def ridge(y0,steep):
        sky=np.zeros(W)
        for k in (8,17,34,68,136,272):
            sky+=np.interp(np.arange(W),np.linspace(0,W,k),g.uniform(-1,1,k))*222/k**.72
        top=[(i,y0+sky[i]-abs(i-C)*steep) for i in range(W)]
        poly(top+[(W,W),(0,W)],black)
        for i in range(W-2):
            h=top[i][1]; k=(top[i+2][1]-h)*(1 if i<C else -1)
            if k>0:
                length=u(1,15)+k*9
                line((i,h,i+(1 if i<C else -1)*length*.52,h+length),m,1,min(200,int(30*k)))
        line(top,c,2,180)
    def stairs(half,top):
        for i in range(31):
            y0=top+1.21**i-1;w=half+(y0-top)*.94
            poly([(C-w,y0),(C+w,y0),(C+w+14,y0+35),(C-w-14,y0+35)],black)
            line((C-w,y0,C+w,y0),m,2,184);line((C-w,y0+3,C+w,y0+3),c,1,166)
    if t in (0,9,11):
        for j in range(3):
            for i in range(105):
                px=r.randrange(W);w=u(1,13);py=648+j*44-abs(px-C)*.27-u(0,74)
                tone=mix(a,black,j*.49);poly([(px-w,768),(px-w,py),(px,py-w*2),(px+w,py),(px+w,768)],tone)
                line((px,py-w*4,px,py),m,1,144);line((px-w,py,px-w,py+52),c,1,125)
                for k in range(6):
                    h=py+u(4,76);line((px-w,h,px+w*.6,h),e,1,r.randrange(38,165))
    if t==1:
        # Aurora over an alpine lake, crossed by a column of broken reflections.
        ridge(609,.34);ridge(646,.39);D.rectangle((0,603,W,W),col(black))
        for i in range(1360):
            px=r.randrange(W);h=r.randrange(603,768);k=(h-600)/165
            f=np.exp(-abs(px-C)/(32+135*k))
            line((px,h,px+u(2,14+60*k),h),m if i%4==0 else c,1+r.randrange(2),int(f*u(20,220)+u(6,23)))
        for j in [-1,1]:
            for i in range(90):
                px=C+j*u(204,410);h=u(580,642);l=(abs(px-C)-202)*u(.11,.91)
                line((px,h,px,h-l),black,2)
                for k in range(1,8):
                    top=h-l+k*l*.107;w=k*l*.014
                    poly([(px,top-24),(px-w,top),(px+w,top)],black)
    if t in (2,7):
        # Atmospheric shell, continent lights, far side orbital infrastructure.
        sl=u(-.18,.18);cv=.00064;d=549 if t==2 else 568
        arc0=horizon(d,sl,cv);poly(arc0+[(W,810),(0,810)],black)
        for i in range(94):line(horizon(d+i,sl,cv),c,2,int(181*(1-i/94)**3))
        for i in range(1850):
            px=r.randrange(W);k=px-C;start=int(d+sl*k+cv*k*k);h=start+int(u(0,1)**2*174)
            if h<768 and cloud[h,px]>.22:line((px,h,px+u(1,5),h+sl+cv*k*2),e if t==2 else m,1,r.randrange(90,241))
        for i in [0,3,-6,-14,-38]:line(horizon(d+i,sl,cv),m,4 if not i else 2,255 if not i else 136)
        if t==7:
            for j in [-1,1]:
                for i in range(6):
                    px=C+j*(204+i*36);h=557+sl*(px-C)+cv*(px-C)**2;w=6+i*1.9;top=h-u(77,174)-25*i
                    poly([(px-w,h),(px-w,top),(px,top-4*w),(px+w,top),(px+w,h)],black)
                    line((px-j*w,h,px-j*w,top,px,top-4*w),m,2);line((px,top,px,top-120),c,2,180)
                    for k in range(10):line((px-w,top+9*k,px+w,top+9*k),c,2,140)
    if t in (3,6):
        # A broken amethyst canyon and a sealed shrine over a flight of steps.
        ridge(668,.39)
        for j in [-1,1]:
            for i in range(67):
                px=C+j*u(82,446);h=734-abs(px-C)*.32+u(-35,105);w=u(3,31);l=u(44,173)*abs(px-C)/300
                tip=(px+j*l*.42,h-l);p0=(px-w,h);p1=(px+w,h);mid=(px+j*l*.19,h-l*.59)
                poly([p0,mid,tip,p1],black);poly([tip,mid,p0 if j==1 else p1],b*.73);line([p0,tip,p1],c,2,199);line([mid,tip],m,2)
        ridge(744,.27);stairs(42,563)
    if t==4:
        # Processional gates, needle towers, and the path into the sun.
        ridge(643,.24);stairs(79,580)
        for j in [-1,1]:
            for i in range(10):
                w=4*1.32**i;px=C+j*(64+w*5.9);bottom=555+w*4.82;h=bottom-w*7.8
                poly([(px-w,799),(px-w,h),(px,h-w*2.8),(px+w,h),(px+w,799)],black)
                poly([(px-j*w,h),(px,h-w*2.8),(px,bottom),(px-j*w,bottom)],b*.25)
                line((px-j*w,bottom,px-j*w,h,px,h-w*2.8,px+j*w,h),m,2);line((px,h-2*w,px,bottom-2*w),c,2)
                for k in range(9):
                    y0=h+w*.41*k;line((px-w*1.1,y0,px+w*1.1,y0),m,2,180 if k in (1,8) else 97)
                flare(px,h-w*2.8,w*.84,m*1.33)
    if t==10:
        # The boundary: vault of concentric golden arcs, broken stone terraces.
        for j in [-1,1]:
            for i in range(15):
                ang=j*(i*3+18);d=366-i*5
                arc(d,black,5,90+ang-27,90+ang+27);arc(d,m,2,90+ang-27,90+ang+27)
                a0=pi*.5+math.radians(ang)+j*.18
                line([pos(a0,d),pos(a0+j*.24,d+205)],e,3)
            for i in range(57):
                px=C+j*u(5,406);h=784-abs(px-C)*.43+u(-52,45);w=u(7,30)
                poly([(px-w,h),(px+w,h-2*w),(px+w,800),(px-w,800)],black)
                line((px-w,h,px+w,h-2*w,px+w,h+w),m,2)
    if t==5:
        ridge(664,.32);ridge(723,.45)
        for i in range(205):
            px=u(0,768);h=u(518,784);l=u(3,39);line((px,h,px+l*.7,h-l),e,2,r.randrange(66,244))
            if i%8==0:flare(px,h,7,m*1.46)
    if t==8:
        # Nested tessellations receding toward the vanishing point.
        D.rectangle((0,575,W,W),col(black));line((0,575,W,575),m,4)
        for i in range(-21,22):line((C+i*12,575,C+i*129,W),c,2,180)
        for i in range(27):line((0,574+1.23**i,W,574+1.23**i),m,2,185)
        for j in [-1,1]:
            for i in range(7):
                w=10*1.38**i;px=C+j*(98+w*4);h=572+w*1.53;top=h-w*3.9
                pts=[(px-w,top),(px,top-w*1.6),(px+w,top),(px,h)]
                poly(pts,black);poly([pts[1],pts[2],pts[3]],b*.64);line(pts+[pts[0]],m,2);line([pts[1],pts[3]],c,2)
    if t==12:
        # A fractured horizon reflecting the twin suns.
        for i in range(98):
            h=640+1.078**i
            if h>770:break
            line(horizon(h,0,-1/1300),c if i%4 else m,1,r.randint(33,204))
        ridge(773,.51)
        for i in range(3):
            pts=[pos(j*pi/2,255+i*8) for j in range(5)]
            line(pts,black,5);line(pts,e if i==1 else m,2)
    for _ in range(60):
        z=u(0,2*pi);d=u(222,490);size=u(2,36);p=pos(z,d);v=pos(z+u(.004,.03),d+size);w=pos(z-.018,d+size*.49)
        poly([p,v,w],black);line([p,w],m,2,171)
    # Individually faceted, rim-lit blades. Different die cuts for each tier.
    def blade(z,lo,hi,width,bend=0,metal=m):
        p=pos(z,lo);l=pos(z-width,lo+(hi-lo)*.31);h=pos(z+bend,hi);w=pos(z+width,lo+(hi-lo)*.31);o=pos(z+bend*.2,lo+(hi-lo)*.35)
        poly([p,l,h,w],black);poly([p,l,o],metal*.59);poly([o,h,l],metal*u(.19,.66));poly([o,h,w],b*.53)
        line([l,h,w,p],metal,2,216);line([o,h],metal*1.5,2);line([p,o],black,2)
    if t==0:
        for d in [209,216,231]:
            pts=[pos(i*pi/3+pi/6,d) for i in range(7)];line(pts,black,6);line(pts,m,2)
        for i in range(6):blade(i*pi/3+pi/6,185,252,.069)
    if t==1:
        for i in range(8):blade(i*pi/4,172,298 if i%2==0 else 237,.12)
        for j in [-1,1]:
            for i in range(9):blade(j*pi/2+i*pi/4,183,251,.035,.46,c)
    if t in (2,7,8):
        for i in range([0,0,3,0,0,0,0,8,6][t]):
            z=phase+i*2*pi/{2:3,7:8,8:6}[t];d=248+23*cos(z*3);px,py=pos(z,d);k=u(8,24)
            D.ellipse((px-k,py-k,px+k,py+k),col(black),col(m),2);D.arc((px-k+3,py-k+3,px+k-3,py+k-3),165,300,col(e),3)
            arc(d,m,2,math.degrees(z)-42,math.degrees(z)-7,184)
    if t==3:
        for j in [-1,1]:
            for i in range(-5,6):blade(j*pi/2+i*.265,170,235+83*cos(i*1.14)**2,.115,0,m if i%2 else c)
    if t==6:
        # Four chains anchor the sealed medal to opposite edges of the card.
        for angle in [-.7,.7,pi-.7,pi+.7]:
            for i in range(12):
                d=158+i*32;w=11 if i%2 else 4
                pts=[pos(angle+w*sin(v*.314)/d,d+24*cos(v*.314)) for v in range(21)]
                line(pts,black,11);line(pts,m,5);line(pts[3:10],b,3);line(pts[12:17],m*1.42,2)
    if t in (4,10):
        for j in [1,-1]:
            for i in range(12):blade((0 if j==1 else pi)+j*(.86-i*.13),178,252+13*i,.058,-j*.35,m if i%3 else c)
            blade(j*pi/2,159,344,.18,0,m);blade(j*pi/2,191,326,.081,0,c)
    if t in (5,6,7):
        count={5:27,6:12,7:16}[t]
        for i in range(count):
            z=i*2*pi/count+phase;blade(z,170,u(217,315) if t==5 else 271,pi/count*.82,{5:.5,6:.14,7:-.51}[t],m if i%3 else c)
            if t==6:blade(z+pi/12,174,308,.046,0,m)
    if t in (9,11):
        for j in [-1,1]:
            for i in range(4):
                pts=[(C+k,H+j*(1-(k/382)**2)*(198+i*12)) for k in range(-382,383)];line(pts,black,10);line(pts,m if i%2 else e,2)
    if t==10:
        for j in [1,-1]:
            for i in range(17):
                z=(0 if j==1 else pi)+j*(.83-.056*i)
                blade(z,207+i*3,370+i*7,.046,-j*.45,m if i%4 else c)
        for d in [216,233,245]:line([pos(i*pi/2,d*(1 if i%2==0 else 1.35)) for i in range(5)],m,3)
    if t==12:
        # Long X-shaped crystal spars. Each has its own tip, gilded spine and stepped guard.
        for i in range(4):
            z=pi/4+i*pi/2;tone=c if i%2 else e
            for side in (-1,1):
                for k in range(3):
                    blade(z+side*(.44-k*.13),173,276+51*k,.080,-side*.14,m if k==1 else tone)
            blade(z,168,495,.147,0,tone)
            blade(z,202,463,.074,0,m)
            blade(z,191,352,.040,0,tone)
            for k in range(3):
                d=241+k*24
                line([pos(z-.088,d),pos(z,d+23),pos(z+.088,d)],black,7)
                line([pos(z-.088,d),pos(z,d+23),pos(z+.088,d)],m,2)
            flare(*pos(z,352),24,m*1.35)
        for j in [-1,1]:
            tone=c if j<0 else e
            px=C+j*288;k=r.randint(32,48)
            D.ellipse((px-k,H-k,px+k,H+k),col(a*.36),col(tone),3)
            for i in range(6):
                l=k-i-2;start=124 if j>0 else -56
                D.arc((px-l,H-l,px+l,H+l),start,start+112,col(m)+(int(245*.64**i),),3)
            D.ellipse((px-k*1.51,H-8,px+k*1.51,H+8),outline=col(m),width=1)
            flare(px-j*k,H,32,m*1.5)
            blade(j*pi/2,167,335,.114,0,e);blade(j*pi/2,186,315,.054,0,m)
            flare(*pos(j*pi/2,307),30,m*1.42)
    # Astronomical graduations and an engraved inner bezel.
    for d,hue,w in [(inner+8,black,13),(inner+9,m,2),(inner+5,m*.51,3),(inner,m*1.4,2),(inner-6,m*.82,1),(inner-22,m*.43,1)]:arc(d,hue,w)
    for i in range(180):
        z=i*pi/90;k=i%15==0;line([pos(z,inner-10),pos(z,inner-(24 if k else 18 if i%3==0 else 13))],m,3 if k else 1,188)
    for i in range(12):
        z=i*30;arc(inner+18,m,2,z+3,z+27);arc(inner+21,black,2,z+3,z+27)
        if i%3==0:blade(i*pi/6,inner-27,inner+37,.063,0,e if t==9 else m)
    for i in range(6):flare(*pos(phase+i*1.047,inner+8),u(11,28),m*1.79)
    if t in (9,11):
        for j in range(56):
            h=r.randrange(80,644);k=r.randint(1,11);canvas.paste(canvas.crop((0,h,W,h+k)),(r.randint(-84,84),h))
    # Optical bloom, vignette and fine-grain stock.
    ar=np.array(canvas,dtype='f');ar+=np.asarray(canvas.filter(ImageFilter.GaussianBlur(8)),dtype='f')**2/1230
    ar*=np.clip(1.13-(R/587)**2,.42,1)[:,:,None];ar+=(grain*3+cloud*1.8)[:,:,None]
    art=frame(ar);emboss(art,sym,m,grain)
    art.save(root/'art'/f'{name}.webp',quality=90,method=4)
    art.resize((96,96),Image.Resampling.LANCZOS).save(root/'thumb'/f'{name}.webp',quality=84)
if __name__=='__main__':
    for d in ['art','thumb']:(root/d).mkdir(exist_ok=True)
    items=json.loads((root/'paint.json').read_text('utf8'));picks=[next(m for m in items if m[1]==i) for i in [0,1,2,3,4,5,12,7,8,10,6,11]]
    if '--changed' in sys.argv:
        previous=Path(sys.argv[sys.argv.index('--changed')+1])
        old={m[0]:m for m in json.loads(previous.read_text('utf8'))}
        items=[m for m in items if m != old.get(m[0])]
        print(f'Repainting {len(items)} new or changed cards')
    if '--xr' in sys.argv:items=[m for m in items if m[1]==12]
    if '--sample' in sys.argv:items=picks
    with concurrent.futures.ProcessPoolExecutor(7) as pool:list(pool.map(paint,items))
    board=Image.new('RGB',(1280,960))
    for i,(name,t,sym) in enumerate(picks):board.paste(Image.open(root/'art'/f'{name}.webp').resize((320,320)),(i%4*320,i//4*320))
    board.save(root/'proof.jpg',quality=96)
