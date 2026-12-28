# alpha1s_description

> Language: English (this file) | [繁體中文](README_zh-Hant.md)

URDF of the UBTech Alpha 1S (16 revolute joints), generated from `Alpha1s.FBX` + `Alpha1s.xml` in the PC software 2.3.1.

## Frames and servo mapping
- REP-103 (x forward, y left, z up), metres. All link frames are aligned with `base_link` at q=0.
- q=0 is the FBX model pose (arms down, legs straight).
- `q_rad = radians(servo_deg + offset_deg)`, see `config/servo_map.yaml`.
- `default_stance` = XML InitAngle (arms out, slight crouch).
- The XML `<Axis>` is expressed in the FBX parent node frame, not the world frame.
- **XML correction:** ID15 (left ankle pitch) says `Offset` 95, which would be 180° off from the right side. The FBX node has a 180° X rotation which the PC software appears to overwrite, so the effective offset is -85. The official `.hts` value ranges agree; the DLL was not disassembled to confirm.

## Contents
- `urdf/`: `alpha1s.urdf` (ROS), `alpha1s_relative.urdf` (relative paths), `alpha1s_mujoco.urdf` (collision only)
- `meshes/`: full-resolution visual meshes with FBX material colours; CoACD convex collision pieces
- `config/`: servo map and SRDF; `launch/`, `rviz/`
- `mujoco/alpha1s.xml`: model used by the web player
- `scripts/`: build, web data and MuJoCo stand test (installer extracted to `./ex/` with `innoextract`)

## Web player
- 16 servo sliders, official actions with music, MuJoCo WASM physics (push, reset, friction).
- Chinese / English, light / dark and full screen buttons.
- Online: GitHub Pages (Settings → Pages → Deploy from a branch → `main` / `(root)`), or `python3 -m http.server` and open `/web/`.
- Offline: open `web/index.html` and pick the whole `alpha1s_description` folder.
- `.hts` timing is inferred: byte 28 = move time, bytes 29-30 = frame length, in units of 20 ms.
- No root motion: without physics the lowest foot is only kept on the floor.
- `web/vendor/`: three.js and OrbitControls (MIT), MuJoCo WASM (Apache-2.0).

## Estimates, not measured on hardware
- Total mass 1.63 kg (published figure); its distribution is estimated.
- Effort 0.98 N·m and velocity 5.25 rad/s are estimated from published servo specs.
- Joint limits are the full 0-180° servo range, so some poses self-collide.
- Servo directions and zeros still need checking on the real robot.

## Checks
- Zero-pose height 416 mm (published 398-418 mm); assembly checked by rendering (`poses.png`).
- MuJoCo: holds the default stance for 5 s with about 0.7° tilt.
- Not run in ROS, RViz, Gazebo or Isaac.

Meshes and actions come from UBTech software; GPL-3.0 covers only the generated description files and grants no rights to that material.

## Actions and servo ranges
The player reads the official `.hts` / `.tpl` files directly, one per name (`.hts` preferred). The online Action Library is not included: batch-download it in the PC software, then either press "Import action folder" in the player, or bake it in with `python scripts/import_actions.py "<download folder>"`, which also recomputes the servo ranges. Ranges are what the loaded actions use, not mechanical limits.
