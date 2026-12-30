# alpha1s_description

> 語言：[English](README.md) | 繁體中文（本檔）

UBTech Alpha 1S 人形機械人的開源描述檔：URDF、MuJoCo 模型、離線網頁模擬器，以及藍牙 SPP 控制工具。

## 快速開始

### 網頁模擬器

在 repo 根目錄執行：

```bash
python -m http.server 8000
```

開啟 <http://localhost:8000/web/>（根目錄 `index.html` 會自動跳轉到 `web/`）。因為網頁會讀取 `../urdf/` 與 `../mujoco/`，HTTP server 必須以 repo 根目錄為根。

亦可以直接開啟 `web/index.html`：頁面會要求選擇一次整個 `alpha1s_description` 資料夾，之後全部從本機讀取。

GitHub Pages：Settings → Pages → Deploy from a branch → `main` / `(root)`。

## 網頁版功能

- **253 個動作**（251 個 `.hts` + 2 個 `.tpl`），其中 **128 個有音樂**。
- **10 個分類**：舞蹈 49、兒歌 10、節日祝福 25、故事 16、學習認知 25、古詩詞 8、瑜伽健身 22、運動 53、基礎動作 38、其他 7。
- 16 條舵機滑桿，範圍取自 `web/servo.json`；可手動控制並即時顯示角度。
- 播放控制：播放／停止、進度條、0.5x / 1x / 2x 速度、循環；動作按 `.hts` frame 插值及保持。
- MuJoCo WASM 物理（預設開啟）：推一下、重置、摩擦設定。物理開啟時，播放新動作會先重置至站立姿勢，六個移動動作除外。
- 舞台右下角方向按鈕及鍵盤控制六個移動動作：`W/A/S/D`、方向鍵移動，`Q/E` 左轉／右轉；按住會循環播放，放開即停；`Space` 重置模擬。
- 中文／English、光／暗主題、全螢幕切換。中文動作名稱、tooltip 及搜尋支援繁體，簡體查詢亦可找到。
- 舵機滑桿下方「音效」區：10 首音樂及 40 個音效，點擊播放。
- 動作沒有 root motion，播放時原地運動。

## 目錄

| 路徑 | 內容 |
|---|---|
| `urdf/` | `alpha1s.urdf`（ROS，`package://`）、`alpha1s_relative.urdf`（相對路徑）、`alpha1s_mujoco.urdf`（只含 collision） |
| `meshes/` | `visual/` 原始面數視覺網格及 FBX 材質顏色；`collision/` CoACD 凸分解（每個 link 最多 8 塊） |
| `mujoco/alpha1s.xml` | 網頁模擬器使用的 MuJoCo 模型 |
| `config/` | `servo_map.yaml`（舵機與關節換算）、`alpha1s.srdf`（planning groups、`zero`、`default_stance`） |
| `launch/`、`rviz/` | ROS 2 顯示 launch 檔及 RViz 設定 |
| `web/` | 網頁模擬器、動作／音樂／音效資料及 JSON 中繼資料 |
| `scripts/` | 生成、匯入及控制工具 |
| `PROTOCOL.md` | Alpha 1S／1P／1E 藍牙 SPP 協議及 `.hts` 格式 |
| `poses.png` | 模型姿勢渲染圖 |

`web/vendor/` 包含 three.js、OrbitControls（MIT）及 MuJoCo WASM（Apache-2.0）。

## 模型與舵機換算

- 座標系為 REP-103：x 向前、y 向左、z 向上，單位為米。所有 link frame 在 q=0 時與 `base_link` 平行。
- q=0 是 FBX 模型姿勢（手臂垂下、雙腿伸直）。
- 換算公式：`q_rad = radians(servo_deg + offset_deg)`，數值見 `config/servo_map.yaml`。
- `default_stance` 為 XML InitAngle（雙臂張開、輕微屈膝）。
- 關節限位取自已收錄動作及初始姿勢實際使用的角度範圍（限制在 0–180°），**不是**機械限位。
- 估算值：總重 1.63 kg（重量分佈為估算）；effort 0.98 N·m、velocity 5.25 rad/s 按公開舵機規格估算。
- 舵機方向及零位仍需在真機逐個驗證。

### 已檢查

- 零姿勢高度 416 mm。
- MuJoCo：`default_stance` 站立 5 秒，傾斜約 0.7°。
- 未在 ROS、RViz、Gazebo 或 Isaac 中執行過。

