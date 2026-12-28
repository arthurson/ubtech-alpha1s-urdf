# run from the folder holding ./alpha1s_description
import os,trimesh,xml.etree.ElementTree as E
D='alpha1s_description'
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
