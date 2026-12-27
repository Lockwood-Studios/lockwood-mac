import sys
from sheet import *
from multiprocessing import Pool
A=R+'/public/assets/'
os.makedirs(W+'/out/sheets',exist_ok=True)
def D(a): return glob.glob(f'{W}/frames/{a}*')[0]
def N(a): return len(os.listdir(D(a)))
def P(a): return json.load(open(glob.glob(f'{W}/pos/{a}*.json')[0]))
def ev(a,n,lo=0,hi=1): return [int(lo*N(a)+(hi-lo)*(N(a)-1)*i/max(1,n-1)) for i in range(n)]
def F(a,ks,box=None,s=1,t=''):
    r=[]
    for k in ks:
        i=frame(a,k); i=i.crop(box) if box else i
        r.append((f'{a.rstrip("_")} {t}{k/30:.2f}s',i.resize((int(i.width*s),int(i.height*s)),0)))
    return r
def T(a,key,ks,w,h,s=3,dy=0,t=''):
    """crop that follows sprite `key`; ks = frame numbers, or (n,lo,hi) spread over the frames where it is visible"""
    p=P(a);keys=key if isinstance(key,tuple) else (key,)
    vis=[k for k,f in enumerate(p) if any(o[0] in keys for o in f)]
    if isinstance(ks,tuple): n,lo,hi=ks;ks=[vis[int((len(vis)-1)*(lo+(hi-lo)*i/max(1,n-1)))] for i in range(n)]
    r=[]
    for k in ks:
        k=min(vis,key=lambda v:abs(v-k)); o=[o for o in p[k] if o[0] in keys][0]
        cx,cy=o[2],o[3]-(o[6]-.5)*o[5]+dy
        x=int(max(0,min(640-w,cx-w/2)));y=int(max(0,min(480-h,cy-h/2)));i=frame(a,k).crop((x,y,x+w,y+h))
        r.append((f'{a.rstrip("_")} {t}{k/30:.2f}s',i.resize((w*s,h*s),0)))
    return r
