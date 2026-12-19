# Four original lettering glyphs for the title, drawn on a 100 x 100 grid.
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from pathlib import Path
fb=FontBuilder(1000,isTTF=True)
cmap={ord(c):'uni%04X'%ord(c) for c in '算力祈愿'}
order=['.notdef',*cmap.values()];fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap)
p=TTGlyphPen(None);glyphs={'.notdef':p.glyph()}
def shape(*pts):
 pts=list(zip(pts[::2],pts[1::2]))
 if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))<0:pts.reverse()
 for i,(x,y) in enumerate(pts):(p.lineTo if i else p.moveTo)((round(10*x),round(880-10*y)))
 p.closePath()
def bar(x,y,r,b):shape(x,y,r,y,r,b,x,b)
def done(c):glyphs[cmap[ord(c)]]=p.glyph()
for x in (2,50):
 shape(x,23,x+13,4,x+27,4,x+24,9,x+47,9,x+47,18,x+33,18,x+37,25,x+24,25,x+20,18,x+17,18,x+13,24,x,24)
shape(12,35,19,28,88,28,88,68,12,68)
# Three negative counters in the centre of 算
for y in (35,46,57):
 p.moveTo((260,880-y*10));p.lineTo((260,830-y*10));p.lineTo((740,830-y*10));p.lineTo((740,880-y*10));p.closePath()
shape(3,73,97,73,97,82,3,82);shape(26,68,41,68,41,84,30,96,11,96,26,81);bar(60,68,75,96);done('算')
shape(8,25,94,25,94,84,82,95,59,95,51,81,77,81,77,39,8,39)
shape(40,5,57,5,57,37,51,66,25,95,3,95,35,59,40,36);done('力')
shape(11,5,28,5,36,18,19,18);shape(4,22,41,22,41,32,29,47,29,96,15,96,15,61,4,72,4,53,23,34,4,34)
shape(29,47,42,59,42,76,29,64);shape(47,14,95,5,95,18,61,25,61,39,97,39,97,52,88,52,88,96,74,96,74,52,61,52,61,76,51,95,36,95,47,73);done('祈')
# Simplified 愿: the cliff wraps 白, 小 and the heart below it.
shape(9,5,96,5,96,14,22,14,22,67,15,96,2,96,9,65)
shape(51,14,65,14,62,20,90,20,90,49,28,49,28,20,48,20)
for y in (26,37):
 p.moveTo((410,880-y*10));p.lineTo((410,820-y*10));p.lineTo((770,820-y*10));p.lineTo((770,880-y*10));p.closePath()
shape(53,49,65,49,65,62,60,67,49,67,45,59,53,59)
shape(37,50,51,50,37,65,23,65);shape(68,50,81,50,96,64,81,64)
shape(26,70,37,70,32,92,20,92);shape(40,70,52,70,52,86,71,86,74,79,84,83,80,92,75,96,47,96,40,89)
shape(55,70,68,70,74,80,61,80);shape(80,68,92,68,99,87,88,87);done('愿')
fb.setupGlyf(glyphs);fb.setupHorizontalMetrics({g:(1000,getattr(v,'xMin',0)) for g,v in glyphs.items()});fb.setupHorizontalHeader(ascent=880,descent=-120)
fb.setupNameTable({'familyName':'Frontier Circuit','styleName':'Regular','fullName':'Frontier Circuit','psName':'FrontierCircuit-Regular','uniqueFontIdentifier':'FrontierCircuit1'})
fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=880,usWinDescent=120);fb.setupPost();fb.font.flavor='woff2';fb.save(Path(__file__).parent/'fonts'/'frontier-circuit.woff2')
