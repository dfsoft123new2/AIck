"""Offline foil plates. All five prints share the same clear aperture over the lab seal."""
from pathlib import Path
import math, sys
import cv2 as cv
import numpy as np
from PIL import Image

out=Path(__file__).resolve().parent/'foil'
out.mkdir(exist_ok=True)
W=1152
scale=W/300
Y,X=(np.indices((W,W),dtype='f')+.5)/scale
x,y=X-150,Y-143
r=np.hypot(x,y); a=np.arctan2(y,x); edge=np.minimum(150-abs(x),150-abs(Y-150))
sin,cos,pi=np.sin,np.cos,np.pi

def sat(v):return np.clip(v,0,1)
def smooth(v):
    v=sat(v);return v*v*(3-2*v)
def rgb(h):return np.array(list(bytes.fromhex(h)),dtype='f')
def ramp(t,pal):
    table=np.array([rgb(h) for h in pal.split()]);u=sat(t)*(len(table)-1);i=np.minimum(u.astype('i'),len(table)-2)
    return table[i]+(table[i+1]-table[i])*(u-i)[...,None].astype('f')
def noise(n,m=None):return cv.resize(rng.standard_normal((m or n,n),dtype='f'),(W,W),interpolation=cv.INTER_CUBIC)
def blur(mask,d):return cv.GaussianBlur(mask,(0,0),d*scale)
def band(z,d):return np.exp(-(z/d)**2)
def field():return np.zeros((W,W),'f')
def line(mask,p,w=1,level=1):cv.polylines(mask,[np.rint(np.array(p)*scale).astype('i')],False,level,max(1,round(w*scale)))
def shape(mask,p,v=1):cv.fillPoly(mask,[np.rint(np.array(p)*scale).astype('i')],v)
def point(mask,p,d,v=1):cv.circle(mask,tuple(round(k*scale) for k in p),round(d*scale),v,-1)
def curve(*p):
    t=np.linspace(0,1,96)[:,None];return sum(math.comb(len(p)-1,i)*(1-t)**(len(p)-1-i)*t**i*np.array(pt) for i,pt in enumerate(p))
def mirror(m):return np.maximum(m,m[:,::-1])
def four(m):return mirror(np.maximum(m,m[::-1]))
def layer(c,op):
    global canvas,alpha
    op=sat(op);canvas+=( (rgb(c) if isinstance(c,str) else c)-canvas)*op[...,None];alpha+=op*(1-alpha)
def light(c,f):
    global canvas,alpha
    canvas+=f[...,None]*(rgb(c) if isinstance(c,str) else c);alpha=np.maximum(alpha,sat(np.max(canvas,axis=-1)/255))
def jewel(x0,y0,w,h,pal,tilt=0):
    u,v=(X-x0)*cos(tilt)+(Y-y0)*sin(tilt),(Y-y0)*cos(tilt)-(X-x0)*sin(tilt)
    u/=w;v/=h;d=abs(u)+abs(v);z=np.arctan2(v,u)
    c=.48+.16*sin(6*z)+.15*np.sign(u)-.18*np.sign(v)+.16*np.sign(abs(u)-abs(v))+.16*sin(8*d)
    m=ramp(c,pal);t=sat(1.4-d);m+=rgb('fffde3')*(band(d-1,.04)+.8*band(u,.03)+.3*band(v,.03))[...,None]
    layer(np.where((x<0)[...,None],m,m[:,::-1]),mirror(sat((1-d)*30)))
def metal(mask,gold=False):
    # Height gradients create a second specular reflection along the bevel.
    dist=cv.distanceTransform((mask>.5).astype('uint8'),cv.DIST_L2,5)/scale
    dy,dx=np.gradient(blur(np.minimum(dist,1.1),.24));s=.48+.23*sin(X*.123+Y*.067)+.13*sin(Y*.56)+.08*cos(a*23)+.06*noise(22)
    p='180c16 572822 a75a20 f0ac40 fff5ba fffdf6' if gold else '091326 26394c 78858b bcbfb9 e4ecfc fffff5'
    layer('020414',blur(np.roll(mask,5,0),1.4)*1.6)
    layer(ramp(s+2.1*dx+2.75*dy+.22*band(dist-.3,.23),p),mask)

def platinum():
    layer('031021',.68*smooth((r-117)/70)+.42*smooth((18-edge)/18))
    m=field();g=field()
    for pts,t in [([(3,106),(3,32),(32,3),(95,3),(111,8),(150,8)],1.25), ([(8,150),(8,60),(24,44),(24,31),(31,24),(44,24),(60,8),(87,8)],.58), ([(12,112),(12,79),(27,64)],.44), ([(4,138),(4,116),(8,106)],.75)]:line(m,pts,t)
    for i in range(8):line(m,[(47+i*4,3),(42+i*4,7)],.44)
    for dx,dy,w,h in [(11,150,6,27),(150,10,19,7),(22,54,3,4)]:
        shape(m,[(dx-w,dy),(dx,dy-h),(dx+w,dy),(dx,dy+h)]);shape(m,[(dx-w*.6,dy),(dx,dy-h*.65),(dx+w*.6,dy),(dx,dy+h*.65)],0)
        point(g,(dx,dy),1.5)
    m=four(m);g=four(g);metal(m);light('d8eeff',g+blur(g,1.4)*1.7)
    tick=band(r-128,1.5)*smooth((cos(a*168)-.62)*7)
    light('e8f7ff',(.36*band(r-131,.21)+.65*tick)*smooth((cos(a*4)-.24)*4))

