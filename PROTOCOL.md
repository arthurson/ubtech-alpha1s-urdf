# Alpha 1 Bluetooth SPP protocol

Reverse-engineered from the official **Alpha+1** Android app (`com.ubt.alpha1s`,
version 3.2.1.0 / 3210) by reading its decompiled classes
(`com.ubtechinc.base.*`, `com.ubt.alpha1s.business.*`, `com.ubt.alpha1s.blockly.*`,
`com.ubt.alpha1s.ui.helper.*`). It covers Alpha 1S / 1P / 1E; a few commands
(Blockly, LED eyes, Wi-Fi/OTA, custom instructions) are used only on Alpha 1E.

> **Status:** extracted from app code, **not tested on a real robot**. Packet
> framing and `.hts` parsing were checked offline against all 253 actions in
> `web/actions` (see `python scripts/alpha1s_bridge.py --self-test`). Treat
> motion / servo / firmware commands with care.

The companion CLI implementation is [`scripts/alpha1s_bridge.py`](scripts/alpha1s_bridge.py).

## Transport

- Bluetooth Classic **RFCOMM / SPP**, UUID `00001101-0000-1000-8000-00805F9B34FB`.
- The app accepts device names containing `alpha` (case-insensitive) or `Dual-SPP`.
- Devices named `Alpha1P+` / `Alpha1S_*` also connect **A2DP** for audio playback
  (the robot acts as a speaker; the app plays action MP3s locally).
- On Windows, pair the robot and use the outgoing COM port with `--port COMx`
  (`pyserial`). Linux can connect directly with `--mac` (AF_BLUETOOTH RFCOMM).

## Packet format

```
FB BF  LEN  CMD  PARAM...  CHK  ED
```

| Field | Meaning |
|---|---|
| `FB BF` | sync header |
| `LEN` | total packet bytes minus 1: `LEN = 5 + len(PARAM)`, range 6..255 |
| `CMD` | command byte (see tables below) |
| `PARAM` | payload; if there is no payload the app sends one `00` byte so `PARAM` is never empty |
| `CHK` | `(LEN + CMD + sum(PARAM)) & 0xFF` |
| `ED` | end marker |

The receiver state machine on the app side derives `PARAM` length as `LEN - 5`.
The robot parser is assumed to do the same (normal packets round-trip).

Examples (hex):

| Command | Packet |
|---|---|
| handshake `01` | `FB BF 06 01 00 07 ED` |
| time sync `0E` 2026-12-30 01:23:45 | `FB BF 0B 0E 1A 0C 1E 01 17 2D A2 ED` |
| play `action/default.hts` (GBK) | `FB BF 17 03 61 63 74 69 6F 6E 2F 64 65 66 61 75 6C 74 2E 68 74 73 29 ED` |
| stop `05` | `FB BF 06 05 00 0B ED` |
| pause `07 {00}` / resume `07 {01}` | `FB BF 06 07 00 0D ED` / `FB BF 06 07 01 0E ED` |
| battery `18 {04}` | `FB BF 06 18 04 22 ED` |
| read status `0A {00}` | `FB BF 06 0A 00 10 ED` |
| list `02` path `action` | `FB BF 0C 02 06 61 63 74 69 6F 6E 92 ED` |
| stream frame `23` (default stance, 1 s) | `FB BF 18 23 5A 5A 5A 5A 5A 5A 5A 3C 4C 6E 5A 5A 78 68 46 5A 32 00 32 3F ED` |
| LED `61` normal red, time 10 | `FB BF 0A 61 01 FF 00 00 0A 75 ED` |

### Encoder quirks (match `ProtocolPacket.packetData`)

- **`CMD 0x02` (list files):** a one-byte parameter length is inserted between
  `CMD` and `PARAM`; `LEN` is increased by 1. For path `action` (6 bytes):
  `FB BF 0C 02 06 "action" 92 ED`. With **no** parameter the app allocates one
  extra byte and emits `FB BF 07 02 00 09 ED 00` (a bug); always pass a directory
  path such as `action` instead of an empty parameter.
