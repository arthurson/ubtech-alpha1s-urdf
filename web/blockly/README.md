# Alpha 1 Blockly (web)

A self-contained browser port of the Blockly programming page bundled with the
official **Alpha 1S / 1P / 1E** apps. Open `web/blockly.html` (through HTTP or
directly from disk) — it shares the existing 3D player assets in `web/` and the
URDF/meshes in the repository root.

## Running

* **HTTP:** serve the repository root (for example `python -m http.server`) and
  open `/web/blockly.html`.
* **Offline `file://`:** open `web/blockly.html` directly. Pick the whole
  `alpha1s_description` folder when asked; all data, actions, models and sounds
  are then read locally and nothing is uploaded.
* This page and the existing 3D player (`web/index.html`) are independent:
  neither page links to the other.

## What is included

* All official Alpha 1 block definitions, toolbox layout, block icons and
  sound-effect files ported from UBT's Alpha 1 Blockly package (`Blockly9.zip`,
  version 1.0.9, downloaded by the app from
  `upgrade.storage.ubtrobot.com/alpha1/Blockly9.zip`), running on the latest
  upstream **Blockly 13.5.1** core (`lib/blockly_compressed.js`), media and
  message catalogues from the official `blockly@13.5.1` npm package.
* All official block categories and blocks:
  * **Start / 開始** – run handler, restart, event handlers (phone tilt, touch,
    infrared, robot state, acceleration, voice command, generic sensor).
  * **Motion / 運動** – built-in actions, walk, stop, turn left/right, servo
    angle (single / multi, modal editor), continuous rotation, servo power,
    servo posture playback/recording.
  * **Control / 控制** – if / if-else, while, do-while, while/until, wait for,
    repeat N, repeat forever, wait ms, break, restart.
  * **Event / 事件** – boolean sensor/event expressions (battery, infrared,
    touch, gyroscope, phone tilt, fall down, robot state, acceleration,
    G-sensor, offline voice commands).
  * **Show / 展示** – emoji & sound effects, tune notes, scene light (modal
    editor), LED strips (4 × 8 colour modal editor), eye light, TTS, stop
    voice, play audio.
  * **Sensors / 感知** – infrared distance, gyroscope angles, acceleration,
    touch status, gyro axes, servo angle, zero gyroscope.
  * **Math / 數學** – numbers, variables (get/set/change), arithmetic, random,
    constrain, comparisons, and/or/not.
* Two toolboxes: **All blocks / 完整積木** and the slimmer **1S standard /
  1S 官方標準** layout.
* Languages: Traditional Chinese and English only (official Blockly 13.5.1
  messages plus the official Alpha 1 translations). Switching language updates
  the interface, toolbox and existing blocks live without reloading the page
  and keeps the current program.
* **Promise-based interpreter** that walks the Blockly workspace directly (no
  code generation), highlights the active block, supports break / restart /
  stop and runs every action asynchronously so the UI and 3D stage stay live.
* **3D stage** rebuilt from the existing player: URDF kinematics, `.hts` action
  and walk playback, yaw turning, servo pose interpolation, eye light, LED
  strips, scene light, emoji/speech bubbles, built-in action sounds and music.
  Sound effects reuse `web/sounds/sfx`, plus the official machine/tune clips.
* **Sensor simulator** (Sensors tab): infrared distance, battery, touch, phone
  tilt buttons, gyroscope angles/axes, acceleration, G sensor, robot state,
  fall-down, voice command and automatic event-branch triggering.
* **Servo panel** showing all 16 servo values (sliders work while idle; locked
  servos are marked).
* **Bluetooth robot connection** (`bt.js`, **藍牙 / Bluetooth** button in the
  header): speaks the official Alpha 1 SPP protocol from `PROTOCOL.md` —
  handshake `0x01` (handles `0xB7` retry), time sync `0x0E`, keep-alive `0x08`
  and battery poll `0x18 {04}` every 2 s, status `0x0A`, live motion/servo
  streaming `0x23`, stop `0x05`, eye LED `0x61` and servo-off `0x24`.
  Bluetooth Classic SPP cannot be opened by Web Bluetooth, so the page uses
  the Web Serial API (**Chrome / Edge**): pair the robot in the OS Bluetooth
  settings first (Windows creates an outgoing COM port), then press
  **Connect robot** and choose that serial port. When connected, running
  programs, the servo sliders, Reset pose and the eye-light block are mirrored
  to the real robot; battery percentage is read back. Real infrared/touch/gyro/
  voice sensors and body LED strips are still simulated.
* **Projects**: save/open/delete in `localStorage`, automatic scratch
  autosave, Blockly XML import/export, and four built-in demos in the Help tab
  on the left.
* **XML compatibility**: official-style XML using translated label values is
  normalised back to canonical option keys on import (`A1BL.preprocessXml`),
  and exported XML keeps the official block types and field names.

## Known differences / notes

* The Alpha 1E APK (`com.ubt.en.alpha1e`) is obfuscated/packed and did not
  expose a separate Blockly web bundle, so the port follows the Alpha 1
  package. Alpha 1E, 1S and 1P share the same block language and `.hts` action
  format, so programs exchange cleanly; sensors, robot-side TTS voices and
  body LED strips are still simulated.
* The Bluetooth link follows the protocol extracted in `PROTOCOL.md` (and the
  companion `scripts/alpha1s_bridge.py`) but, like the CLI, has **not been
  verified on a physical robot**. Start with the robot held safely / off the
  ground. Web Bluetooth cannot access Bluetooth Classic SPP, so Chrome / Edge
  with Web Serial and an OS-paired COM port is required; Firefox and Safari
  cannot connect.
* TTS uses the browser's `speechSynthesis`; available voices depend on the OS.
* The official app's interactive lesson/course player is not reproduced as a
  lesson engine; the Help tab on the left provides guidance and runnable demo
  programs instead.
* `lib/blockly_compressed.js` and `media/` are from the Apache-2.0 licensed
  upstream Blockly 13.5.1 release (`lib/LICENSE-blockly.txt`); block icons and
  sound clips originate from UBT's Alpha 1 Blockly distribution. `sounds/sfx`
  and the 3D model reuse the files already present in this repository.