def mind():
    layer('000d2e',smooth((r-77)/64)*.94)
    knots,tracks,cores=field(),field(),field()
    for i in range(6):
        pts=[(4+6*i,0),(4+6*i,62-i*5),(26+6*i,84-i*5),(26+6*i,108-i*6),(15+5*i,119-i*5),(15+5*i,145-i*4)]
        line(tracks,pts,.5 if i%2 else 1.3,.52+i*.07)
        for p in pts[2::3]:point(knots,p,2.5);point(knots,p,1.7,0);point(cores,p,.94)
        line(tracks,[(60+i*5,0),(60+i*5,21),(90+i*5,51),(107+i*5,51)],.52)
    tracks,cores,knots=map(four,(tracks,cores,knots))
    light('008cff',blur(tracks,2.7)*1.45+blur(cores,3)*5);light('52d4ff',tracks*.66+knots);light('e4ffff',cores)
    for j,angle in enumerate([.62,-.62,0]):
        d=np.hypot((x*cos(angle)+y*sin(angle))*(.61 if j!=2 else 1),-x*sin(angle)+y*cos(angle)) - [87,87,113][j]
        m=.54+.46*cos(3*a+angle*7)
        light('005bff',band(d,8)*m*1.8+band(d,1.9));light('62ffff',band(d,.52)+band(d+4,.3)*.56+band(d-5,.72)*sat(sin(144*a)*6))
        light('d2ffff',band(d,.88)*m)
    for angle in [.26,1.17,2.28,3.61,4.44,5.4]:
        u=x-113*cos(angle);v=y-113*sin(angle);d=np.hypot(u,v)
        layer('06153b',smooth(9-d));light('0dbbff',band(d-7,.55)+band(d-11,.33)+band(d,6));light('baffff',band(d,2.6)*1.6)
    light('32efff',(.22*band(r-120,2)+.88*band(r-121,.28))*(sin(5*a)>.1))

def plasma():
    # Domain-warped flow: fine curls along the velocity field, not vertical noise.
    n=noise(9)*.56+noise(20)*.21+noise(42)*.095+noise(85)*.03
    twist=.011*r+.42*sin(a*2+.019*r)+n*.27
    u,v=x*cos(twist)-y*sin(twist),y*cos(twist)+x*sin(twist)
    f=field()
    for j in range(6):
        freq=.046*2**j
        f+=cv.remap(noise(270),((u*freq+144)*scale).astype('f'),((v*freq+144)*scale).astype('f'),cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)*.68**j
    z=r+11*n+5*f+9*sin(a*4+.046*r)+6*cos(a*7+.04*r)
    hot=(.71*band(z-123,15)+.48*band(z-107,3.5)+.56*band(z-146,7))*(1+.34*f+.4*cos(3*a+.068*r))
    hot+=.25*band(z-165,37)+.25*band(z-128,39)*sat(f+1)
    pal='1d0018 6c0011 d60708 ff4305 ff9410 ffd84c fffacd fffff8'
    layer(ramp(hot*.74,pal),smooth((r-77)/66+.26*hot)*.95)
    light('ff5105',band(z-101,.85)*.84+band(z-132,1.1)*.65+band(z-150,20)*sat(f)*.6)
    m=field();sparks=field()
    for i in range(26):
        theta=rng.uniform(0,2*pi);t=np.linspace(0,rng.uniform(.18,1.32),130);d=rng.uniform(92,155)+t*27+4*sin(7*t+theta*9)
        line(m,np.stack([150+cos(theta+t)*d,143+sin(theta+t)*d],axis=1),rng.uniform(.12,.7),rng.uniform(.35,.96))
    for i in range(365):
        theta=rng.uniform(0,2*pi);d=rng.uniform(78,173);u,v=150+cos(theta)*d,143+sin(theta)*d
        line(sparks,[(u,v),(u-sin(theta)*rng.uniform(0,5),v+cos(theta)*rng.uniform(0,4))],rng.uniform(.12,1.26))
    light('ff4b06',blur(m,1.4)*3+blur(sparks,2.5)*4);light('fff38b',m*.8+sparks*1.35)