- **`CMD 0x14` (upload start):** one `01` byte is appended after `PARAM` and
  included in `LEN` and checksum. Example for `action/default.hts`, 462 bytes:
  `FB BF 1B 14 12 "action/default.hts" 02 00 01 53 ED`.
- Maximum single packet in the app is 253 bytes (245-byte upload chunk + 8).

## Connection handshake

1. Open RFCOMM SPP, send `01` with no parameter: `FB BF 06 01 00 07 ED`.
2. If the robot answers `B7` (no parameter), send `01` again (newer models do this).
3. The robot answers `01` with its name string (`GBK` on 1S/1P, `UTF-8` on 1E).
4. Send time sync `0E` with 6 bytes:
   `[year % 100, month, day, hour, minute, second]` (plain decimal values, not BCD),
   e.g. `1A 0C 1E 01 17 2D` for 2026-12-30 01:23:45. The robot echoes `0E`.
5. The app then sends read-status `0A {00}` and polls battery `18 {04}` every 2 s,
   and sends keep-alive `08` (no parameter) every 2 s.
6. The app retries unacknowledged commands (same CMD not echoed by robot) after
   1.5 s, up to 2 times. Our bridge does not auto-retry commands.

## Commands

`D` = app -> robot, `R` = robot -> app, `DR` = both/either.

### Connection, status and versions

| CMD | Name | Dir | Param / reply |
|---|---|---|---|
| `01` | `DV_HANDSHAKE` | DR | D: none. R: robot name string |
| `B7` | `DV_HANDSHAKE_B_SEVEN` | R | R: none; app replies with `01` |
| `0E` | `DV_ADJUST_TIME` | DR | D: 6 time bytes; R: echo |
| `08` | `DV_XT` | DR | keep-alive, no parameter, every ~2 s |
| `0A` | `DV_READSTATUS` | DR | D: `{00}`. R: several packets `[index, value]` (table below) |
| `18` | `DV_READ_BATTERY` | DR | D: `{04}`. R: `[?, ?, charging, percent, ...]`; `param[2]==1` charging, `param[3]` 0..100 (%) |
| `11` | `DV_READ_SOFTWARE_VERSION` | DR | D: `{00}`. R: ASCII string (e.g. `2016082214`) |
| `20` | `DV_READ_HARDWARE_VERSION` | DR | D: `{00}`. R: ASCII string; contains e.g. `Alpha1S`, `Alpha1e`, `Alpha1p` |
| `9A` | `DV_READ_BLUETOOTH_VERSION` | DR | D: none. R: version string (GB2312) |
| `33` | `READ_SN_CODE` | DR | D: `{00}`. R: serial number string |
| `34` | `READ_UID_CODE` | DR | D/R: UID string |
| `32` | `SET_PALYING_CHARGING` | DR | D: `{00|01}` allow playing while charging; R echo/status (app shows charging warning if `param[0]==0` during play) |
| `09` | `DV_MODIFYNAME` | D | rename robot: name string (GBK) |
| `31` | `DV_ACTION_FINISH` | R | finished action path/name string |
| `66` | `DV_CURRENT_PLAY_NAME` | R | current playing action name string |
| `41` | `DV_READ_AUTO_UPGRADE_STATE` | DR | R: `{state}` |
| `42` | `DV_SET_AUTO_UPGRADE` | D | `{00|01}` |
| `40` | `DV_READ_NETWORK_STATUS` | DR | JSON string, e.g. `{"status":true,...}` (1E) |
| `39` | `DV_DO_NETWORK_CONNECT` | D | JSON `{"ESSID":"...","PassKey":"..."}` |
| `36` | `DV_FIND_WIFI_LIST` | DR | Wi-Fi scan (1E) |
| `6A` | `REQUEST_WIFI_PORT` | DR | TCP port request/response for Wi-Fi file transfer (1E) |
| `43` | `DV_DO_UPGRADE_SOFT` | D | start software upgrade (1E) |
| `44` | `DV_DO_UPGRADE_PROGRESS` | R | JSON progress |
| `45` | `DV_DO_UPGRADE_STATUS` | R | upgrade status |
| `1A` | `DV_BLUETOOTH_UPGRADE` | DR | Bluetooth module firmware upgrade (1E/1P+); `2A` reports progress raw bytes |

