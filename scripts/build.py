import os,shutil,numpy as np,trimesh,coacd,yaml
from scipy.spatial.transform import Rotation as Rot
from fbx import *
OUT='alpha1s_description'; PKG=OUT
for d in ['urdf','meshes/visual','meshes/collision','config','launch','rviz','mujoco','scripts']: os.makedirs(f'{OUT}/{d}',exist_ok=True)
# id: (fbx node, joint name, xml axis, offset, init, zh)
J={1:('righthand3','r_shoulder_pitch',(1,0,0),-90,90,'右肩前後擺'),2:('righthand2','r_shoulder_roll',(0,-1,0),0,90,'右肩開合'),3:('righthand1','r_elbow',(0,-1,0),-90,90,'右手肘'),
4:('lefthand3','l_shoulder_pitch',(-1,0,0),-90,90,'左肩前後擺'),5:('lefthand2','l_shoulder_roll',(0,-1,0),-180,90,'左肩開合'),6:('lefthand1','l_elbow',(0,-1,0),-90,90,'左手肘'),
7:('rightleg5','r_hip_roll',(0,1,0),-90,90,'右髖側擺'),8:('rightleg4','r_hip_pitch',(1,0,0),-90,60,'右髖前後'),9:('rightleg3','r_knee',(-1,0,0),-120,76,'右膝'),10:('rightleg2','r_ankle_pitch',(-1,0,0),-95,110,'右踝前後'),11:('rightleg1','r_ankle_roll',(0,1,0),-90,90,'右踝側擺'),
12:('leftleg5','l_hip_roll',(0,1,0),-90,90,'左髖側擺'),13:('leftleg4','l_hip_pitch',(-1,0,0),-90,120,'左髖前後'),14:('leftleg3','l_knee',(1,0,0),-60,104,'左膝'),15:('leftleg2','l_ankle_pitch',(1,0,0),-85,70,'左踝前後'),16:('liftleg1','l_ankle_roll',(0,-1,0),-90,90,'左踝側擺')}
PARENT={1:0,2:1,3:2,4:0,5:4,6:5,7:0,8:7,9:8,10:9,11:10,12:0,13:12,14:13,15:14,16:15}
LINK={0:'base_link',**{i:J[i][1]+'_link' for i in J}}
ver,r=load('ex/app/Robot/Alpha1s.FBX')
O={o.props[0]:o for o in r.one('Objects').ch}
C=[c.props for c in r.one('Connections').ch]
kids={}
for c in C: kids.setdefault(c[2],[]).append(c[1])
name=lambda o:o.props[1].split('\0')[0]
def T(t=(0,0,0),R=np.eye(3),s=(1,1,1)):
    M=np.eye(4);M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
eul=lambda v:Rot.from_euler('xyz',v,degrees=True).as_matrix()
def v3(p,k,d=0): return np.array(p.get(k,[d]*3),float)
def local(p):
    Rp,Sp=v3(p,'RotationPivot'),v3(p,'ScalingPivot')
    return (T(v3(p,'Lcl Translation'))@T(v3(p,'RotationOffset'))@T(Rp)@T(R=eul(v3(p,'PreRotation')))@T(R=eul(v3(p,'Lcl Rotation')))
      @T(R=eul(v3(p,'PostRotation')).T)@T(-Rp)@T(v3(p,'ScalingOffset'))@T(Sp)@T(s=v3(p,'Lcl Scaling',1))@T(-Sp))
node2id={J[i][0]:i for i in J}
pframe={}
pivot={};parts={i:[] for i in LINK}
def walk(uid,G,link):
    for k in kids.get(uid,[]):
        o=O.get(k)
        if o is None or o.name!='Model': continue
        p=p70(o);W=G@local(p);n=name(o);l=link
        i=node2id.get(n)
        # only accept a motor node under its expected parent (the FBX also has a dummy "leftleg5")
        if i and PARENT[i]==link and i not in pivot: l=i;pivot[i]=W[:3,3];pframe[i]=G[:3,:3]/np.cbrt(np.linalg.det(G[:3,:3]))
        if n=='bady': pivot[0]=W[:3,3]
        if o.props[2]=='Mesh' and (pivot.get(0) is not None):
            geo=T(v3(p,'GeometricTranslation'),eul(v3(p,'GeometricRotation')),v3(p,'GeometricScaling',1))
            g=[O[c] for c in kids.get(k,[]) if O.get(c) is not None and O[c].name=='Geometry']
            mats=[p70(O[c]) for c in kids.get(k,[]) if O.get(c) is not None and O[c].name=='Material']
            for gg in g: parts[l].append((n,gg,W@geo,mats))
        walk(k,W,l)
