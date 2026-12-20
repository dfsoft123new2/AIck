"""Offline matte paintings for reveal shots. No canvas work during a draw."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from math import cos,sin,pi
import random
out=Path(__file__).parent/'stage';out.mkdir(exist_ok=True)
W,H=1920,1080
X,Y=np.meshgrid(np.linspace(-960,960,W,dtype='f'),np.linspace(-540,540,H,dtype='f'))
R=np.hypot(X,Y); A=np.arctan2(Y,X)
colors=['839eb4 ffc98a','42d5a1 89fad8','1d82e4 76f1ff','6634cd e380fa','ee8232 fff294','d41b21 ffad4e','009deb ffb242','07b39c 8cefff','8133ee f6c781','f24812 ffdd75','b90952 ff9ae0','0a956a 34efbb']
def rgb(h): return np.array(list(bytes.fromhex(h)),dtype='f')
def draw(i):
 g=np.random.default_rng(411+i);rand=random.Random(i);u=rand.uniform
 c,d=map(rgb,colors[i].split()); sky=rgb('030611')+c*.027
 def noise(k):return np.asarray(Image.fromarray(g.standard_normal((k,2*k),dtype='f')).resize((W,H),Image.Resampling.BICUBIC))
 q=sum(noise(4*2**k)*.64**k for k in range(8)); sw=noise(7);ft=noise(72);grain=g.standard_normal(R.shape,dtype='f')
 img=sky+np.exp(-R/600+q*.25)[:,:,None]*c*.19
 def glow(x,hue,power=1):img[:]+=x[:,:,None]*hue*power
 def edge(x,hue,power=1):glow(np.exp(-abs(x)*.55)+.32*np.exp(-abs(x)*.045),hue,power)
 def starfield():
  for j in range(700+i*280):
   x,y=rand.randrange(7,W-7),rand.randrange(7,H-7);v=u(.06,1)**3
   col=(c+160)*v
   img[y,x]+=col;img[y-1:y+2,x-1:x+2]+=col*.25
   if v>.92:
    img[y-5:y+6,x]+=col*.35;img[y,x-5:x+6]+=col*.32
 def planet(x,y,r,tint,rim):
  a=X-x;b=Y-y;distance=np.hypot(a,b)-r
  img[distance<0]*=.07
  glow(np.exp(-abs(distance)/(.19*r)+q*.28)*np.clip((-a*.6-b*.8)/r,0,1),tint,.75)
  edge(distance,rim,.62);glow(np.exp(-abs(distance)/(.42*r)),tint,.16)
 def ridge(h,rise,k):
  # receding silhouettes with an illuminated, eroded edge
  n=sum(np.interp(np.arange(W),np.linspace(0,W,2**j+1),g.standard_normal(2**j+1))*.61**j for j in range(1,12))
  z=Y-h+abs(X)*rise+n*62; idx=z>0
  img[idx]=sky*.41+c*(np.exp(-z[idx]/70+.2*q[idx])*(.26-.04*k))[:,None]
  glow(np.exp(-abs(z)/1.6+.44*q),d,.28)
 starfield()
 # Light scattered through a turbulent interstellar dust lane
 if i>=2 and i!=11:
  lane=Y+(.34 if i%2 else -.27)*X+46*q+34*sw
  glow(np.exp(-abs(lane)/120+.33*q+.12*grain),c,.42)
  glow(np.exp(-abs(lane-50)/41+.35*q),d,.18)
 if i in (0,1,2,11):
  for n in range(3+i%4):
   arc=Y-100+np.sin(X/240+n*.61+i)*65+n*14
   edge(arc,c,.08+n*.022)
  if i==2:planet(-445,-115,108,c,d)
  if i==11:
   for j in range(520):
    a=rand.randrange(W);b=rand.randrange(H);img[b:b+rand.randint(1,5),a:a+rand.randint(15,190)]+=d*u(0,.18)
 elif i==3:
  planet(333,-128,228,c,d);planet(-503,20,52,d,c)
  for j in range(3):ridge(168+j*80,.27,j)
 elif i==4:
  glow(np.exp(-abs(Y-64)/110+q*.31),c,.9);edge(Y-64,d)
  for j in range(4):ridge(123+j*78,.22,j)
 elif i==5:
  for j in range(2):
   t=Y+np.sin(.004*X+j*2)*137+X*.48
   glow(np.exp(-abs(t+42*q)/60+.45*q),d,.72)
  for j in range(4):ridge(235+j*48,.37,j)
 elif i==6:
  planet(448,-92,153,c,d);planet(-392,16,94,d,c)
  for n in (-1,1):
   t=Y+n*X*.5;edge(t,c if n>0 else d,.75);glow(np.exp(-abs(t+16*q)/42),c if n>0 else d,.56)
 elif i==7:
  # A deep ocean horizon, rippling reflections and islands
  planet(-110,-80,373,c,d);planet(417,-115,61,c,d)
  t=Y-96; glow(np.exp(-abs(t)/54+q*.27),d,.82)
  water=t>0; ripples=np.sin(3900/(abs(t)+18)+ft*2+grain*.2)
  img[water]*=.17
  glow(water*np.exp(-abs(t)/128)*(1+ripples*.65)*(1+.27*q),c,.63);edge(t,d)
  for j in range(2):ridge(370+j*110,.36,j)
 elif i==8:
  for j in range(3):planet([-504,523,399][j],[-136,70,-98][j],[130,211,38][j],c,d)
  for j in range(2):
   t=Y+35+np.sin(X/520+j)*120+q*40
   glow(np.exp(-abs(t)/48+.32*q),d,.4)
  glow(np.exp(-abs(Y-238+q*72)/124+.33*q),c,.68)
 elif i==9:
  # Prominences, corona, accretion disk and gravitational shadow
  r=301; disk=Y+X*.108
  ray=np.sin(A*134+q*.4)*np.sin(A*303)+np.cos(A*57+q*.3)
  glow(np.exp(-abs(R-r+q*32)/115+.35*q+.29*ray),c,1.18)
  glow(np.exp(-abs(R-r+q*9)/34+.38*q+.22*ray),d,.92)
  img[R<r]*=.055;edge(R-r,d,1.38);edge(R-r+6,c,.88)
  glow(np.exp(-abs(disk)/29+.27*q),c,1.3);edge(disk,d,1.82)
  for j in range(14):edge(disk+u(-9,9)*np.hypot(X/121,1)+q*2,d,.1)
  for j in range(3):ridge(246+j*58,.23,j)
 elif i==10:
  # Folded velvet and a backlit cathedral window
  b=A+.17*np.log(R+10);petals=np.cos(12*b);r=296+petals*61
  glow(np.exp(-abs(R-r+q*16)/88+.34*q),c,1.1)
  glow(np.exp(-abs(R-r+ft*3)/18+.21*q),d,.6)
  for j in range(5):edge(R-r-23*j,d,.31)
  edge(abs(X)-335,c,.5);edge(abs(X)-569,d,.54)
 img*=np.clip(1.35-R/1260,.17,1)[:,:,None];img+=grain[:,:,None]*2.5
 canvas=Image.fromarray(np.clip(img,0,255).astype('uint8'));pen=ImageDraw.Draw(canvas)
 def col(val):return tuple(val.clip(0,255).astype('uint8'))
 if i in (4,7,8,10):
  for sign in (-1,1):
   for j in range(76):
    x=960+sign*u(285,960);w=u(1,12);y=u(720,840)+abs(x-960)*.17
    top=y-u(35,205)*(.45+w/14)-(i in (8,10))*u(0,394)
    pen.polygon([(x-w,y),(x-w*.7,top+34),(x,top),(x+w*.7,top+34),(x+w,y)],col(sky*.52+c*.045))
    pen.line([(x,top),(x-sign*w*.7,top+34),(x-sign*w,y)],col(d*u(.1,.71)))
    for z in range(int(top)+55,int(y),18):pen.line((x,z,x,z+4),col(d*u(.07,.64)))
 if i>=5 and i!=11:
  for j in range(405):
   x=u(0,W);y=u(0,H);h=u(1,6)**2;w=h*u(.2,.7);s=u(-1.4,1.4)
   if abs(x-960)<230:continue
   pen.polygon([(x,y),(x+h*s,y+h),(x+h*s+w,y+h*.85),(x+w*.6,y+h*.18)],col(sky*.72))
   pen.line((x,y,x+h*s,y+h),col(d*u(.15,.88)))
 if i<4:canvas=canvas.resize((1280,720),Image.Resampling.LANCZOS)
 canvas.save(out/f'{i}.webp',quality=89,method=5)
 print(i,flush=True)
for i in range(12):draw(i)