`0A` (READSTATUS) sub-packets, each `[index, value]`:

| index | Meaning |
|---|---|
| `0` | voice: value `1` -> app state "muted/off", `0` -> "on" |
| `1` | unknown / unused |
| `2` | volume `0..255` |
| `3` | light `0` = off, `1` = on |
| `4` | SD card `0` = absent, `1` = present |

### Actions and servos

| CMD | Name | Dir | Param / reply |
|---|---|---|---|
| `03` | `DV_PLAYACTION` | DR | D: action path string (GBK on 1S/1P, UTF-8 on 1E), e.g. `action/Foo.hts`, `action/walk/forward_mid.hts`, `action/gamepad/Foo.hts`, `action/my creation/Foo.hts`. R: `03 {02}` during cycle stop / playback notice (app-specific) |
| `05` | `DV_STOPPLAY` | DR | D: none. R: `05` acknowledge |
| `07` | `DV_PAUSE` | DR | D: `{00}` pause, `{01}` resume |
| `23` | `CTRL_ALL_ENGINE` | D | 19-byte real-time frame, see below. Sleep move time between frames |
| `25` | `READ_ALL_ENGINE` | DR | D: none. R: 16 raw servo angles (inferred: one byte per servo 1..16; editor expects 16 values) |
| `24` | `CTRL_ONE_ENGINE` | DR | D: `{servo_id 1..16}` (powers that servo off for hand-posing). R: `[servo_id, angle]` |
| `0C` | `DV_DIAODIAN` | D | power off all servos (robot goes limp; hold it) |
| `21` | `DV_SET_ACTION_DEFAULT` | D | `{00}` reset to default action |
| `12` | `DV_DELETE_FILE` | DR | D: path string (encoding as above). R: `{status}` 0 ok, 1 not found, 2 unknown, 3 busy |
| `13` | `DV_MODIFY_FILENAME` | DR | D: `[oldLen][oldName][newLen][newName]` (GBK). R status: 0 ok, 1 not found, 2 unknown, 3 busy, 7 bad name, 8 name exists |
| `47` | `DV_DO_CHECK_ACTION_FILE_EXIST` | DR | D: action file name (GBK) |
| `46` | `DV_DO_DOWNLOAD_ACTION` | D | JSON `{"actionId","actionName","actionPath"}` (1E online download) |
| `35` | `DV_SET_AUDIO_SOURCE` | D | `{source}` audio source (1E). `B5` reads source state |
| `B5` | `DV_READ_AUDIO_SOURCE_STATE` | DR | D: none. R: `{source 0|1}` |

#### Real-time frame streaming (`CTRL_ALL_ENGINE`, 0x23)

`PARAM` = 19 bytes (same as `FrameActionInfo.getData()`):

| Offset | Bytes | Meaning |
|---|---|---|
| 0–15 | 16 | servo angles 1..16 (0..180) |
| 16 | 1 | interpolate/move time / 20 ms (the app sleeps this many x 20 ms after sending) |
| 17–18 | 2 | total frame time / 20 ms, **big-endian** |

Example, default stance `90*7,60,76,110,90,90,120,104,70,90`, 1000 ms / 1000 ms
(`50 = 0x32`): packet `FB BF 18 23 5A 5A 5A 5A 5A 5A 5A 3C 4C 6E 5A 5A 78 68 46 5A 32 00 32 3F ED`.

The app plays streaming frames by sending one `23` packet, sleeping
`byte16 * 20 ms`, then sending the next. It does not send `05` after the last
frame (use `stop` if needed).

### File listing / upload

