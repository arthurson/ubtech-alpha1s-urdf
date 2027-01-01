# alpha1s_description

> Language: English (this file) | [繁體中文](README_zh-Hant.md)

Open description package for the UBTech Alpha 1S humanoid: URDF, MuJoCo model, offline web player, and Bluetooth SPP control tools.

## Quick start

### Web player

From the repository root:

```bash
python -m http.server 8000
```

Open <http://localhost:8000/web/> (the root `index.html` redirects to `web/`). The server must run from the repository root because the player loads `../urdf/` and `../mujoco/`.

You can also open `web/index.html` directly: the page asks you to pick the whole `alpha1s_description` folder once, then reads everything locally.

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Web player features

- **253 actions** (251 `.hts` + 2 `.tpl`), **128 with music**.
- **10 categories**: Dance 49, Kids songs 10, Festivals 25, Stories 16, Learning 25, Poems 8, Yoga & fitness 22, Sports 53, Basics 38, Other 7.
- 16 servo sliders with ranges from `web/servo.json`; manual control with live angle readout.
- Playback: play/stop, timeline seek, 0.5x / 1x / 2x speed, loop. Frames interpolate and hold according to the `.hts` timing.
- MuJoCo WASM physics (on by default): push, reset and friction controls. With physics enabled, starting a new action resets the robot to the standing pose, except for the six movement actions.
- On-stage direction pad and keyboard control for the six movement actions: `W/A/S/D` and arrow keys move, `Q/E` turn left/right; holding loops the movement, releasing stops it; `Space` resets the simulation.
- Chinese / English UI, light / dark theme and full screen. Chinese names, tooltips and search work with both Traditional and Simplified Chinese input.
- **Sounds** box below the servo sliders: 10 music tracks and 40 sound effects, click to play.
- Actions have no root motion and play in place.

## Layout

| Path | Contents |
|---|---|
| `urdf/` | `alpha1s.urdf` (ROS, `package://`), `alpha1s_relative.urdf` (relative paths), `alpha1s_mujoco.urdf` (collision only) |
| `meshes/` | `visual/` original-density meshes with FBX material colours; `collision/` CoACD convex decomposition (up to 8 pieces per link) |
| `mujoco/alpha1s.xml` | MuJoCo model used by the web player |
| `config/` | `servo_map.yaml` (servo/joint mapping), `alpha1s.srdf` (planning groups, `zero`, `default_stance`) |
| `launch/`, `rviz/` | ROS 2 display launch file and RViz config |
| `web/` | Web player, actions, music, sound effects and JSON metadata |
| `scripts/` | Build, import and control tools |
| `PROTOCOL.md` | Alpha 1S / 1P / 1E Bluetooth SPP protocol and `.hts` format |
| `poses.png` | Rendered model pose check |

`web/vendor/` contains three.js, OrbitControls (MIT) and MuJoCo WASM (Apache-2.0).

## Model and servo mapping

- REP-103 frame: x forward, y left, z up, metres. All link frames are aligned with `base_link` at q=0.
- q=0 is the FBX model pose (arms down, legs straight).
- Mapping: `q_rad = radians(servo_deg + offset_deg)`, defined in `config/servo_map.yaml`.
- `default_stance` is the XML InitAngle (arms out, slight crouch).
- Joint limits are the min/max values actually used by the loaded actions and initial pose (clamped to 0–180°); they are **not** mechanical limits.
- Estimates: total mass 1.63 kg (mass distribution estimated); effort 0.98 N·m and velocity 5.25 rad/s estimated from published servo specifications.
- Servo directions and zero positions still need verification on a real robot.

### Checks

- Zero-pose height: 416 mm.
- MuJoCo: `default_stance` stands for 5 s with about 0.7° tilt.
- Not run in ROS, RViz, Gazebo or Isaac.

## Actions and data