## 動作資料

- 動作及音樂為 UBTech 官方／內建素材；`web/official_actions.json` 記錄動作 ID、描述、來源網址、內容別名及推薦清單 ID。
- 分類映射存於 `web/action_categories.json`（全部 253 個動作）；未有名稱對應的動作會歸入「其他」。
- `.hts` 格式：33-byte 全零 header + N × 33-byte frames + 33-byte trailer。Frame 包含 frame type、count／index（uint16 little-endian）、16 個舵機角度、`eng_time`／`totle_time`（20 ms 單位）及 checksum；詳細 layout 見 `PROTOCOL.md`。
- `.hts` 與 `.tpl` 由 player 直接讀取，同名只保留一個（`.hts` 優先），內容以 MD5 去重。

### 重新匯入動作

```bash
python scripts/import_actions.py ["包含下載動作的資料夾" ...]
```

只需 Python 標準庫。腳本會：

- 解壓 ZIP，讀取 `.hts`／`.tpl`／`.mp3`；
- 每個名稱保留一個動作（優先次序：1S `.hts` → 1P `.hts` → `.tpl`），相同內容以 MD5 去重；
- 重建 `web/actions/`、`web/music/`、`web/actions.json`；
- 依 `web/action_categories.json` 更新分類；
- 重新計算舵機範圍，更新 `config/servo_map.yaml`、`web/servo.json` 及 URDF 的 joint limits。

## 藍牙控制（真機）

`scripts/alpha1s_bridge.py` 是 Alpha 1S／1P／1E 的藍牙 SPP CLI，只需要 Python 標準庫；Windows COM port 模式需要 `pyserial`。協議內容見 `PROTOCOL.md`。**未在真機測試**，建議先由 `--self-test`、`info` 及唯讀指令開始。

```bash
python scripts/alpha1s_bridge.py --self-test

# Windows（先在系統配對，查 outgoing COM port）
python scripts/alpha1s_bridge.py --port COM5 info
python scripts/alpha1s_bridge.py --port COM5 list action
python scripts/alpha1s_bridge.py --port COM5 play Celebrate
python scripts/alpha1s_bridge.py --port COM5 upload web/actions/Celebrate.hts
python scripts/alpha1s_bridge.py --port COM5 stream web/actions/Celebrate.hts --loop

# Linux（BlueZ RFCOMM socket）
python scripts/alpha1s_bridge.py --mac AA:BB:CC:DD:EE:FF info
```

- `--encoding utf-8` 用於 Alpha 1E 路徑及名稱；預設 `gbk` 用於 1S／1P。
- `upload` 預設不覆寫已存在的檔案（機械人回傳 status 8）；需要時加 `--delete-first`。
- Keep-alive 預設開啟（每 2 秒送出 `0x08`）；可用 `--no-keepalive` 關閉。
- 其餘指令（`stop`、`pause`、`resume`、`delete`、`battery`、`status`、`volume`、`voice`、`light`、`led`、`servo`、`raw`）見 `--help`。

## 生成腳本

| 腳本 | 用途 |
|---|---|
| `scripts/build.py` | 由 PC 軟件 2.3.1 的 `Alpha1s.FBX`／`Alpha1s.xml` 生成 URDF、meshes、config、launch、rviz。先以 `innoextract` 將 installer 解到 `./ex/`；需要 `numpy`、`trimesh`、`coacd`、`scipy`、`pyyaml` |
| `scripts/import_actions.py` | 重建網頁動作物料、音樂及舵機範圍（只需標準庫） |
| `scripts/make_web_data.py` | 由 `./ex/` 的 PC 軟件素材生成網頁資料（需要 `trimesh`、`pyyaml`、`mujoco`） |
| `scripts/make_mjcf.py` | 由 `urdf/alpha1s.urdf` 生成 `mujoco/alpha1s.xml`（需要 `trimesh`、`mujoco`） |
| `scripts/stand_test.py` | MuJoCo 站立測試（需要 `mujoco`、`numpy`、`pyyaml`） |
| `scripts/fbx.py` | 讀取 FBX 的輔助模組（`numpy`） |
| `scripts/alpha1s_bridge.py` | 藍牙 SPP 控制 CLI |

## 授權

程式碼及生成的描述檔採用 GPL-3.0（見 `LICENSE`）。網格、動作及音樂素材來自 UBTech 軟件，GPL-3.0 不涵蓋該等素材的權利。