| CMD | Name | Dir | Param / reply |
|---|---|---|---|
| `02` | `DV_GETACTIONFILE` | DR | D: directory path (GBK/UTF-8, e.g. `action`, `action/walk`, `action/gamepad`); special length byte, see quirks |
| `80` | `UV_GETACTIONFILE` | R | R: file name string (repeated per file) |
| `81` | `UV_STOPACTIONFILE` | R | R: end of directory listing |
| `14` | `DV_FILE_UPLOAD_START` | DR | see below |
| `15` | `DV_FILE_UPLOADING` | DR | chunk packet; see below |
| `16` | `DV_FILE_UPLOAD_END` | DR | last chunk packet; see below |
| `17` | `DV_FILE_UPLOAD_CANCEL` | DR | cancel, no payload used by app |

Upload procedure (from `FileTools.packData`, `FileUploadThread`, `FileSendManager`):

1. `maxFrame = ceil(file_size / 245)`; reject if `maxFrame > 65535`.
2. Encode the remote path: e.g. `action/<name>.hts`, `action/walk/<name>.hts`,
   `action/gamepad/<name>.hts`, `action/my creation/<name>.hts`.
3. Send `14` with `PARAM = [nameLen][name bytes (GBK or UTF-8)][maxFrame, uint16 LE]`
   (the encoder adds the trailing `01` byte and lengthens `LEN`).
4. Wait for robot `14`:
   - `param[0] == 0`: ready -> send chunks
   - `param[0] == 3`: robot busy
   - `param[0] == 8`: app treats as finished/OK without sending (probably file exists; delete it first if you want to overwrite)
   - anything else: error
5. For chunk `i = 1..maxFrame`, send up to 245 raw file bytes:
   `PARAM = [i uint16 LE][chunk bytes]`.
   Use CMD `15` for chunks `1..maxFrame-1`, CMD `16` for the last chunk.
   Wait for the robot reply with the same CMD and `param[0] == 0` before the next
   chunk (the final `16` reply confirms the end).
   - On `16` reply `param[0] == 11`: app restarts the whole upload (up to 3 times).
6. The file is sent **as-is** (including the 33-byte zero header/trailer of `.hts`).
   `FileSendManager` lengths/paths for `.bin` firmware use the same transfer
   commands; don't send firmware files without a recovery plan.

Alpha 1E Wi-Fi transfer: `FileSendWithSocket` opens a TCP connection
(`ip:port` from the robot) and writes raw file bytes in 10 KiB blocks
(`REQUEST_WIFI_PORT` `0x6A` is used to obtain the port).

### Robot eyes, sound, sensors and alarms

Most of these are Alpha 1E features (the app gates them on hardware version).

| CMD | Name | Dir | Param / reply |
|---|---|---|---|
| `61` | `DV_SET_LED_LIGHT` | DR | 5 bytes `[mode, R, G, B, time]`. mode 1 normal, 2 fast, 3 slow, 4 off; `time` raw duration byte from Blockly; R reply confirms |
| `65` | `DV_SET_STOP_LED_LIGHT` | D | stop eye LED animation |
| `63` | `DV_SET_PLAY_EMOJI` | DR | payload string from Blockly (UTF-8 on 1E); R `{01}` when finished |
| `69` | `DV_SET_STOP_EMOJI` | D | stop emoji animation |
| `60` | `DV_SET_PLAY_SOUND` | DR | payload string from Blockly (UTF-8 on 1E); R `{01}` when finished. On Alpha 1S the app instead plays bundled MP3s locally over A2DP |
| `64` | `DV_SET_STOP_VOICE` | D | stop sound/voice |
| `62` | `DV_SET_PLAY_SPEECH` | — | defined in `ConstValue` (TTS) but not sent by the decompiled app |
| `06` | `DV_VOICE` | D | `{00|01}` voice on/off (app sends 0 when its state was on, i.e. 0 = off, 1 = on; note the status byte for voice looks inverted in the app, verify on hardware) |
| `0B` | `DV_VOLUME` | D | `{0..255}` volume (`round(percent * 255 / 100)`) |
| `0D` | `DV_LIGHT` | D | `{00|01}` body light off/on |
| `50` | `DV_READ_INFRARED_DISTANCE` | DR | D: `{status}`; R: `{distance}` |
| `52` | `DV_READ_ROBOT_GYROSCOPE_DATA` | DR | D: `{status}`; R: data |
| `53` | `DV_READ_ROBOT_FALL_DOWN` | DR | D: none; R: `{state}` (3 = fallen in Blockly code) |
| `54` | `DV_READ_ROBOT_ACCELERATION` | DR | D: `{status}`; R: acceleration string |
| `70` | `DV_TAP_HEAD` | R | robot reports head tap |
| `71` | `DV_FALL_DOWN` | R | robot reports fall-down event |
| `0F` | `DV_READ_ALARM` | DR | D: `{00}`; R: 1 byte (no alarm) or `[on, repeat, hh, mm, ss, nameLen, name GBK...]` |
| `10` | `DV_WRITE_ALARM` | DR | D: `[on, repeat, hh, mm, ss, nameLen, name GBK...]`; R `{status}` 0 = ok |