- Actions and music come from UBTech official/built-in material. `web/official_actions.json` records action IDs, descriptions, source URLs, content aliases and recommendation IDs.
- Category mapping is in `web/action_categories.json` (all 253 actions); actions without a mapping fall under Other.
- `.hts` format: 33-byte zero header + N × 33-byte frames + 33-byte trailer. Each frame carries frame type, count/index (uint16 little-endian), 16 servo angles, `eng_time`/`totle_time` (20 ms units) and a checksum; see `PROTOCOL.md` for the full layout.
- The player reads `.hts` and `.tpl` directly, one action per name (`.hts` preferred), deduplicating content by MD5.

### Re-importing actions

```bash
python scripts/import_actions.py ["folder with downloaded actions" ...]
```

Python standard library only. The script:

- unpacks ZIPs and reads `.hts` / `.tpl` / `.mp3`;
- keeps one action per name (priority: 1S `.hts` → 1P `.hts` → `.tpl`) and deduplicates identical content by MD5;
- rebuilds `web/actions/`, `web/music/` and `web/actions.json`;
- applies categories from `web/action_categories.json`;
- recomputes servo ranges and updates `config/servo_map.yaml`, `web/servo.json` and the URDF joint limits.

## Bluetooth control (real robot)

`scripts/alpha1s_bridge.py` is a Bluetooth SPP CLI for Alpha 1S / 1P / 1E. It uses only the Python standard library; Windows COM-port mode additionally needs `pyserial`. Protocol details are in `PROTOCOL.md`. **Not tested on real hardware** — start with `--self-test`, `info` and read-only commands.

The Blockly page (`web/blockly.html`) also has an in-browser **藍牙 / Bluetooth** button (`web/blockly/bt.js`) implementing the same SPP protocol over the Web Serial API. Pair the robot in the OS first (Windows exposes an outgoing COM port), then connect with Chrome / Edge and select that port. Web Bluetooth itself cannot open Bluetooth Classic SPP. When connected, programs, servo sliders, eye light and stop commands are sent to the robot; battery is read back.

```bash
python scripts/alpha1s_bridge.py --self-test

# Windows (pair in the OS first, find the outgoing COM port)
python scripts/alpha1s_bridge.py --port COM5 info
python scripts/alpha1s_bridge.py --port COM5 list action
python scripts/alpha1s_bridge.py --port COM5 play Celebrate
python scripts/alpha1s_bridge.py --port COM5 upload web/actions/Celebrate.hts
python scripts/alpha1s_bridge.py --port COM5 stream web/actions/Celebrate.hts --loop

# Linux (BlueZ RFCOMM socket)
python scripts/alpha1s_bridge.py --mac AA:BB:CC:DD:EE:FF info
```

- `--encoding utf-8` for Alpha 1E paths and names; default `gbk` for 1S / 1P.
- `upload` does not overwrite an existing file by default (robot replies status 8); pass `--delete-first` when needed.
- Keep-alive is on by default (`0x08` every 2 s); disable with `--no-keepalive`.
- Other commands (`stop`, `pause`, `resume`, `delete`, `battery`, `status`, `volume`, `voice`, `light`, `led`, `servo`, `raw`) are listed in `--help`.

## Generator scripts

| Script | Purpose |
|---|---|
| `scripts/build.py` | Build URDF, meshes, config, launch and rviz from PC software 2.3.1 `Alpha1s.FBX` / `Alpha1s.xml`. Extract the installer with `innoextract` into `./ex/` first; needs `numpy`, `trimesh`, `coacd`, `scipy`, `pyyaml` |
| `scripts/import_actions.py` | Rebuild web actions, music and servo ranges (standard library only) |
| `scripts/make_web_data.py` | Generate web data from the `./ex/` PC software assets (needs `trimesh`, `pyyaml`, `mujoco`) |
| `scripts/make_mjcf.py` | Generate `mujoco/alpha1s.xml` from `urdf/alpha1s.urdf` (needs `trimesh`, `mujoco`) |
| `scripts/stand_test.py` | MuJoCo standing test (needs `mujoco`, `numpy`, `pyyaml`) |
| `scripts/fbx.py` | FBX reader helper (`numpy`) |
| `scripts/alpha1s_bridge.py` | Bluetooth SPP control CLI |

## License

Code and generated description files are GPL-3.0 (see `LICENSE`). Meshes, actions and music come from UBTech software; GPL-3.0 grants no rights to that material.
