"""Repaint the six grant collections with the milestone starfield and bloom."""
from pathlib import Path
import paint as p
import json, subprocess
from paint import arc, ring, gear, pol, facet, gem, star, dot, line, poly, white, dark


def crest(index):
    family, v = divmod(index-12,4)
    a,b = p.A,p.B
    gear(220, 72+12*v)
    ring(190, 4+v, -90)
    if family == 0:  # feathered blades
        for side in (-1,1):
            for j in range(4):
                x=265-j*28
                y=-170+92*j-v*14
                pts=[(side*u,w) for u,w in [(25,110-j*8),(60,y+90),(x,y),(x-45,y+77),(96,y+108)]]
                poly(pts,dark,a);poly(pts[1:4],a,white);line([pts[2],pts[4],pts[0]],white,6)
        facet(90,0,258,46,a);gem(80,4)
    elif family == 1:
        for j in range(8+2*v):
            facet(360*j/(8+2*v),138,128 if j%2==0 else 49,29,a)
        arc(108,white,7);arc(91,b,9);gem(74,5+v)
        arc(272,white,5,ry=69,tilt=-35+v*20)
    elif family == 2:
        for j in range(3+v):
            angle=360*j/(3+v)-90
            pts=[pol(angle+u,r) for u,r in [(-28,236),(20,236),(30,168),(0,112),(-22,140)]]
            poly(pts,dark,white);poly(pts[:3],a,white);line(pts[2:],a,9)
            facet(angle,177,44,10,white)
        arc(105,a,13);gem(84,6)
    elif family == 3:
        dot((0,0),167,a);dot((39,-25),154,dark)
        arc(166,white,6,60,250);arc(280,a,7,ry=60,tilt=15*v-47)
        star((58,-28),91,white,1.35);star((132,67),31,a)
    elif family == 4:
        for n,r in [(12+v,247),(5+v,174)]:
            for j in range(n):
                angle=360*j/n-90
                pts=[pol(angle+u,r*z) for u,z in [(0,1),(140/n,.63),(0,.22),(-140/n,.63)]]
                poly(pts,dark,white);poly(pts[:3],a,b);line(pts[:2],white,5)
        gem(70,6)
    else:
        for side in (-1,1):
            for j in range(3):
                pts=[(side*x,y) for x,y in [(0,230-89*j),(150,110-78*j),(235-j*15,-25-80*j-10*v),(66,62-80*j),(0,125-80*j)]]
                poly(pts,dark,a);poly(pts[1:4],a,white);line(pts[:3],white,8)
        facet(90,0,183,59,b);star((0,0),52,white,2.6)


if __name__ == '__main__':
    js=Path(__file__).with_name('grants.js').read_text('utf8')
    plates=json.loads(subprocess.check_output(['node','-e',js+'\nconsole.log(JSON.stringify(grantPlates))']))
    folder=p.out/'crests';folder.mkdir(exist_ok=True)
    for index,(key,values) in enumerate(plates.items()):
        if len(values)==6:
            p.render(index-4,crest,values[3:5],folder/(key+'.webp'))