LED colour table used by the app (`LedColorEnum`): red `(255,0,0)`,
orange `(255,127,0)`, yellow `(255,255,0)`, green `(0,255,0)`,
cyan `(0,255,255)`, blue `(0,0,255)`, purple `(255,0,255)`,
white `(255,255,255)`.

Emoji IDs in `RobotEmojiEnum`: 0 cry, 1 shy, 2 crazy, 3 cold, 4 kiss,
5 awesome, 6 cool, 7 despise, 8 angry, 9 please, 10 baby, 11 Spoiled, 12 cute,
13 uncomfortable, 14 forgive, 15 happy, 16 Surprised, 17 confused,
18 SINISTER_SMILE, 19 embarass, 20 Sahuan. The exact string serialization sent
by `0x63` comes from the separately downloaded Blockly web app and is not in
the APK; the APK's `showEmoji(params)` forwards the JS string unchanged.

## `.hts` action file format

All `.hts` files in `web/actions` (251 of the 253 actions; 2 are `.tpl`) and all
58 APK `.hts` files have a multiple-of-33 size:
`33-byte zero header` + `N x 33-byte frames` + `33-byte trailer`.
This matches `scripts/import_actions.py` and `web/index.html`'s parser.

Frame layout (checksum, frame count, index, and timing verified on every frame
of those repo and APK files; field meanings match `FrameActionInfo.getData()` in
the Alpha 1S app and `CreateHtsFileBuffer`, `GetHtsFrameData`, and
`ReadFrameDataFromBufPcm` in the old Alpha 1S and new Alpha 1E 1.2.0.6
`libHtsHelper.so`, JNI class `com.ubt.htslib.HtsHelper`):

| Offset | Size | Meaning |
|---|---|---|
| 0–2 | 3 | `FB BF 01` |
| 3 | 1 | frame type: 1 first, 2 middle, 3 last (single frame = 3) |
| 4–5 | 2 | frame count `N`, uint16 little-endian (e.g. 408 = `98 01`) |
| 6–7 | 2 | frame index 1..N, uint16 little-endian |
| 8–23 | 16 | servo angles 1..16, raw unsigned bytes 0..255 (normally 0..180) |
| 24–27 | 4 | angle slots 17..20, `5A 5A 5A 5A` (90) in every `.hts` frame |
| 28 | 1 | `eng_time` / 20 ms (move/interpolation time) |
| 29–30 | 2 | `totle_time` / 20 ms, big-endian (total frame time, see 40 ms quirk below) |
| 31 | 1 | checksum `sum(bytes 2..30) & 0xFF` |
| 32 | 1 | `ED` |