walk(0,np.eye(4),0)
assert len(pivot)==17
M=np.array([[0,0,1],[1,0,0],[0,1,0]],float)   # FBX(X left,Y up,Z front) -> REP-103
S=r.one('GlobalSettings');U=p70(S)['UnitScaleFactor'][0]/100
base=M@pivot[0]*U
P={i:M@pivot[i]*U-base for i in pivot}
meshes={};norms={}
for l,lst in parts.items():
    bycol={};byn={}
    for n,g,W,mats in lst:
        V=g.one('Vertices').props[0].reshape(-1,3)
        V=(V@W[:3,:3].T+W[:3,3])@M.T*U-base-P[l]
        idx=g.one('PolygonVertexIndex').props[0]
        le=g.one('LayerElementMaterial');mi=le.one('Materials').props[0];same=le.one('MappingInformationType').props[0]=='AllSame'
        flip=np.linalg.det(W[:3,:3])<0
        ne=g.one('LayerElementNormal');assert ne.one('MappingInformationType').props[0]=='ByPolygonVertex' and ne.one('ReferenceInformationType').props[0]=='Direct'
        N=ne.one('Normals').props[0].reshape(-1,3)@np.linalg.inv(W[:3,:3])@M.T;N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;ci=0
        poly=[];pi=0
        for x in idx:
            poly.append((x if x>=0 else -x-1,ci));ci+=1
            if x<0:
                m=mi[0] if same else mi[pi]
                col=tuple(np.round(mats[m].get('DiffuseColor',[.8,.8,.8]),3)) if mats else (.8,.8,.8)
                for k in range(1,len(poly)-1):
                    f=[poly[0],poly[k],poly[k+1]]
                    if flip: f=f[::-1]
                    bycol.setdefault(col,[]).append(V[[a for a,_ in f]]);byn.setdefault(col,[]).append(N[[b for _,b in f]])
                poly=[];pi+=1
    meshes[l]=bycol;norms[l]=byn
for l,bc in meshes.items():
    ln=LINK[l];n=1;nn=1
    with open(f'{OUT}/meshes/visual/{ln}.obj','w') as o, open(f'{OUT}/meshes/visual/{ln}.mtl','w') as m:
        o.write(f'mtllib {ln}.mtl\n')
        for k,(col,tris) in enumerate(bc.items()):
            tris=np.array(tris);u,inv=np.unique(tris.reshape(-1,3).round(6),axis=0,return_inverse=True)
            m.write(f'newmtl c{k}\nKd {col[0]} {col[1]} {col[2]}\n')
            o.write(f'usemtl c{k}\n'+''.join('v %.6f %.6f %.6f\n'%tuple(v) for v in u))
            nu,ni=np.unique(np.array(norms[l][col]).reshape(-1,3).round(3),axis=0,return_inverse=True)
            o.write(''.join('vn %.3f %.3f %.3f\n'%tuple(v) for v in nu))
            o.write(''.join('f %d//%d %d//%d %d//%d\n'%(f[0]+n,g[0]+nn,f[1]+n,g[1]+nn,f[2]+n,g[2]+nn) for f,g in zip(inv.reshape(-1,3),ni.reshape(-1,3))));n+=len(u);nn+=len(nu)
full={l:trimesh.Trimesh(*(lambda t:(t.reshape(-1,3),np.arange(len(t)*3).reshape(-1,3)))(np.concatenate([np.array(x) for x in bc.values()]))) for l,bc in meshes.items()}
import os
from concurrent.futures import ProcessPoolExecutor
def decomp(l):
    cache=f'cache_{l}.npy'
    if os.path.exists(cache): return l,np.load(cache,allow_pickle=True).tolist()
    coacd.set_log_level('error');m=full[l]
    s=m.simplify_quadric_decimation(face_count=4000) if len(m.faces)>4000 else m
    hs=coacd.run_coacd(coacd.Mesh(s.vertices,s.faces),threshold=0.12,max_convex_hull=8,preprocess_resolution=30,mcts_iterations=30,mcts_nodes=10,resolution=500,merge=True)
    out=[(np.clip(v,*m.bounds),f) for v,f in hs]
    np.save(cache,np.array(out,dtype=object),allow_pickle=True);return l,out
