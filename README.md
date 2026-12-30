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
- `scripts/`: build, web data and MuJoCo stand test (installer extracted to `./ex/` with `innoextract`), plus `alpha1s_bridge.py` for controlling a real robot over Bluetooth SPP
- `PROTOCOL.md`: Bluetooth SPP protocol notes reverse-engineered from the Alpha+1 app (framing, handshake, actions, file upload, HTS layout)

## Web player
- 16 servo sliders, official actions with music, MuJoCo WASM physics (push, reset, friction).
- The Sounds button opens the Alpha+1 app sound bank (`web/sounds.json`): 10 editor music tracks and 40 Blockly sound effects.
- MuJoCo physics is enabled by default and loads automatically; if loading fails the checkbox is cleared.
- Chinese / English, light / dark and full screen buttons.
- Online: GitHub Pages (Settings → Pages → Deploy from a branch → `main` / `(root)`), or `python3 -m http.server` and open `/web/`.
- Offline: open `web/index.html` and pick the whole `alpha1s_description` folder.
- `.hts` timing verified against `FrameActionInfo` and `libHtsHelper.so`: byte 28 = `eng_time`, bytes 29–30 big-endian = `totle_time`, in 20 ms units (the writer subtracts 40 ms from `totle_time` ≥ 60 ms); bytes 4–5 = frame count and 6–7 = frame index, both uint16 LE; bytes 24–27 are default 90° slots; angle bytes >180 are preserved by the APK/lib and clamped to 180 only for web display. See `PROTOCOL.md`.
- Actions have no root motion, so playback does not walk forward. The direction buttons at the bottom-right of the stage play the built-in official movement actions (forward, back, left, right, turn left, turn right — `Move forward`, `Move back`, `Move Leftward`, `Move Rightward`, `Turn Left`, `Turn Right`); keyboard shortcuts are W/A/S/D, arrow keys and Q/E (turn left/right); Space resets the MuJoCo simulation. Holding a movement key or direction button loops that movement action, and releasing stops it. These six movement actions do not reset and blend from the current pose, so they can be chained continuously.
- Chinese text in the action list is converted to Traditional Chinese by `web/zh_hant.js` (names, description tooltips and search; both Simplified and Traditional queries work); the English UI is unaffected.
- With MuJoCo physics on, selecting a new action first resets the simulation to the standing pose, except for the six movement actions.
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
The player reads the official `.hts` / `.tpl` files directly, one per name (`.hts` preferred), deduplicating content by MD5. It includes the 30 actions bundled with PC software 2.3.1 and all 36 actions from the online Action Library's Official Actions set (API `actionResource=0`, author `UBT`) — 62 actions after removing 4 identical duplicates, 41 of them with MP3 music. In addition, 199 playable ZIPs from the Action Library's official recommendation playlists (`/ubx/recommend/find`, CN/EN `recommendType` 0–9) gave 174 unique action contents; 38 were already among those 62, so 136 official actions were added (including the yoga series, classical poems, children's English lessons, Olympic events and more). The player now has 253 official/built-in actions, 128 with MP3 music. The extra 55 actions and 2 MP3s come from the Alpha+1 3.2.1.0 APK assets: its 58 `.hts` files include 3 identical copies of existing actions (`Move back`, `Move forward`, `Turn Right`, skipped by MD5) and 3 same-name different-content actions (`Move Leftward`, `Move Rightward`, `Turn Left`) imported as ` (Alpha 1 app)` variants; the rest are the walk/course and football/battle motions. The APK's 10 editor music tracks and 40 Blockly sound effects are in `web/sounds/` and playable from the Sounds button. Two recommended entries only provide `.ubx` files (stretch forward, left side bow with right leg kick), which the player does not support, so they are excluded. `web/official_actions.json` records IDs, descriptions, source URLs, content aliases and recommendation IDs for both the API set and the recommended additions. Categories are a custom content-based reclassification (All, Dance, Kids songs, Festivals, Stories, Learning, Poems, Yoga & fitness, Sports, Basics, Other; Chinese and English UI) instead of the official library tabs; `web/action_categories.json` maps all 253 actions, and imported actions without a mapping appear under Other. New actions whose names collide with an existing action get a suffix such as ` (Action Library)`, `新年快乐 (2017)` or `葫芦娃（儿歌）`. Only official/built-in actions and music are included; user-uploaded and third-party Action Library entries (`actionResource=1`) have been removed. `python scripts/import_actions.py` rebuilds `web/actions/`, `web/music/`, `web/actions.json` and recomputes the servo ranges from the official/built-in files. Ranges are what the loaded actions use, not mechanical limits.
