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
- `scripts/stand_test.py`(MuJoCo 企立測試)、`scripts/build.py`(生成腳本;要將 installer 用 `innoextract` 解到 `./ex/`)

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
- 亦可以直接開 `web/index.html`(`file://`),頁面會叫你揀一次成個 `alpha1s_description` 資料夾。
- `.hts` 時序係推斷:每個 33-byte frame 嘅 byte 28 = 移動時間、byte 29-30 = frame 長度,單位 20 ms。
- 冇 root motion:非物理模式只會將最低嘅腳貼地,唔會行前。
- `web/actions.json`、`mujoco/alpha1s.xml` 由 `scripts/import_actions.py` 生成。
- `web/vendor/`:three.js、OrbitControls(MIT)、MuJoCo WASM(Apache-2.0),抄自 ubtech-alpha2-urdf。
- 介面:中 / 英、光 / 暗、全螢幕。

## GitHub Pages
將成個資料夾 push 上 GitHub,Settings → Pages → Deploy from a branch → `main` / `(root)`。

## 動作同舵機範圍
player 直接讀官方 `.hts` / `.tpl`,同名只出一個(`.hts` 優先)。線上 Action Library 未包括:喺 PC 軟件 Batch Download,之後喺 player 撳「匯入動作資料夾」,或者行 `python scripts/import_actions.py "<下載資料夾>"` 永久加入兼重新計舵機範圍。範圍係已載入動作用過嘅值,唔係機械限位。
