cd .; rm -f look-*.png
python3 -W ignore lookp.py "$1" "$2" 2>&1 | grep -v "^Fra\|Saved\|Time\|^$\|Deprec" | tail -12
python3 -c "
from PIL import Image,glob
" 2>/dev/null; python3 -c "
from PIL import Image
import glob
f=sorted(glob.glob('look-*.png')); o=Image.new('RGB',(1520,560*((len(f)+1)//2)))
for i,p in enumerate(f): o.paste(Image.open(p).convert('RGB'),((i%2)*760,(i//2)*560))
o.save('look.jpg',quality=90)"
