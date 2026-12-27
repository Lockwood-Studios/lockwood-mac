import sys,os,glob,json
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+"/../..");W=os.path.abspath(os.environ["AUDIT_OUT"]);F=ImageFont.truetype(R+'/public/assets/fonts/Silkscreen-Regular.ttf',16)
def cap(d,x,y,w,t):
    d.rectangle([x,y,x+w-1,y+21],fill=(20,20,24));d.text((x+5,y+1),t,font=F,fill=(255,243,176))
def grid(cells,cols,out,scale=1,bg=(60,60,68)):
    """cells: (caption, PIL image)"""
    ims=[(t,i.convert('RGB').resize((int(i.width*scale),int(i.height*scale)),Image.NEAREST) if scale!=1 else i.convert('RGB')) for t,i in cells]
    cw=max(i.width for _,i in ims);rows=[ims[k:k+cols] for k in range(0,len(ims),cols)]
    hs=[max(i.height for _,i in r)+22 for r in rows]
    S=Image.new('RGB',(cw*cols+6*(cols+1),sum(hs)+6*(len(hs)+1)),bg);d=ImageDraw.Draw(S);y=6
    for r,h in zip(rows,hs):
        x=6
        for t,i in r: cap(d,x,y,cw,t);S.paste(i,(x,y+22));x+=cw+6
        y+=h+6
    S.save(out);return S.size
def still(n): return Image.open(f'{W}/stills/{n}.png').convert('RGB')
def frame(a,k):
    d=glob.glob(f'{W}/frames/{a}*')[0];fs=sorted(os.listdir(d));return Image.open(f'{d}/{fs[min(k,len(fs)-1)]}').convert('RGB')
def strip(a,ks,out,cols,box=None,scale=1):
    return grid([(f'{a} {k/30:.2f}s',frame(a,k).crop(box) if box else frame(a,k)) for k in ks],cols,out,scale)
