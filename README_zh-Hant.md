# alpha1s_description

> 語言:[English](README.md) | 繁體中文(本檔)

UBTech Alpha 1S 嘅 URDF(16 個 revolute joint),由 PC 軟件 2.3.1 入面嘅 `Alpha1s.FBX` + `Alpha1s.xml` 生成。

## 坐標同舵機換算
- REP-103:x 前、y 左、z 上,單位米。所有 link frame 喺 q=0 時同 `base_link` 平行。
- q=0:FBX 模型姿勢(手垂低、腳伸直)。
- `q_rad = radians(servo_deg + offset_deg)`,見 `config/servo_map.yaml`。
- `default_stance` = XML InitAngle(兩手打開、微蹲)。
- XML 嘅 `<Axis>` 係喺 FBX 父節點坐標系,唔係世界坐標。
- **修正咗 XML:** ID15(左踝前後)`Offset` 寫 95,照跟會同右腳差 180°。該 FBX node 本身有 180° 嘅 X 旋轉,
  推斷 PC 軟件係直接覆寫呢個 channel,所以有效 offset 係 95-180 = -85。官方 `.hts` 動作嘅數值範圍都支持呢點。
  (呢個推斷冇反組譯 DLL 驗證。)

## 檔案
- `urdf/alpha1s.urdf`(ROS,`package://`)、`alpha1s_relative.urdf`(相對路徑,Isaac 等)、`alpha1s_mujoco.urdf`(淨 collision)
- `meshes/visual`(原始面數 + FBX 材質顏色)、`meshes/collision`(CoACD 凸分解,每個 link 最多 8 塊)
- `config/alpha1s.srdf`(planning groups、zero / default_stance;只停用相鄰 link 碰撞)
- `launch/display.launch.py` + `rviz/`
- `scripts/stand_test.py`(MuJoCo 企立測試)、`scripts/build.py`(生成腳本;要將 installer 用 `innoextract` 解到 `./ex/`)、`scripts/alpha1s_bridge.py`(用藍牙 SPP 控制真機嘅 CLI)
- `PROTOCOL.md`(由 Alpha+1 app 反推嘅藍牙 SPP 協議:封包格式、握手、播動作、檔案上傳、`.hts` 結構)

## 估算值(未喺實機量度)
- 總重 1.63 kg(公開評測數字)。16 x 42 g 舵機放喺 joint pivot,電池假設 100 g,其餘按 convex hull 體積分配。
- effort 0.98 N·m、velocity 5.25 rad/s(按公開嘅 UBT-12HC 規格估)。
- joint limit 係舵機全行程 0–180°,**唔係**實測機械限位,有啲角度會自己撞自己。
- 舵機方向同零位要喺實機逐個驗證。

## 已檢查
- 零姿勢高 416 mm(公開規格 398–418 mm)。
- 渲染檢查組裝、default stance(見 `poses.png`)。
- MuJoCo:default stance 企 5 秒,傾斜約 0.7°。
- 未喺真 ROS / RViz / Gazebo / Isaac 跑過。官方動作未做物理重播。

網格來自 UBTech 嘅軟件,GPL-3.0 只涵蓋生成嘅描述檔,唔代表授予模型素材嘅權利。

## 網頁版
喺 package 根目錄行 `python3 -m http.server 8000`,開 http://localhost:8000/web/

