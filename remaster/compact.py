"""Run after paint.py, foil.py or stage.py, before build.mjs. Uses only local prints."""
from pathlib import Path
from io import BytesIO
from base64 import b64encode
from PIL import Image
import json, re

root = Path(__file__).resolve().parent
(root/'compact').mkdir(exist_ok=True)

def inline(im, width, quality):
    data = BytesIO()
    im.resize((width, round(im.height*width/im.width)), Image.Resampling.LANCZOS).save(data, 'WEBP', quality=quality)
    return 'url(data:image/webp;base64,' + b64encode(data.getvalue()).decode('ascii') + ')'

# Give each print a tiny independent first paint, not one giant texture that
# has to be decoded and scaled for every visible card on a weak GPU.
rules = []
for name, *_ in json.loads((root/'paint.json').read_text('utf8')):
    assert re.fullmatch('[a-zA-Z0-9_-]+', name), name
    with Image.open(root/'art'/f'{name}.webp') as im:
        small = im.resize((240,240), Image.Resampling.LANCZOS)
        small.save(root/'compact'/f'{name}.webp',quality=83)
        rules.append(f':is(.art,.ic,.sic).plate-{name}{{background-image:{inline(small,48,58)}}}')
for v in range(5):
    with Image.open(root/'foil'/f'{v}.webp') as im:
        rules.append(f'.card.edition.v{v}.compact[data-skin] .art::after,.card.edition.v{v}[data-skin] .art .die{{background-image:{inline(im,256,88)}}}')
for stage in sorted((root/'stage').glob('*.webp')):
    with Image.open(stage) as im:
        rules.append(f'.rev-world.scene-{stage.stem}{{background-image:{inline(im,144,62)}}}')
(root/'previews.css').write_text('\n'.join(rules)+'\n', encoding='utf8')
print(len(rules),'previews;', (root/'previews.css').stat().st_size,'bytes')