def prism():
    pal='59ffeb 36baff 7f44ff f58bff ffe3ac 8fffee 36bcff'
    z=r+9*sin(4*a+.019*r)+7*cos(2*a-.035*r)+3*sin(7*a)
    phase=.013*x-.009*y+.005*r+.17*sin(a*3)
    t=.5+.5*sin(phase*3.5+.08*z)
    layer('0e073a',.72*smooth((r-84)/88));layer(ramp(t,pal),smooth((r-69)/105)*(.53+.15*sin(z*.38)))
    for j in range(3):
        d=z-100-j*22
        c=ramp(.5+.5*sin(phase*4+.32*d+3*j),pal)
        f=.6+.39*sin(5*a+.045*r+j)
        light(c,(band(d,9)*.86+band(d-6,.62)+band(d+7,.45)+.45*band(d+2,6)*sat(cos(d*3)))*f)
        light('fcffff',band(d,.67)*f)
    # Thin cut-glass strips with a changing surface normal, split into facets.
    for k in range(4):
        q=a+pi*k/2;u=x*cos(pi*k/2)-y*sin(pi*k/2);v=x*sin(pi*k/2)+y*cos(pi*k/2)
        for j in range(3):
            d=u+.52*v-121-j*19;h=v+32-j*11
            mask=smooth(1-h/98)*smooth(1+h/119)*sat(8-abs(d));t=.5+.5*sin(h*.037+.12*d+k+.45*np.sign(d))
            layer(ramp(t,pal),mask*.76);light('f4ffff',(band(d+6,.52)+band(d-1,.24))*mask)
    for pt in [(24,89,8,29,.49),(47,222,7,24,-.58),(19,165,4,11,.25),(91,265,5,12,-.9),(74,31,4,10,.8)]:jewel(*pt[:4],pal,pt[4])

def regalia():
    layer('0a0419',smooth((r-76)/61)*.96);light('6e3310',band(r-115,20)*(.86+.23*cos(a*14)))
    g=field();bright=field();shadow=field();glow=field()
    # An engraved astrolabe sits behind the swept primary and secondary quills.
    for d in [100,103,117,120,135]:light('ffce64',band(r-d,.38)*.83)
    light('ffd984',band(r-109,3)*(cos(a*132)>.65)*.95)
    for i in range(24):point(glow,(150+cos(i*pi/12)*117,143+sin(i*pi/12)*117),1.38)
    line(g,[(3,150),(3,29),(29,3),(150,3)],1.6);line(g,[(7,135),(7,53),(53,7),(150,7)],.52)
    g=four(g)
    for i in range(12):
        base=(73+i*2.5,223+i*3.4);tip=(4+max(0,4-i)*4,38+i*19)
        mid=(11+i*1.2,173+i*9)
        spine=curve(base,mid,tip);t=np.linspace(0,1,len(spine))[:,None];tangent=np.gradient(spine,axis=0);unit=tangent/np.linalg.norm(tangent,axis=1)[:,None]
        normal=unit[:,::-1]*[-1,1];width=(.36+sin(t*pi)**.76)*(1-t)**.48*(11-i*.29)
        left=spine+normal*width;right=spine-normal*width*.82
        pts=np.concatenate([left,right[::-1]])
        shape(g,pts,0);line(g,pts,.9);shape(g,np.concatenate([left,spine[::-1]]));line(g,spine,1.15);line(g,right,.72)
        shape(shadow,pts);shape(bright,pts,0);line(bright,left,.49)
        for j in range(19,84,6):line(g,[spine[j],right[j+9]],.26)
    for p in [[(6,265),(26,288),(113,288),(134,297),(150,297)],[(12,263),(60,279),(107,281),(129,288)],[(47,2),(85,42),(125,48),(150,61)],[(70,4),(111,42),(150,53)],[(105,6),(121,27),(147,36)]]:line(g,p,1.3)
    for i in range(4):
        pts=curve((150,56-i*5),(110,53-i*7),(98+i*12,44-i*9),(73+i*17,3));line(g,pts,2)
        line(bright,pts,.43)
    for p in [(150,32,23,31),(26,152,12,23),(150,276,22,23),(93,43,7,12),(64,259,7,12)]:
        u,v,w,h=p;poly=[(u,v-h),(u-w,v),(u,v+h),(u+w,v),(u,v-h)];shape(g,poly,0);line(g,poly,3.6);shape(shadow,poly)
    layer('10071e',mirror(shadow)*.97);metal(mirror(g),True);light('fff3bb',mirror(bright)*.72)
    pal='04052c 221692 0084ee 18eaea d4fff6 ffffff'
    for p in [(150,32,18,26),(26,152,8.7,18),(150,276,16,18),(93,43,4,8),(64,259,4,8)]:jewel(*p,pal)
    light('ffa324',blur(glow,2)*3);light('fff7ce',glow)

for i,draw in enumerate([platinum,mind,plasma,prism,regalia]):
    if len(sys.argv)>1 and str(i) not in sys.argv:continue
    rng=np.random.default_rng(429+i);canvas=np.zeros((W,W,3),'f');alpha=field();draw()
    rgba=np.dstack((canvas/np.maximum(.001,alpha[...,None])+noise(W)[...,None]*2.8,255*alpha*smooth((r-65)/17)))
    img=Image.fromarray(np.clip(rgba,0,255).astype('uint8')).resize((768,768),Image.Resampling.LANCZOS)
    img.save(out/f'{i}.webp',quality=94,method=5);print(draw.__name__,flush=True)
