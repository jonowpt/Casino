import sys,glob,os
from PIL import Image,ImageDraw
scs=sys.argv[1].split(',');sks='kitchen,xmas,contrast,light,dark,classic,future,oldtime'.split(',')
for sc in scs:
    ims=[(k,Image.open(f'/tmp/t/audit/{sc}-{k}.png')) for k in sks if os.path.exists(f'/tmp/t/audit/{sc}-{k}.png')]
    if not ims: continue
    w,h=ims[0][1].size;s=0.5;tw,th=int(w*s),int(h*s)
    cols=4;rows=(len(ims)+3)//4
    out=Image.new('RGB',(cols*tw+(cols-1)*6,rows*(th+18)),'white');d=ImageDraw.Draw(out)
    for i,(k,im) in enumerate(ims):
        x=(i%cols)*(tw+6);y=(i//cols)*(th+18);d.text((x+4,y+3),k,fill='black');out.paste(im.resize((tw,th)),(x,y+18))
    out.save(f'/tmp/t/audit/S-{sc}.png')
