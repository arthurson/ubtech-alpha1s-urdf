#!/usr/bin/env python3
"""Free base + floor + position servos; holds the default stance for 5 s. pip install mujoco numpy"""
import os,numpy as np,mujoco,yaml
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
spec=mujoco.MjSpec.from_file(os.path.join(root,'urdf','alpha1s_mujoco.urdf'))
spec.option.timestep=0.002
spec.option.integrator=mujoco.mjtIntegrator.mjINT_IMPLICITFAST
spec.worldbody.add_geom(type=mujoco.mjtGeom.mjGEOM_PLANE,size=[2,2,.1],friction=[0.5,0.005,0.0001])
spec.body('base_link').add_freejoint()
cfg=yaml.safe_load(open(os.path.join(root,'config','servo_map.yaml'),encoding='utf-8'))['joints']
for j in cfg:
    jt=spec.joint(j['joint']);jt.armature=0.005
    a=spec.add_actuator(name=j['joint'],target=j['joint'],trntype=mujoco.mjtTrn.mjTRN_JOINT)
    a.set_to_position(kp=20,kv=0.5);a.forcerange=[-0.98,0.98];a.forcelimited=True
m=spec.compile();d=mujoco.MjData(m)
q=np.radians([j['q_init_deg'] for j in cfg])
adr=[m.joint(j['joint']).qposadr[0] for j in cfg]
# base_link height in the default stance, taken from base_footprint in the main URDF
import re
h=float(re.search(r'<origin xyz="0 0 ([\d.]+)"',open(os.path.join(root,'urdf','alpha1s.urdf')).read()).group(1))
d.qpos[:7]=[0,0,h+0.001,1,0,0,0];d.qpos[adr]=q;d.ctrl[:]=q
for _ in range(2500): mujoco.mj_step(m,d)
up=d.body('base_link').xmat.reshape(3,3)[2,2]
print(f'mass {m.body_mass.sum():.3f} kg, base z {d.qpos[2]:.3f} m (start {h:.3f}), tilt {np.degrees(np.arccos(min(1,up))):.2f} deg, max torque {np.abs(d.actuator_force).max():.2f} N*m')