col={}
for m in full.values(): m.merge_vertices()
with ProcessPoolExecutor(os.cpu_count()) as ex:
    for l,hs in ex.map(decomp,list(full)):
        col[l]=[]
        for k,(v,f) in enumerate(hs):
            h=trimesh.Trimesh(np.array(v,float),np.array(f,int)).convex_hull
            h.export(f'{OUT}/meshes/collision/{LINK[l]}_{k:02d}.stl');col[l].append(h)
        print(LINK[l],len(full[l].faces),len(col[l]),np.round(full[l].extents*1000,1),flush=True)
# inertials
TOTAL,SERVO,BATT=1.63,0.042,0.10
hull={l:full[l].convex_hull for l in full}
rest=TOTAL-16*SERVO-BATT;vol=sum(h.volume for h in hull.values())
inert={}
for l,h in hull.items():
    m=rest*h.volume/vol;h.density=m/h.volume
    items=[(m,h.center_mass,h.moment_inertia)]
    cube=lambda mm,c,e:(mm,c,np.diag([e[1]**2+e[2]**2,e[0]**2+e[2]**2,e[0]**2+e[1]**2])*mm/12)
    for c in J:  # servo of joint c sits at the pivot, carried by the child link
        if c==l: items.append(cube(SERVO,np.zeros(3),(.045,.0225,.03)))
    if l==0: items.append(cube(BATT,np.array([-.02,0,0.04]),(.02,.07,.04)))
    mt=sum(i[0] for i in items);com=sum(i[0]*i[1] for i in items)/mt
    I=sum(i[2]+i[0]*(np.dot(d:=i[1]-com,d)*np.eye(3)-np.outer(d,d)) for i in items)
    inert[l]=(mt,com,I)
VEL,EFF=5.25,0.98
ax={i:tuple(int(x) for x in np.round(M@pframe[i]@np.array(J[i][2]))) for i in J}
print('axes',ax)
for i in J: print(i,np.round(P[i]*1000,1))
fmt=lambda v:' '.join('%.6g'%(x+0.0) for x in v)
# default stance (servo = InitAngle) and footprint height
qinit={i:np.radians(J[i][4]+J[i][3]) for i in J}
def fk(q):
    X={0:np.eye(4)}
    for i in J:
        p=PARENT[i];X[i]=X[p]@T(P[i]-P[p])@T(R=Rot.from_rotvec(np.array(ax[i])*q[i]).as_matrix())
    return X
X=fk(qinit)
low=min((full[l].vertices@X[l][:3,:3].T+X[l][:3,3])[:,2].min() for l in full)
soles={}
for l,s in ((11,'r'),(16,'l')):
    v=full[l].vertices;z=v[:,2].min();b=v[v[:,2]<z+0.002];soles[l]=(s,[*(b.min(0)+b.max(0))[:2]/2,z])