def ST(*l): return [(n,still(n)) for n in l]
def SPR(p,fw=None,s=3,bg=(150,170,140)):
    i=Image.open(A+p).convert('RGBA');fw=fw or i.width;o=[];nm=p.split('/')[-1][:-4]
    for k in range(i.width//fw):
        c=i.crop((k*fw,0,(k+1)*fw,i.height));b=Image.new('RGBA',c.size,bg);b.alpha_composite(c)
        o.append((f"{nm} {k}" if i.width>fw else nm,b.resize((c.width*s,c.height*s),0)))
    return o
def fit(l,w): return [(t,i.resize((w,int(i.height*w/i.width)),Image.LANCZOS)) for t,i in l]
def c08():
    L=json.load(open(W+'/L.json'));o=(L[1] if L[0] is None else L[0]);r=[]
    for n,zs in o['out']:
        im=still(n) if os.path.exists(f'{W}/stills/{n}.png') else still(n.replace('+',' '))
        its=[x for x in ('toy_car','basketball','kitchen_door_key','stomp_rocket','garage_key') if x in n]
        import re
        its=sorted(its,key=n.index);room=n[2:n.index(its[0])-1]
        for z,it in zip(zs,its):
            sp=n[n.index(it)+len(it)];cx,cy=z['x']+z['w']/2,z['y']+z['h']/2;x=int(min(max(cx-50,0),540));y=int(min(max(cy-40,0),320))
            r.append((f'{it.replace("kitchen_door_key","kit_key")} spot {int(sp)+1}',im.crop((x,y,x+100,y+80)).resize((300,240),0)))
    return r
def c12():
    import base64,io,re
    L=json.load(open(W+'/L.json'));o=(L[1] if L[0] is None else L[0]);r=[]
    def dec(b,s):
        i=Image.open(io.BytesIO(base64.b64decode(b))).convert('RGBA');g=Image.new('RGBA',i.size,(120,150,110));g.alpha_composite(i);s=s or max(1,150//max(i.size));return g.resize((i.width*s,i.height*s),0)
    for k,v in o['cur'].items(): r.append((k.replace('_locked',' lock').replace('arrow_','arr '),dec(re.search(r'base64,([^")]+)',v).group(1),6)))
    for k,v in o['tex']: r.append((k.replace('obstacle','obst'),dec(v.split(',')[1],None)))
    return r
def objs():
    r=[]
    for d in ('items','memory','tea','kitchen','race','ambient','backyard','garage','bedroom','playhouse','sport_court'):
        for p in sorted(glob.glob(f'{A}{d}/*.png')):
            q=os.path.relpath(p,A)
            if 'bg_0' in q or 'occluder' in q or 'bed_' in q: continue
            i=Image.open(p);r+=[(t[:15],m) for t,m in SPR(q,None,max(1,min(4,180//max(i.size))))]
    return r
def track(a,ks):
    return F(a,ks,(0,0,640,400),.75)
DR=[190,205,219,225]
S={
'C01_title_and_menus':(lambda:ST('S02_title','S03_menu_new_player','S08_menu_with_save','S09_confirm_new_game'),2),
'C02_settings_load_backpack':(lambda:ST('S05_settings','S07_load_game_no_save','S10_load_game_with_save','U_detail_toy_car'),2),
'C03_mac_shell_and_phone':(lambda:fit(ST('S01_mac_off','S42_desktop_off_1440x900','S40_phone_landscape','S43_phone_landscape_on'),620)+[('power-on, 0.3 s',Image.open(glob.glob(W+'/frames/A01_power_on/n001*')[0]).convert('RGB').resize((620,388))),('power-on, 1.2 s',Image.open(glob.glob(W+'/frames/A01_power_on/n005*')[0]).convert('RGB').resize((620,388)))],2),
'C04_bedroom_bathroom_kitchen_family':(lambda:ST('R02_bedroom_backpack','R04_bathroom_theo','R05_kitchen_before_breakfast','R07_family_room'),2),
'C05_backyard_court_playground_playhouse':(lambda:ST('R08_backyard','R11_sport_court','R12_playground','R09_playhouse'),2),
'C06_garage_foyer_race_tea':(lambda:ST('R10_garage','S35_foyer_parents_line','S20_race','S21_tea'),2),
'C07_memory_slide_states':(lambda:ST('S22_memory')+F('A30_',[200])+ST('R06_kitchen_breakfast_served','R13_backyard_rocket_on_launcher'),2),
'C08_hiding_spots':(c08,5),
'C09_children_sprites':(lambda:SPR('characters/theo.png',64,3)+SPR('characters/lucy.png',48,3)+SPR('characters/lucy_clap.png',48,3)+SPR('characters/theo_shoot.png',64,3)+SPR('characters/theo_slide.png',64,3)+SPR('characters/lucy_slide.png',48,3)+SPR('characters/theo_front.png',None,2),7),
'C10_children_from_behind_parents_bed':(lambda:SPR('characters/theo_back.png',64,3)+SPR('characters/lucy_back.png',48,3)+SPR('foyer/parents.png',None,2)+SPR('bedroom/bed_empty.png',None,1)+SPR('bedroom/bed_asleep.png',None,1)+SPR('bedroom/bed_sit.png',None,1),9),
'C11_objects':(objs,8),
'C12_cursors_and_code_drawn':(c12,9),
'C13_opening_story_wake_up':(lambda:F('A04_',[17,60,110,160],(40,170,600,310),.5*1.0)+F('A05_',[35,60,110,150,186,189,192,196],(90,130,410,390),1),4),
'C14_idle_and_walk':(lambda:T('A06_','theo',[20,40],70,104)+T('A31_','theo',[10,14,18,22,26,30],70,104)+T('A32_','theo',[10,14],70,104)+T('A14_','lucy',[0,20],70,104,3,-8)+T('A31_','lucy',[80,84,88,92,96,99],70,104,3,-8)+T('A32_','lucy',[18,22],70,104,3,-8),10),
'C15_pickup_hints_fade':(lambda:F('A08_',ev('A08_',4,.2,.75),(240,160,560,400))+F('A09_',ev('A09_',4,.2,.9),(80,240,400,480))+F('A07_',ev('A07_',4,.05,.6),(140,200,460,400))+F('A33_',ev('A33_',4,.35,.75),(0,170,320,410))+F('A10_',[63,65,80,84],None,.5),4),
'C16_kitchen_cupboard_visitors':(lambda:T('A15a','gag_frog',(6,0,.9),90,100,2)+T('A15b','gag_spider',(6,0,.95),90,100,2)+T('A15d','gag_mouse',(6,0,.97),90,100,2)+T('A15h','gag_ball',(6,0,.95),90,100,2)+T('A15f','lucy_clap',(6,0,1),90,100,2),6),
'C17_ambient_indoors':(lambda:F('A11_',DR,(395,195,495,260),3)+F('A14_',[0,60,120,180],(555,0,640,55),3.53)+F('A16_',[0,30,60,90],(330,122,430,187),3)+F('A18_',[0,15,60,75],(360,0,480,78),2.5)+T('A19_','bird',(4,.1,.9),100,65,3),4),
'C18_ambient_outdoors':(lambda:T('A22_','robin',[0,60,120,200],100,65,3)+T('A22_','bird',(4,.2,.6),100,65,3)+T('A23_','butterfly',[0,3,6,9],100,65,3)+F('A24_',[0,27,54,81],(360,120,460,250),3)+T('A24_','leaf',(4,.2,.8),100,65,3),4),
'C19_race_overview':(lambda:F('A20_',ev('A20_',6,.1,.9),None,.6)+F('A21_',ev('A21_',9,.24,.9),None,.6),3),
'C20_race_closeups':(lambda:T('A21_','car_top',[205,212,219,226],100,70,4)+T('A21_','car_side',(8,.02,.33),100,90,4),4),
'C21_tea_party':(lambda:F('A25_',ev('A25_',20,.01,.94),(80,190,560,480),.8 if 0 else 1)[:0]+F('A25_',ev('A25_',20,.01,.94),(100,180,520,400),1)[:20],4),
'C22_memory_boxes':(lambda:F('A26_',ev('A26_',9,0,.8),None,.6)+F('A26_',[0,2,3,6],(180,90,400,240),1.75)[:3],3),
'C23_hoops_overview':(lambda:F('A27_',ev('A27_',15,.02,.98),(150,60,640,400),1)[:15],3),
'C24_hoops_closeups':(lambda:T('A27_','theo_shoot',(10,0,.14),100,130,3)+T('A27_','item_basketball',[k for k,f in enumerate(P('A27_')) if any(o[0]=='item_basketball' and o[2] in(422,484,547) for o in f)][::9][:5],100,130,3),5),
'C25_rocket_overview':(lambda:F('A28_',ev('A28_',12,.05,.85),None,.75),3),
'C26_rocket_closeups':(lambda:T('A28_','rocket_flying',[150,320,325,330,335,340],140,130,3,40)+sum([T('A28_',k,[max(((k2 for k2,f in enumerate(P('A28_')) if any(o[0]==k and 40<o[2]<600 and 20<o[3]<380 for o in f))),default=400)],140,130,3) for k in ('sky_kite','sky_plane','sky_satellite','sky_ufo','sky_moon','sky_comet','sky_astronaut','sky_planet')],[])+F('A28_',[690],(480,280,620,410),3),5),
'C27_slide_overview':(lambda:F('A29_',ev('A29_',6,.12,.95),(80,130,560,400),1)+F('A30_',ev('A30_',6,.1,.92),(80,130,560,400),1),3),
'C28_slide_closeups':(lambda:T('A29_','lucy_slide',[60,75,90,105],110,95,3,-8)+T('A30_','lucy_slide',(4,.86,1),110,95,3,-8)+T('A30_','obstacle_leaf',(4,.1,.16),110,95,3)+T('A29_','obstacle_mud',(4,.15,.4),110,95,3),4),
'C29_ending_overview':(lambda:F('A38_',ev('A38_',12,.03,.98),None,.75),3),
'C30_ending_closeups':(lambda:T('A38_','theo_back',[36,38,40,42,43],100,130,3,-10)+T('A38_','lucy_back',[45,47,49,51,53],100,130,3,-10)+T('A38_','theo_back',[118,121,124,128,133],100,130,3,10),5),
}
def run(k):
    f,c=S[k]
    try: return k,grid(f(),c,f'{W}/out/sheets/{k}.png'),os.path.getsize(f'{W}/out/sheets/{k}.png')//1024
    except Exception as e: import traceback;return k,'ERR',traceback.format_exc()[-400:]
if __name__=='__main__':
    ks=[k for k in S if len(sys.argv)<2 or any(k.startswith(a) for a in sys.argv[1:])]
    with Pool(8) as p:
        for r in p.imap(run,ks): print(*r)