- 16 條舵機滑桿(0–180°)、官方 `.hts` 動作同音樂、MuJoCo WASM 物理(推一下、重置、摩擦)。
- 「音效」掣會打開 Alpha+1 app 內置音效庫(`web/sounds.json`):10 首動作編輯器音樂同 40 個 Blockly 音效。
- 真機控制:藍牙 SPP 協議整理咗喺 `PROTOCOL.md`,對應 CLI 係 `scripts/alpha1s_bridge.py`(未喺實機測試,先由 `--self-test` 同 `info` 開始)。
- MuJoCo 物理預設開啟,載入頁面後會自動啟用;如果載入失敗會自動取消勾選。
- 亦可以直接開 `web/index.html`(`file://`),頁面會叫你揀一次成個 `alpha1s_description` 資料夾。
- `.hts` 時序已用 `FrameActionInfo` 同 `libHtsHelper.so` 核對:每個 33-byte frame 嘅 byte 28 = `eng_time`、byte 29-30 big-endian = `totle_time`(單位 20 ms;寫檔時 `totle_time` ≥ 60 ms 會減 40 ms);byte 4-5 = frame count、byte 6-7 = frame index(都係 uint16 little-endian);byte 24-27 係預設 90° 槽;大過 180 嘅角度 byte APK/lib 會原樣保留,只係網頁顯示時 clamp 去 180。詳見 `PROTOCOL.md`。
- 動作本身冇 root motion:播放動作時唔會自動行前。舞台右下角嘅方向掣會播放官方內建移動動作(前進、後退、左移、右移、左轉、右轉,對應 `Move forward`、`Move back`、`Move Leftward`、`Move Rightward`、`Turn Left`、`Turn Right`),亦支援鍵盤 W/A/S/D、方向鍵同 Q/E(左轉／右轉);Space 鍵會重置 MuJoCo 模擬。按住移動鍵或方向掣會循環播放該移動動作,放手就會停。呢六個移動動作唔會 reset,會由目前姿勢平滑接住播,可以連續行同轉向。
- 動作列表嘅中文會用 `web/zh_hant.js` 轉做繁體中文(包括名稱、描述 tooltip 同搜尋;簡體或繁體搜尋都搵到),英文介面唔受影響。
- 開咗 MuJoCo 物理之後,除咗六個移動動作之外,每次撳新動作會先 reset 去企立位再播。
- `web/actions.json`、`mujoco/alpha1s.xml` 由 `scripts/import_actions.py` 生成。
- `web/vendor/`:three.js、OrbitControls(MIT)、MuJoCo WASM(Apache-2.0),抄自 ubtech-alpha2-urdf。
- 介面:中 / 英、光 / 暗、全螢幕。

## GitHub Pages
將成個資料夾 push 上 GitHub,Settings → Pages → Deploy from a branch → `main` / `(root)`。

## 動作同舵機範圍
player 直接讀官方 `.hts` / `.tpl`,同名只出一個(`.hts` 優先),檔案用內容 MD5 去重。已收錄 PC 軟件 2.3.1 內建 30 個動作,加埋線上 Action Library「Official Actions」全部 36 個官方動作(API `actionResource=0`、作者 `UBT`);扣返 4 個完全相同嘅重複動作後共 62 個,其中 41 個有 MP3 音樂。另外由 Action Library 官方推薦清單(`/ubx/recommend/find`,中英文 `recommendType` 0–9)下載到 199 個有效 ZIP,去重後 174 個動作內容,其中 38 個已喺上面 62 個入面,所以新增 136 個官方動作(包括瑜伽系列、古詩詞、少兒英語、奧運項目等),合共 253 個官方／內建動作,其中 128 個有 MP3 音樂。另外 55 個動作同 2 個 MP3 來自 Alpha+1 3.2.1.0 APK 素材:APK 58 個 `.hts` 入面有 3 個同現有動作內容完全相同(`Move back`、`Move forward`、`Turn Right`,按 MD5 跳過),3 個同名但內容唔同(`Move Leftward`、`Move Rightward`、`Turn Left`)以 ` (Alpha 1 app)` 後綴匯入,其餘係 walk／課程同足球／對戰動作;APK 另外 10 首動作編輯器音樂同 40 個 Blockly 音效放咗喺 `web/sounds/`,可以喺 player 嘅「音效」掣播放。有 2 個推薦動作只提供 `.ubx` 檔(stretch forward、left side bow with right leg kick),player 唔支援,未有收錄。官方 API ID、描述、來源網址、重複內容別名同推薦清單 ID 記錄喺 `web/official_actions.json`。動作分類唔再跟官方 Action Library 分頁,改為按實際內容重新分類(全部、舞蹈、兒歌、節日祝福、故事、學習認知、古詩詞、瑜伽健身、運動、基礎動作、其他,中英文介面都有);分類映射喺 `web/action_categories.json`(入面有 253 個動作),匯入而未有名稱對應嘅動作會歸入「其他」;同名但內容唔同嘅新動作會加後綴分辨(例如 ` (Action Library)`、`新年快乐 (2017)`、`葫芦娃（儿歌）`)。只保留官方／內建動作同音樂;Action Library 用戶上載／第三方動作(`actionResource=1`)已經移除。`python scripts/import_actions.py` 會用官方／內建檔案重建 `web/actions/`、`web/music/`、`web/actions.json` 同重新計舵機範圍。範圍係已載入動作用過嘅值,唔係機械限位。