`FrameActionInfo.setData(int[])` receives `[eng_time, totle_time, angle1..16]`
from the native reader, and `getData()` puts those back into 19-byte `0x23`
payload. The native reader reads bytes 8–23 as unsigned bytes with no clamping,
and the writer copies the low byte of each angle back unchanged. The writer
(`GetHtsFrameData` / `CreateHtsFileBuffer`) fills 20 angle ints with 90 (0x5A),
copies the 16 servos, and writes 20 bytes, which is where the four trailing
`5A` slots come from. It also subtracts **40 ms** from `totle_time` before
quantising it into bytes 29–30 (old lib: when > 59 ms; new lib: when >= 60 ms),
so most existing files store `total = move_time - 40 ms` (e.g. move 600 ms ->
stored 560 ms). The footer accumulates the original pre-subtraction totals, so
149 of 251 files match `sum(stored total) + N * 40 ms` exactly; most others
differ by only a few tens of ms from 20 ms quantisation carry, while files with
many sub-60 ms frames skip the subtraction on those frames and drift further
from that naive formula (e.g. `Come and play`). `ReadFrameDataFromBufPcm` reads
bytes 28 and 29–30 back as `eng_time` and big-endian `totle_time` × 20 ms.

A few older downloaded files do contain out-of-range angle bytes: 177 frames in
14 of the 251 repo `.hts` files have 181–198 in slots 1–16, while all 58 `.hts`
files bundled in the Alpha 1S APK stay inside 0–180. The APK/lib does **not**
treat >180 as "keep previous" — it preserves the raw byte and `FrameActionInfo`
sends that byte unchanged in `0x23`. `web/index.html` clamps >180 to 180 for
display, `scripts/import_actions.py` does the same when computing servo ranges,
and `scripts/alpha1s_bridge.py stream` sends the raw byte like the APK.

Trailer: bytes 29–31 are the action duration in milliseconds as a **24-bit
little-endian** integer (e.g. `64 06 04` = 263780 ms for
`Alice in wonderland 1.hts`, `98 08 00` = 2200 ms for `Celebrate.hts`); bytes
0–28 and 32 are zero. The writer's footer accumulates the original per-frame
`totle_time` before the 40 ms subtraction (hence often
`sum(frame bytes29-30 * 20 ms) + N * 40 ms`, with 20 ms rounding carry).
The player ignores the header/trailer: each frame interpolates from the previous
pose over `eng_time` (byte 28), then holds until `max(eng_time, totle_time)`
(bytes 28 vs 29–30). Official `.hts` playback uses command `03` (robot reads the
file); the editor/preview `0x23` streamer sends frames with byte 28..30 and
pauses `byte28 * 20 ms` between frames.

## Bridge CLI (`scripts/alpha1s_bridge.py`)

```bash
# Linux (BlueZ RFCOMM socket)
python3 scripts/alpha1s_bridge.py --mac AA:BB:CC:DD:EE:FF info

# Windows: pair in Windows settings, find the outgoing COM port
python scripts/alpha1s_bridge.py --port COM5 info
python scripts/alpha1s_bridge.py --port COM5 list action
python scripts/alpha1s_bridge.py --port COM5 upload web/actions/Celebrate.hts
python scripts/alpha1s_bridge.py --port COM5 play Celebrate
python scripts/alpha1s_bridge.py --port COM5 stream web/actions/Celebrate.hts --loop
python scripts/alpha1s_bridge.py --port COM5 led normal red --time 10
python scripts/alpha1s_bridge.py --port COM5 servo read
python scripts/alpha1s_bridge.py --self-test   # offline framing + HTS test
```

Notes:
- `--encoding utf-8` for Alpha 1E paths/names; default `gbk` for 1S/1P.
- `upload` refuses to overwrite when the robot replies status 8; pass
  `--delete-first` to send `0x12` before uploading.
- Keep-alive is on by default (`0x08` every 2 s when idle); `--no-keepalive` disables it.
- The bridge does not implement automatic retransmission of unacknowledged
  commands (the app does); uploads do wait for per-chunk ACKs.