def urdf(kind):
    o=['<?xml version="1.0"?>','<!-- UBTech Alpha 1S, generated from Alpha1s.FBX + Alpha1s.xml (PC software 2.3.1). REP-103, metres. q=0: FBX model pose. Inertials are ESTIMATES. -->','<robot name="alpha1s">']
    if kind=='mujoco': o.append('<mujoco><compiler meshdir="../meshes/collision" strippath="true" balanceinertia="true" discardvisual="true" fusestatic="false"/></mujoco>')
    if kind!='mujoco':
        o+=['<link name="base_footprint"/>','<joint name="base_footprint_joint" type="fixed"><parent link="base_footprint"/><child link="base_link"/>',f'  <origin xyz="0 0 {-low:.6f}"/></joint>']
    for l,ln in LINK.items():
        if l:
            sid,p=l,PARENT[l];off=J[l][3];lo,hi=np.radians([off,off+180])
            o+=[f'<!-- servo {sid} {J[l][5]}; FBX node "{J[l][0]}"; q_deg = servo_deg + ({off}) -->',
              f'<joint name="{J[l][1]}_joint" type="revolute">',f'  <parent link="{LINK[p]}"/><child link="{ln}"/>',
              f'  <origin xyz="{fmt(P[l]-P[p])}" rpy="0 0 0"/>',f'  <axis xyz="{fmt(ax[l])}"/>',
              f'  <limit lower="{lo:.5f}" upper="{hi:.5f}" effort="{EFF}" velocity="{VEL}"/>','  <dynamics damping="0.05" friction="0.01"/>','</joint>']
        m,c,I=inert[l]
        o+=[f'<link name="{ln}">',f'  <inertial><origin xyz="{fmt(c)}" rpy="0 0 0"/><mass value="{m:.5f}"/>',
            f'    <inertia ixx="{I[0,0]:.4e}" ixy="{I[0,1]:.4e}" ixz="{I[0,2]:.4e}" iyy="{I[1,1]:.4e}" iyz="{I[1,2]:.4e}" izz="{I[2,2]:.4e}"/></inertial>']
        rel={'ros':'package://alpha1s_description/meshes/','isaac':'../meshes/','mujoco':''}[kind]
        if kind!='mujoco': o.append(f'  <visual><geometry><mesh filename="{rel}visual/{ln}.obj"/></geometry></visual>')
        for k in range(len(col[l])): o.append(f'  <collision><geometry><mesh filename="{rel}{"collision/" if rel else ""}{ln}_{k:02d}.stl"/></geometry></collision>')
        o.append('</link>')
    if kind!='mujoco':
        for l,(s,xyz) in soles.items():
            o+=[f'<link name="{s}_sole_frame"/>',f'<joint name="{s}_sole_joint" type="fixed"><parent link="{LINK[l]}"/><child link="{s}_sole_frame"/><origin xyz="{fmt(xyz)}"/></joint>']
    return '\n'.join(o+['</robot>'])+'\n'
for k,f in (('ros','alpha1s'),('isaac','alpha1s_relative'),('mujoco','alpha1s_mujoco')): open(f'{OUT}/urdf/{f}.urdf','w').write(urdf(k))
with open(f'{OUT}/config/servo_map.yaml','w') as f:
    f.write('# q_rad = radians(servo_deg + offset_deg); servo range 0..180. l_ankle_pitch: xml says 95, corrected to -85 (see README).\njoints:\n')
    for i,j in J.items(): f.write(f'  - {{servo_id: {i}, joint: {j[1]}_joint, pc_node: "{j[0]}", urdf_axis: {list(ax[i])}, offset_deg: {j[3]}, servo_init: {j[4]}, q_init_deg: {j[4]+j[3]}, servo_min: 0, servo_max: 180}}\n')
grp={'right_arm':[1,2,3],'left_arm':[4,5,6],'right_leg':[7,8,9,10,11],'left_leg':[12,13,14,15,16]}
s=['<?xml version="1.0"?>','<robot name="alpha1s">']
for g,ids in grp.items(): s.append(f' <group name="{g}">'+''.join(f'<joint name="{J[i][1]}_joint"/>' for i in ids)+'</group>')
s.append(' <group name="whole_body">'+''.join(f'<group name="{g}"/>' for g in grp)+'</group>')
for st,q in (('zero',{i:0 for i in J}),('default_stance',qinit)):
    s.append(f' <group_state name="{st}" group="whole_body">'+''.join(f'<joint name="{J[i][1]}_joint" value="{q[i]:.5f}"/>' for i in J)+'</group_state>')
s+=[f' <disable_collisions link1="{LINK[PARENT[i]]}" link2="{LINK[i]}" reason="Adjacent"/>' for i in J]
open(f'{OUT}/config/alpha1s.srdf','w').write('\n'.join(s+['</robot>'])+'\n')
print('low',low,'height zero pose',max((full[l].vertices+P[l])[:,2].max() for l in full)-min((full[l].vertices+P[l])[:,2].min() for l in full))
np.save('state.npy',dict(P=P,qinit=qinit,low=low,PARENT=PARENT,ax=ax,J=J,LINK=LINK),allow_pickle=True)
