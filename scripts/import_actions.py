#!/usr/bin/env python3
"""Rebuild web/actions, web/music, actions.json (categories from web/action_categories.json) and servo ranges (stdlib only).
usage: python scripts/import_actions.py ["folder with downloaded actions" ...]
One action per name: 1S .hts, then 1P .hts, then .tpl. .zip downloads are unpacked."""
import json,math,os,re,shutil,struct,sys,tempfile,zipfile,hashlib
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');W=os.path.join(ROOT,'web')
CATS={}
if os.path.exists(os.path.join(W,'action_categories.json')):
    CATS={k.lower():v for k,v in json.load(open(os.path.join(W,'action_categories.json'),encoding='utf-8')).items()}
def fix(s):
    for c in ('latin1','cp1252'):
        try: return s.encode(c).decode('gbk')
        except UnicodeError: pass
    return s
def frames(path):
    d=open(path,'rb').read();out=[]
    if path.lower().endswith('.hts'):
        last=[90]*16
        for i in range(0,len(d)-32,33):
            k=d[i:i+33]
            if k[:3]!=b'\xfb\xbf\x01': continue
            last=[a if a<=180 else b for a,b in zip(k[8:24],last)];out.append(last)
    else:
        for m in re.finditer(re.escape('Action'.encode('utf-16le')),d):
            j=d.find(struct.pack('<II',132,132),m.end())
            if j<0: continue
            p=struct.unpack_from('<32I',d,j+8);a=dict(zip(p[::2],p[1::2]))
            if sorted(a)==list(range(1,17)) and max(a.values())<=180: out.append([a[i] for i in range(1,17)])
    return out
tmp=tempfile.mkdtemp();hts={};mp3={}
sources=sys.argv[1:]+[os.path.join(W,'actions'),os.path.join(W,'music')]
for n,src in enumerate(sources):
    todo=[src]
    for folder in todo:
        for base,_,fs in os.walk(folder):
            for f in sorted(fs):
                p=os.path.join(base,f);stem,ext=os.path.splitext(fix(f));ext=ext.lower()
                stem=re.sub(r'[#?%]|\s*\((1P|tpl)\)$','',stem).strip();key=stem.lower()
                if ext=='.zip':
                    out=tempfile.mkdtemp(dir=tmp);zipfile.ZipFile(p).extractall(out);todo.append(out)
                elif ext=='.mp3': mp3.setdefault(key,p)
                elif ext in('.hts','.tpl') and frames(p):
                    rank=(ext=='.tpl','1P2016' in p,n,'/EN/' not in p.replace('\\','/'))
                    if key not in hts or rank<hts[key][0]: hts[key]=(rank,stem,p,ext)
# identical content under two names (CN/EN folders): keep one
seen=set();picked=[]
for key,(rank,stem,p,ext) in sorted(hts.items(),key=lambda kv:(kv[1][0],kv[0])):
    h=hashlib.md5(open(p,'rb').read()).hexdigest()
    if h not in seen: seen.add(h);picked.append((key,stem,p,ext))
stage=tempfile.mkdtemp(dir=tmp);os.mkdir(stage+'/actions');os.mkdir(stage+'/music');acts=[];values=[]
for key,stem,p,ext in sorted(picked):
    a={'name':stem,'file':stem+ext};shutil.copy(p,f'{stage}/actions/{a["file"]}')
    if key in mp3: a['music']=stem+'.mp3';shutil.copy(mp3[key],f'{stage}/music/{a["music"]}')
    a['category']=CATS.get(key,'other')
    values+=frames(p);acts.append(a)
for d in('actions','music'):
    shutil.rmtree(f'{W}/{d}',ignore_errors=True);shutil.copytree(f'{stage}/{d}',f'{W}/{d}')
json.dump(acts,open(f'{W}/actions.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
y=open(f'{ROOT}/config/servo_map.yaml',encoding='utf-8').read().split('\n');lim=[]
for n,line in enumerate(y):
    m=re.search(r'offset_deg: (-?\d+), servo_init: (\d+)',line)
    if not m: continue
    v=[f[len(lim)] for f in values]+[int(m[2])];lim.append({'off':int(m[1]),'min':min(v),'max':max(v)})
    y[n]=re.sub(r'servo_min: \d+, servo_max: \d+',f'servo_min: {min(v)}, servo_max: {max(v)}',line)
open(f'{ROOT}/config/servo_map.yaml','w',encoding='utf-8').write('\n'.join(y))
json.dump(lim,open(f'{W}/servo.json','w'))
for f in('alpha1s','alpha1s_relative','alpha1s_mujoco'):
    p=f'{ROOT}/urdf/{f}.urdf';it=iter(lim)
    def sub(m):
        l=next(it);return f'lower="{math.radians(l["min"]+l["off"]):.5f}" upper="{math.radians(l["max"]+l["off"]):.5f}"'
    s=re.sub(r'lower="[^"]*" upper="[^"]*"',sub,open(p,encoding='utf-8').read());open(p,'w',encoding='utf-8').write(s)
shutil.rmtree(tmp)
print(len(acts),'actions,',sum('music' in a for a in acts),'with music')
for i,l in enumerate(lim): print(f'servo {i+1}: {l["min"]}..{l["max"]}')
