# run from the folder holding ./ex (innoextract output) and ./alpha1s_description
import glob,hashlib,json,os,shutil,trimesh,yaml,xml.etree.ElementTree as E
D='alpha1s_description'
def fix(s):
    for c in ('latin1','cp1252'):
        try: return s.encode(c).decode('gbk')
        except UnicodeError: pass
    return s
mp3={}
for p in glob.glob('ex/app/defaultTemplate/**/*.mp3',recursive=True): mp3.setdefault(fix(os.path.basename(p)[:-4]).lower(),p)
acts=[];seen=set()
for p in sorted(glob.glob('ex/app/defaultTemplate/**/*.hts',recursive=True),key=lambda p:('1P2016' in p,'/EN/' not in p,p)):
    d=open(p,'rb').read();h=hashlib.md5(d).hexdigest()
    if h in seen: continue
    seen.add(h);fr=[];last=[90,90,90,90,90,90,90,60,76,110,90,90,120,104,70,90]
    for i in range(0,len(d)-32,33):
        k=d[i:i+33]
        if k[:3]!=b'\xfb\xbf\x01': continue
        last=[a if a<=180 else b for a,b in zip(k[8:24],last)]
        run=k[28]*20;fr.append(last+[run,max(run,(k[29]<<8|k[30])*20)])
    if not fr: continue
    n=fix(os.path.basename(p)[:-4]);a={'name':n+(' (1P)' if '1P2016' in p else ''),'frames':fr}
    if n.lower() in mp3:
        a['music']=h[:8]+'.mp3';shutil.copy(mp3[n.lower()],f'{D}/web/music/{a["music"]}')
    acts.append(a);print(a['name'],len(fr),round(sum(f[17] for f in fr)/1000,1),'s',a.get('music',''))
import re,struct
tag='Action'.encode('utf-16le');mark=struct.pack('<II',132,132)
for p in sorted(glob.glob('ex/app/defaultTemplate/*.tpl')+glob.glob('ex/app/Layer/motion/*.tpl')):
    d=open(p,'rb').read();fr=[]
    for m in re.finditer(re.escape(tag),d):
        run,total=struct.unpack_from('<ff',d,m.start()-8);k=d.find(mark,m.end())
        if k<0: continue
        pr=struct.unpack_from('<32I',d,k+8);ang=dict(zip(pr[::2],pr[1::2]))
        if sorted(ang)!=list(range(1,17)) or max(ang.values())>180: continue
        fr.append([ang[i] for i in range(1,17)]+[int(run*20),int(max(run,total)*20)])
    n=os.path.basename(p)[:-4]
    if not fr: print('NO FRAMES',n);continue
    if any(a['frames']==fr for a in acts): continue
    if any(a['name'].lower()==n.lower() for a in acts): n+=' (tpl)'
    acts.append({'name':n,'frames':fr});print(n,len(fr),'tpl')
print('total actions',len(acts))
# servo range = what the official actions and InitAngle actually use
cfg=yaml.safe_load(open(f'{D}/config/servo_map.yaml'))['joints']
lim=[]
for i,c in enumerate(cfg):
    v=[f[i] for a in acts for f in a['frames']]+[c['servo_init']]
    lim.append({'off':c['offset_deg'],'min':min(v),'max':max(v)})
json.dump(lim,open(f'{D}/web/servo.json','w'))
y=open(f'{D}/config/servo_map.yaml').read().split('\n');k=0
for n,line in enumerate(y):
    if 'servo_min' in line:
        y[n]=re.sub(r'servo_min: \d+, servo_max: \d+',f'servo_min: {lim[k]["min"]}, servo_max: {lim[k]["max"]}',line);k+=1
open(f'{D}/config/servo_map.yaml','w').write('\n'.join(y))
from math import radians
for f in ('alpha1s','alpha1s_relative','alpha1s_mujoco'):
    p=f'{D}/urdf/{f}.urdf';it=iter(lim)
    def sub(m):
        l=next(it);return f'lower="{radians(l["min"]+l["off"]):.5f}" upper="{radians(l["max"]+l["off"]):.5f}"'
    s=re.sub(r'lower="[^"]*" upper="[^"]*"',sub,open(p).read());open(p,'w').write(s)
print([(l['min'],l['max']) for l in lim])
json.dump(sorted(acts,key=lambda a:a['name'].lower()),open(f'{D}/web/actions.json','w'),ensure_ascii=False,separators=(',',':'))
# MJCF with inline hull vertices
u=E.parse(f'{D}/urdf/alpha1s.urdf').getroot()
links={l.get('name'):l for l in u.findall('link')};js=[j for j in u.findall('joint') if j.get('type')=='revolute']
assets=[];acts_x=[]
def body(name,pos,joint):
    l=links[name];i=l.find('inertial');I=i.find('inertia').attrib
    s=f'<body name="{name}" pos="{pos}">'
    if joint is None: s+='<freejoint/>'
    else:
        n=joint.get('name');s+=f'<joint name="{n}" axis="{joint.find("axis").get("xyz")}" armature="0.005" damping="0.05"/>'
        acts_x.append(f'<position name="{n}" joint="{n}" kp="20" kv="0.5" forcerange="-0.98 0.98"/>')
    s+=f'<inertial pos="{i.find("origin").get("xyz")}" mass="{i.find("mass").get("value")}" fullinertia="{I["ixx"]} {I["iyy"]} {I["izz"]} {I["ixy"]} {I["ixz"]} {I["iyz"]}"/>'
    for c in l.findall('collision'):
        fn=c.find('geometry/mesh').get('filename').split('meshes/')[1];m=os.path.basename(fn)[:-4]
        v=trimesh.load(f'{D}/meshes/{fn}').vertices
        assets.append(f'<mesh name="{m}" vertex="{" ".join("%.5f"%x for x in v.ravel())}"/>');s+=f'<geom type="mesh" mesh="{m}"/>'
    for j in js:
        if j.find('parent').get('link')==name: s+=body(j.find('child').get('link'),j.find('origin').get('xyz'),j)
    return s+'</body>'
tree=body('base_link','0 0 0.21',None)
acts_x.sort(key=lambda s:[j.get('name') for j in js].index(s.split('"')[1]))
open(f'{D}/mujoco/alpha1s.xml','w').write('<mujoco><option timestep="0.002" integrator="implicitfast"/><default><geom friction="0.5 0.005 0.0001"/></default><asset>'+''.join(assets)+'</asset><worldbody><geom name="floor" type="plane" size="2 2 .1"/>'+tree+'</worldbody><actuator>'+''.join(acts_x)+'</actuator></mujoco>')
import mujoco;m=mujoco.MjModel.from_xml_path(f'{D}/mujoco/alpha1s.xml');print('mjcf ok',m.nu,m.nq,m.body_mass.sum())
