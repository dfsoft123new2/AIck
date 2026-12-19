from pathlib import Path
import json,base64,io
from PIL import Image
root=Path(__file__).parent
ids=[row[0] for row in json.loads((root/'paint.json').read_text('utf8'))]
cols=30;rows=(len(ids)+cols-1)//cols; size=32
sheet=Image.new('RGB',(cols*size,rows*size))
rules=[]
for i,key in enumerate(ids):
 x,y=i%cols,i//cols
 with Image.open(root/'thumb'/f'{key}.webp') as img:
  sheet.paste(img.resize((size,size),Image.Resampling.LANCZOS),(x*size,y*size))
 rules.append(f'.plate-{key}{{--tile:{100*x/(cols-1):.5f}% {100*y/(rows-1):.5f}%}}')
b=io.BytesIO();sheet.save(b,'WEBP',quality=47,method=6)
css=''.join(rules)+f'.card.edition .art[class*="plate-"]{{--preview:url(data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()});background-image:var(--preview)!important;background-size:{cols*100}% {rows*100}%!important;background-position:var(--tile)!important;background-repeat:no-repeat}}.card.edition .art:has(>img.painted){{background-image:none!important}}'
(root/'atlas.css').write_text(css,'utf8');print(len(ids),len(b.getvalue()))
