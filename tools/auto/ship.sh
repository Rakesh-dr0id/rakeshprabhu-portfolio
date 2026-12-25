cd .; P=../../public/auto; mkdir -p $P ../../tools/auto
python3 - <<'P'
from PIL import Image
for n in ('auto','folk'):
  for k,q in (('color',86),('orm',80),('normal',88)):
    i=Image.open(f'{n}-{k}.png').convert('RGB')
    for s in (2048,1024): i.resize((s,s),Image.LANCZOS).save(f'../../public/auto/{n}-{k}-{s}.webp',quality=q,method=6)
P
cp auto-high.json auto-mid.json auto-low.json folk-high.json folk-mid.json folk-low.json $P/; for f in people.py cast.py bakep.py lookp.py runp.sh model.py stuff.py bake.py look.py art.py run.sh ship.sh; do sed "s,./,./,g; s,.,.,g; s,../../,../../,g" $f > ../../tools/auto/$f; done; cp anek.ttf ../../tools/auto/; ls -la $P
