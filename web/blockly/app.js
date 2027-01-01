/* Alpha 1 Blockly for the web — application, 3D player and Promise interpreter */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // Blockly's old audio preloader calls play() then pause() synchronously, which makes
  // Chrome report an unhandled promise rejection. Mark those promises as handled.
  if (window.HTMLMediaElement && HTMLMediaElement.prototype.play) {
    var nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      var p = nativePlay.apply(this, arguments);
      if (p && typeof p.catch === 'function') p.catch(function () {});
      return p;
    };
  }

  // ---------------------------------------------------------------------
  //  Language
  // ---------------------------------------------------------------------
  var L = window.A1_LANG || {core: {}, msg: {}};
  var savedLang = 'zh-hant';
  try { savedLang = localStorage.getItem('a1_blockly_lang') || 'zh-hant'; } catch (e) {}
  if (savedLang !== 'zh-hant' && savedLang !== 'en') savedLang = 'zh-hant';
  var lang = savedLang;
  var langIdx = lang === 'en' ? 1 : 0;
  var MSG = Object.assign({}, L.msg[lang] || {});
  function M(k, fb) {
    var v = MSG[k];
    if (v === undefined || v === '') v = (L.msg[lang] || {})[k];
    return v === undefined || v === '' ? (fb !== undefined ? fb : k) : v;
  }

  var UI = {
    title: ['Alpha 1 Blockly', 'Alpha 1 Blockly'],
    subtitle: ['Alpha 1S / 1P / 1E 圖形化編程', 'Alpha 1S / 1P / 1E visual programming'],
    project_ph: ['專案名稱', 'Project name'],
    save: ['儲存', 'Save'],
    projects: ['我的項目', 'Projects'],
    new: ['新建', 'New'],
    import: ['匯入', 'Import'],
    export: ['匯出', 'Export'],
    help: ['說明', 'Help'],
    mode_full: ['完整積木', 'All blocks'],
    mode_standard: ['1S 官方標準', '1S standard'],
    saved: ['已儲存', 'Saved'],
    save_empty: ['請先輸入專案名稱', 'Please enter a project name'],
    imported: ['已匯入程式', 'Program imported'],
    import_err: ['無法讀入這個 XML 檔', 'Could not read this XML file'],
    exported: ['已匯出 XML', 'XML exported'],
    new_project: ['新專案', 'New project'],
    delete: ['刪除', 'Delete'],
    open: ['開啟', 'Open'],
    close: ['關閉', 'Close'],
    ok: ['確定', 'OK'],
    cancel: ['取消', 'Cancel'],
    delete_q: ['要刪除專案「%1」嗎？', 'Delete project "%1"?'],
    deleted: ['已刪除', 'Deleted'],
    no_projects: ['未有儲存的專案。按「儲存」即可建立。', 'No saved projects yet. Press Save to create one.'],
    load_proj: ['載入專案', 'Load project'],
    saved_at: ['更新時間', 'Updated'],
    run: ['運行', 'Run'],
    stop: ['停止', 'Stop'],
    running: ['運行中…', 'Running…'],
    ready: ['就緒', 'Ready'],
    stopping: ['已停止', 'Stopped'],
    finished: ['程式執行完成', 'Program finished'],
    speed: ['速度', 'Speed'],
    reset_pose: ['初始姿態', 'Reset pose'],
    reset_view: ['重設視角', 'Reset view'],
    tab_sensors: ['感應器', 'Sensors'],
    tab_servos: ['舵機', 'Servos'],
    tab_log: ['執行紀錄', 'Log'],
    clear_log: ['清除', 'Clear'],
    log_empty: ['尚未執行程式。', 'Nothing executed yet.'],
    stage_loading: ['載入機械人模型…', 'Loading robot model…'],
    stage_error: ['未能載入 3D 模型（仍可使用積木與模擬功能）', 'Could not load the 3D model (blocks and simulation still work)'],
    stage_idle: ['就緒', 'Ready'],
    turn_left: ['左轉', 'Turn left'],
    turn_right: ['右轉', 'Turn right'],
    sim_ir: ['紅外線距離', 'Infrared distance'],
    sim_battery: ['電量', 'Battery'],
    sim_touch: ['觸碰感測器', 'Touch sensor'],
    sim_status: ['狀態', 'Status'],
    sim_trigger: ['觸發', 'Trigger'],
    sim_phone: ['手機／平板傾斜', 'Phone / tablet tilt'],
    sim_gyro: ['陀螺儀角度', 'Gyroscope angles'],
    sim_axes: ['陀螺儀軸向', 'Gyroscope axes'],
    sim_accel: ['加速度', 'Acceleration'],
    sim_g: ['G Sensor', 'G Sensor'],
    sim_robot: ['機器人狀態', 'Robot state'],
    sim_fall: ['機器人跌倒', 'Robot fell down'],
    sim_voice: ['語音指令', 'Voice command'],
    sim_auto: ['運行時自動觸發事件分支', 'Trigger event branches automatically while running'],
    sim_note: ['執行事件分支會中斷目前的主程式，與官方 App 行為相同。', 'Starting an event branch interrupts the current main program, just like the official app.'],
    voice_default: ['你好 Alpha', 'Hello Alpha'],
    voice_ph: ['例如：你好 Alpha', 'e.g. Hello Alpha'],
    tts_default: ['你好，我是 Alpha', 'Hello, I am Alpha'],
    when: ['當', 'when'],
    ok_btn: ['確定', 'OK'],
    form_servo_angle_hint: ['勾選要旋轉的舵機並設定角度（0–180°）。', 'Tick the servos to rotate and set their target angle (0–180°).'],
    form_rotate_circle_hint: ['勾選要連續旋轉的舵機、方向與速度。', 'Tick the servos to rotate continuously, their direction and speed.'],
    dir_cw: ['順時針', 'Clockwise'],
    dir_ccw: ['逆時針', 'Counter-clockwise'],
    dir_stop: ['停止', 'Stop'],
    led_all_on: ['全亮', 'All on'],
    led_rainbow: ['彩虹', 'Rainbow'],
    led_custom: ['自訂', 'Custom'],
    form_led_hint: ['為每組 LED 設定 8 顆燈的顏色，於執行時顯示。', 'Set the 8 LED colours for each strip; they are shown while the program runs.'],
    form_scene_hint: ['為每組情景燈選擇燈效。', 'Choose a scene light effect for each strip.'],
    sound_cat_animalSound: ['動物', 'Animals'],
    sound_cat_mood: ['情緒', 'Mood'],
    sound_cat_daily: ['日常', 'Daily'],
    sound_cat_special: ['特效', 'Effects'],
    sound_cat_machine: ['機器', 'Machines'],
    sound_cat_animal: ['表情', 'Emoji'],
    color_red: ['紅', 'Red'],
    color_orange: ['橙', 'Orange'],
    color_yellow: ['黃', 'Yellow'],
    color_green: ['綠', 'Green'],
    color_cyan: ['青', 'Cyan'],
    color_blue: ['藍', 'Blue'],
    color_purple: ['紫', 'Purple'],
    color_white: ['白', 'White'],
    act_Default: ['初始化', 'Default'],
    act_Move_forward: ['前進', 'Move forward'],
    act_Move_back: ['後退', 'Move back'],
    act_Move_Leftward: ['左移', 'Move leftward'],
    act_Move_Rightward: ['右移', 'Move rightward'],
    act_Turn_Left: ['左轉', 'Turn left'],
    act_Turn_Right: ['右轉', 'Turn right'],
    act_Left_punch: ['左出拳', 'Left punch'],
    act_Right_punch: ['右出拳', 'Right punch'],
    act_Push_up: ['俯臥撐', 'Push-up'],
    act_get_up: ['起身', 'Get up'],
    act_Presentation: ['自我介紹', 'Presentation'],
    act_Presentation_extended_edition: ['自我介紹（加長版）', 'Presentation (extended)'],
    act_stand_up_from_the_back: ['背面起身', 'Stand up from back'],
    act_stand_up_from_the_front: ['正面起身', 'Stand up from front'],
    soul: ['右肩前後', 'R shoulder pitch'],
    s1: ['右肩開合', 'R shoulder roll'],
    s2: ['右手肘', 'R elbow'],
    s3: ['左肩前後', 'L shoulder pitch'],
    s4: ['左肩開合', 'L shoulder roll'],
    s5: ['左手肘', 'L elbow'],
    s6: ['右髖側擺', 'R hip roll'],
    s7: ['右髖前後', 'R hip pitch'],
    s8: ['右膝', 'R knee'],
    s9: ['右踝前後', 'R ankle pitch'],
    s10: ['右踝側擺', 'R ankle roll'],
    s11: ['左髖側擺', 'L hip roll'],
    s12: ['左髖前後', 'L hip pitch'],
    s13: ['左膝', 'L knee'],
    s14: ['左踝前後', 'L ankle pitch'],
    s15: ['左踝側擺', 'L ankle roll'],
    log_start: ['▶ 開始運行', '▶ Run started'],
    log_handler: ['⚡ 感應器事件：%1', '⚡ Sensor event: %1'],
    log_stop: ['■ 已停止', '■ Stopped'],
    log_restart: ['↺ 由「重新開始」重設程式', '↺ Restarted from "go to start"'],
    log_wait: ['等待 %1 毫秒', 'Wait %1 ms'],
    log_repeat: ['重複 %1 次', 'Repeat %1 times'],
    log_setvar: ['設定變數 %1 = %2', 'Set variable %1 = %2'],
    log_changevar: ['變數 %1 %2 %3', 'Variable %1 %2 %3'],
    log_sound: ['音效：%1 × %2', 'Sound: %1 × %2'],
    log_scene: ['情景燈：%1 × %2', 'Scene light: %1 × %2'],
    log_led: ['設定 LED 燈光 %1 毫秒', 'Set LED lights for %1 ms'],
    log_eye: ['眼睛燈光：%1 / %2', 'Eye light: %1 / %2'],
    log_tts: ['語音：%1', 'Speech: %1'],
    log_action: ['播放動作：%1', 'Play action: %1'],
    log_walk: ['行走：%1 %2，%3 秒', 'Walk: %1 %2 for %3 s'],
    log_turn: ['%1 %2°', '%1 %2°'],
    log_servo: ['舵機 %1 → %2°（%3 毫秒）', 'Servo %1 → %2° (%3 ms)'],
    log_servos: ['舵機組 %1（%2 毫秒）', 'Servo group %1 (%2 ms)'],
    log_power: ['舵機電源：%1', 'Servo power: %1'],
    log_rotate: ['舵機連續旋轉：%1', 'Servo continuous rotation: %1'],
    log_posture: ['播放／回讀姿態：%1', 'Posture playback: %1'],
    log_sensorzero: ['陀螺儀角度歸零', 'Gyroscope zeroed'],
    log_tune: ['播放音調：%1', 'Play tune: %1'],
    log_voice_stop: ['停止聲音播放', 'Stop voice / audio'],
    err_no_start: ['找不到「點擊運行開始」積木，請從「開始」分類加入。', 'No "when Run clicked" block found. Add one from the Start category.'],
    err_no_action: ['找不到動作檔案：%1', 'Action file not found: %1'],
    err_invalid_xml: ['XML 格式不正確', 'Invalid XML'],
    err_loop_limit: ['程式執行時間過長，已自動停止。', 'The program ran too long and was stopped.'],
    bt: ['藍牙', 'Bluetooth'],
    bt_title: ['藍牙連接機械人', 'Bluetooth robot connection'],
    bt_connect: ['連接機械人', 'Connect robot'],
    bt_disconnect: ['中斷連線', 'Disconnect'],
    bt_stop: ['停止機械人', 'Stop robot'],
    bt_control: ['執行程式時同步控制實體機械人', 'Control the real robot while running programs'],
    bt_pose: ['初始姿態', 'Home pose'],
    bt_help: ['先在系統藍牙設定配對 Alpha 1S（Windows 配對後會出現「傳出」COM 埠），再按「連接機械人」選取該序列埠。瀏覽器需使用 Chrome / Edge（Web Serial）。', 'Pair the Alpha 1S in your OS Bluetooth settings first (Windows exposes an outgoing COM port), then press “Connect robot” and pick that serial port. Use Chrome / Edge (Web Serial).'],
    bt_help_note: ['連線後使用官方 SPP 協定：握手 0x01、時間同步 0x0E、心跳 0x08、電量 0x18、狀態 0x0A；動作與舵機會以 0x23 即時格串流傳送，眼睛燈光使用 0x61，停止使用 0x05。', 'After connecting it uses the official SPP protocol: handshake 0x01, time sync 0x0E, keep-alive 0x08, battery 0x18, status 0x0A; motions and servos stream as live 0x23 frames, eye light uses 0x61 and stop uses 0x05.'],
    bt_unsupported: ['此瀏覽器不支援 Web Serial。請用 Chrome 或 Edge 開啟本頁；Bluetooth Classic SPP 無法用 Web Bluetooth 直接連線。', 'This browser does not support Web Serial. Open this page in Chrome or Edge; Bluetooth Classic SPP cannot be reached with Web Bluetooth.'],
    bt_status_disconnected: ['未連接', 'Not connected'],
    bt_status_connecting: ['連接中…', 'Connecting…'],
    bt_status_connected: ['已連接', 'Connected'],
    bt_name: ['機械人名稱', 'Robot name'],
    bt_hardware: ['硬體版本', 'Hardware'],
    bt_software: ['軟件版本', 'Software'],
    bt_battery: ['電量', 'Battery'],
    bt_encoding: ['文字編碼', 'Text encoding'],
    bt_cancelled: ['已取消選擇序列埠。', 'Port selection cancelled.'],
    bt_no_reply: ['機械人沒有回應握手（0x01）。請確認機械人已開機、已在系統配對，且未被其他裝置連接。', 'The robot did not answer the handshake (0x01). Check it is powered on, paired in the OS and not connected elsewhere.'],
    bt_connected_to: ['已連接機械人：%1', 'Connected robot: %1'],
    bt_disconnected: ['已中斷藍牙連線', 'Bluetooth disconnected'],
    bt_stop_sent: ['已傳送停止指令 (0x05)', 'Stop command sent (0x05)'],
    bt_lost: ['藍牙連線中斷', 'Bluetooth connection lost'],
    help_title: ['如何使用 Alpha 1 Blockly', 'How to use Alpha 1 Blockly'],
    help_load_demo: ['載入示範程式', 'Load demo program'],
    demo_loaded: ['已載入示範程式，按「運行」試試！', 'Demo loaded — press Run to try it!'],
    help_demos_title: ['更多示範：', 'More demos:'],
    help_demo_remote: ['手機體感遙控', 'Phone tilt remote'],
    help_demo_avoid: ['障礙物避讓', 'Obstacle avoidance'],
    help_demo_show: ['音樂、LED 與舵機', 'Music, LED & servos'],
    help_demo_hint: ['「手機體感遙控」及「障礙物避讓」會不斷循環，按「停止」即可結束。', '“Phone tilt remote” and “Obstacle avoidance” loop continuously — press Stop to end.'],
    pick_bad: ['找不到 web/actions.json 或 urdf/alpha1s.urdf。', 'Could not find web/actions.json or urdf/alpha1s.urdf.'],
    pick_hint: ['請重新選擇整個 alpha1s_description 資料夾（只讀本機檔案，不會上載）。', 'Please choose the whole alpha1s_description folder (read locally, nothing is uploaded).'],
    help_body: ['<h3>積木編程</h3><p>左邊是 Blockly 工具箱，把積木拖到中間工作區組合。所有積木依照官方 Alpha 1 App 的「開始、運動、控制、事件、展示、感知、數學」分類。點擊積木上的下拉選單或數值即可修改設定；舵機、LED、情景燈等進階設定會開啟設定視窗。</p><h3>執行程式</h3><p>按右下角綠色「運行」按鈕。程式由「開始」分類的 <b>當點擊‘運行’開始</b> 積木開始順序執行；<b>重新開始</b> 會由開頭重跑；<b>停止運動</b> 會立即停止整個程式。執行中的積木會高亮，右邊「執行紀錄」會列出每一步。</p><h3>3D 機械人與感應器模擬</h3><p>右邊 3D 舞台會即時顯示舵機動作、官方 .hts 動作、轉向、眼睛燈光、LED、情景燈與表情／音效。切換到「感應器」分頁可手動調整紅外線距離、觸碰、手機傾斜、陀螺儀、加速度、電量、語音等，運行時可自動觸發事件分支（例如「當手機/平板向左傾斜」）。</p><h3>事件分支</h3><p>放在工作區最外層的條件積木（當手機/平板…、觸碰感測器…、當機器人…、機器人聽到…、當前方向…）是事件處理器。運行期間當模擬感應器符合條件，就會中斷主程式並執行該分支，跟官方 App 相同。</p><h3>動作與音效</h3><p>「播放動作」使用現有播放器的 253 個動作（.hts）＋音樂；「行走」動作會循環播放 forward_slow 等動作至指定秒數；LED 與情景燈顯示在 3D 舞台左上角；音效直接使用 App 的音效檔，TTS 使用瀏覽器語音合成。</p><h3>儲存、匯入與匯出</h3><p>「儲存」把專案存到瀏覽器 localStorage；「我的項目」可開啟或刪除已存專案。「匯出」下載 Blockly XML（可與官方 App 的 XML 互通）；「匯入」讀入 XML。工作區亦會自動暫存，重新整理不會丟失。</p><h3>離線使用</h3><p>直接用 <code>file://</code> 開啟時，先按指示揀選整個 <code>alpha1s_description</code> 資料夾，之後所有模型、動作、音效都只會在本機讀取，不會上載。</p>', '<h3>Block programming</h3><p>The toolbox on the left contains the official Alpha 1 App categories: Start, Actions, Control, Events, Show, Sensors and Math. Drag blocks into the workspace. Click dropdowns or values to edit them; servos, LED strips and scene lights open a settings dialog.</p><h3>Running a program</h3><p>Press the green <b>Run</b> button. Execution starts from the <b>when Run clicked</b> block in the Start category. <b>Go to start</b> restarts the program; <b>Stop movement</b> stops it immediately. The current block is highlighted and the Log tab lists every step.</p><h3>3D robot & sensor simulator</h3><p>The 3D stage shows servo poses, official .hts actions, turns, eye lights, LED strips, scene lights, sounds and emoji. Use the Sensors tab to change infrared distance, touch, phone tilt, gyroscope, acceleration, battery and voice input while a program is running; matching event branches are triggered automatically.</p><h3>Event branches</h3><p>Top-level condition blocks (when phone/tablet tilts, touch sensor, robot state, robot hears, obstacle ahead) are event handlers. While a program is running, a matching simulated sensor event interrupts the main program and runs that branch — matching the official app.</p><h3>Actions & sound</h3><p>Play-action blocks use the 253 actions (.hts) and music from the existing player. Walk blocks loop forward_slow & friends for the requested number of seconds. LED and scene light effects appear at the top-left of the stage. Sound effects use the app sound files and TTS uses the browser speech synthesizer.</p><h3>Save, import & export</h3><p><b>Save</b> stores the project in browser localStorage; <b>Projects</b> lets you open or delete saved projects. <b>Export</b> downloads Blockly XML (compatible with the official app XML); <b>Import</b> loads XML. The workspace is also auto-saved.</p><h3>Offline use</h3><p>When opened directly with <code>file://</code>, pick the whole <code>alpha1s_description</code> folder when asked. All models, actions and sounds are then read locally — nothing is uploaded.</p>']
  };
  // extra translations not in the compact table above
  var EXTRA = {
    s0: ['右肩前後', 'R shoulder pitch'],
    help_title_done: ['知道了', 'Got it'],
    project_name: ['專案名稱', 'Project name'],
    uname_default: ['未命名專案', 'Untitled project'],
    log_stop_block: ['■ 執行了「停止運動」，程式結束', '■ "Stop movement" executed — program stopped'],
    form_unit_deg: ['°', '°'],
    form_unit_ms: ['毫秒', 'ms'],
    tags: ['積木與 3D 模擬', 'Blocks & 3D simulation']
  };
  Object.keys(EXTRA).forEach(function (k) { if (!UI[k]) UI[k] = EXTRA[k]; });
  function T(key, fb) {
    var row = UI[key];
    if (row) return row[langIdx] !== undefined ? row[langIdx] : row[0];
    return fb !== undefined ? fb : key;
  }

  // action label lookup: key is act_ + spaces replaced by underscores
  var ACTION_MSG_KEY = {};
  ['Default', 'Move forward', 'Move back', 'Move Leftward', 'Move Rightward', 'Turn Left', 'Turn Right', 'Left punch', 'Right punch', 'Push-up', 'get up', 'Presentation', 'Presentation extended edition', 'stand up from the back', 'stand up from the front'].forEach(function (n) {
    var k = 'act_' + n.replace(/\s+/g, '_').replace(/-/g, '_');
    ACTION_MSG_KEY[n] = k;
    if (!UI[k]) UI[k] = [n, n];
  });
  function TA(name) { var k = ACTION_MSG_KEY[name]; return (k && UI[k]) ? T(k) : name; }

  // ---------------------------------------------------------------------
  //  Core Blockly setup
  // ---------------------------------------------------------------------
  function applyBlocklyLocale() {
    if (!window.Blockly) return;
    var core = Object.assign({}, L.core.en || {}, L.core[lang] || {});
    if (Blockly.Msg) Object.keys(Blockly.Msg).forEach(function (k) { delete Blockly.Msg[k]; });
    try { if (Blockly.setLocale) Blockly.setLocale(core); else Object.assign(Blockly.Msg, core); } catch (e) { console.warn('Blockly.setLocale failed', e); }
  }
  if (window.Blockly) {
    window.MSG = MSG;
    applyBlocklyLocale();
    A1BL.register(Blockly, MSG, lang, function (k, fb) { return T(k, fb); });
  } else {
    console.error('Blockly core did not load');
  }

  // ---------------------------------------------------------------------
  //  Small utilities
  // ---------------------------------------------------------------------
  var ABORT = {name: 'A1Abort'};
  var STOP_RUN = {name: 'A1Stop'};
  var BREAK_SIG = {name: 'A1Break'};
  var RESTART_SIG = {name: 'A1Restart'};
  function isAbort(e) { return e === ABORT || e === STOP_RUN || (e && (e.name === 'A1Abort' || e.name === 'AbortError')); }
  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }
  function truthy(v) { return !!v; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function nowStr() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function xmlTextToDom(text) {
    if (window.Blockly && Blockly.utils && Blockly.utils.xml && Blockly.utils.xml.textToDom) return Blockly.utils.xml.textToDom(text);
    return Blockly.Xml.textToDom(text);
  }
  function loadJSON(key, fb) { try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : fb; } catch (e) { return fb; } }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function loadStr(key, fb) { try { var s = localStorage.getItem(key); return s === null ? fb : s; } catch (e) { return fb; } }
  function saveStr(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }

  // ---------------------------------------------------------------------
  //  Theme & basic chrome
  // ---------------------------------------------------------------------
  var theme = loadStr('a1_blockly_theme', 'light') === 'dark' ? 'dark' : 'light';
  function applyStageTheme() {
    if (!robot.grid) return;
    robot.grid.material.color.setHex(theme === 'dark' ? 0x7a8a90 : 0x8a979d);
    robot.grid.material.opacity = theme === 'dark' ? 0.35 : 0.5;
  }
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    var b = $('#themeBtn'); if (b) b.textContent = theme === 'dark' ? '☀️' : '🌙';
    applyStageTheme();
  }
  function updateLangBtn() {
    var b = $('#langBtn'); if (b) b.textContent = lang === 'en' ? '中' : 'EN';
  }

  // ---------------------------------------------------------------------
  //  Offline file access (file://)
  // ---------------------------------------------------------------------
  var offline = location.protocol === 'file:';
  var pickedFiles = new Map();
  var offlineUrlCache = new Map();
  function localFile(u) {
    var k = u.indexOf('../') === 0 ? u.slice(3) : ('web/' + u.replace(/^\.\//, ''));
    var f = pickedFiles.get(k);
    if (!f) throw new Error(T('err_missing_file', 'Missing file: ') + k);
    return f;
  }
  function pickFolderOverlay() {
    return new Promise(function (resolve) {
      var ov = $('#pickOverlay');
      ov.classList.remove('hidden');
      var inp = $('#dirInput');
      inp.value = '';
      inp.onchange = function (e) {
        var list = e.target.files;
        var picked = new Map();
        for (var i = 0; i < list.length; i++) {
          var f = list[i];
          var m = (f.webkitRelativePath || '').match(/(?:^|\/)((?:urdf|meshes|mujoco|web)\/.*)$/);
          if (m) picked.set(m[1], f);
        }
        if (!picked.has('web/actions.json') || !picked.has('urdf/alpha1s.urdf')) {
          var pt = $('#pickText');
          if (pt) pt.innerHTML = esc(T('pick_bad')) + '<br><br>' + esc(T('pick_hint'));
          inp.value = '';
          return;
        }
        picked.forEach(function (f, k) { pickedFiles.set(k, f); });
        ov.classList.add('hidden');
        resolve();
      };
    });
  }
  async function get(u, type) {
    type = type || 'text';
    if (offline) {
      var f = localFile(u);
      if (type === 'json') return JSON.parse(await f.text());
      if (type === 'arrayBuffer') return await f.arrayBuffer();
      return await f.text();
    }
    var r = await fetch(u, {cache: 'no-cache'});
    if (!r.ok) throw new Error(u + ' HTTP ' + r.status);
    if (type === 'json') return r.json();
    if (type === 'arrayBuffer') return r.arrayBuffer();
    return r.text();
  }
  function resUrl(u) {
    if (!offline) return u;
    if (!offlineUrlCache.has(u)) offlineUrlCache.set(u, URL.createObjectURL(localFile(u)));
    return offlineUrlCache.get(u);
  }

  // ---------------------------------------------------------------------
  //  Modal & toast
  // ---------------------------------------------------------------------
  var modalOnOk = null;
  var btModal = {open: false, els: null};
  function openModal(opts) {
    var root = $('#modalRoot');
    var box = document.createElement('div');
    box.className = 'modal-box ' + (opts.className || '');
    var head = document.createElement('div'); head.className = 'modal-head';
    var h = document.createElement('h3'); h.textContent = opts.title || '';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'icon-btn'; x.textContent = '✕'; x.title = T('close'); x.onclick = closeModal;
    head.appendChild(h); head.appendChild(x);
    var body = document.createElement('div'); body.className = 'modal-body';
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    var foot = document.createElement('div'); foot.className = 'modal-foot';
    if (opts.cancelText !== null) {
      var cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn ghost'; cancel.textContent = opts.cancelText || T('cancel'); cancel.onclick = closeModal; foot.appendChild(cancel);
    }
    if (opts.okText !== null) {
      var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'btn primary'; ok.textContent = opts.okText || T('ok');
      ok.onclick = function () {
        if (!modalOnOk) { closeModal(); return; }
        var res;
        try { res = modalOnOk(); } catch (e) { console.error(e); toast(String(e && e.message || e), true); return; }
        if (res !== false) closeModal();
      };
      foot.appendChild(ok);
      box._okBtn = ok;
    }
    box.appendChild(head); box.appendChild(body); box.appendChild(foot);
    root.innerHTML = ''; root.appendChild(box); root.classList.remove('hidden');
    modalOnOk = opts.onOk || null;
    setTimeout(function () {
      var f = box.querySelector('.modal-body input, .modal-body select, .modal-body textarea') || box._okBtn || box.querySelector('button');
      if (!f) return;
      try { f.focus({preventScroll: true}); } catch (e) { try { f.focus(); } catch (e2) {} }
    }, 30);
  }
  function closeModal() { $('#modalRoot').classList.add('hidden'); $('#modalRoot').innerHTML = ''; modalOnOk = null; btModal.open = false; btModal.els = null; }

  // ---------------------------------------------------------------------
  //  Help tab (left toolbox category)
  // ---------------------------------------------------------------------
  function buildHelpContent() {
    var wrap = document.createElement('div');
    var top = document.createElement('div'); top.className = 'help-top';
    var demoBtn = document.createElement('button'); demoBtn.type = 'button'; demoBtn.className = 'btn primary'; demoBtn.textContent = T('help_load_demo');
    function loadDemo(xml) { hideHelpPanel(); resetWorkspace(xml); flushAutosave(); toast(T('demo_loaded')); openFirstToolboxCategorySoon(); }
    demoBtn.onclick = function () { loadDemo(demoXml()); };
    top.appendChild(demoBtn);
    var moreTitle = document.createElement('span'); moreTitle.className = 'help-demos-title'; moreTitle.textContent = T('help_demos_title');
    top.appendChild(moreTitle);
    var more = document.createElement('div'); more.className = 'help-demos';
    [[T('help_demo_remote'), remoteDemoXml], [T('help_demo_avoid'), avoidDemoXml], [T('help_demo_show'), showDemoXml]].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = d[0];
      b.onclick = function () { loadDemo(d[1]()); };
      more.appendChild(b);
    });
    top.appendChild(more);
    var hint = document.createElement('p'); hint.className = 'help-demos-hint'; hint.textContent = T('help_demo_hint');
    top.appendChild(hint);
    wrap.appendChild(top);
    var body = document.createElement('div'); body.className = 'help-body'; body.innerHTML = T('help_body');
    wrap.appendChild(body);
    return wrap;
  }
  function renderHelpPanel() {
    var panel = $('#helpPanel'); if (!panel) return;
    var ed = $('#editor'), tb = $('.blocklyToolbox');
    if (ed && tb) ed.style.setProperty('--toolbox-w', tb.offsetWidth + 'px');
    panel.innerHTML = '';
    panel.setAttribute('aria-label', T('help_title'));
    var inner = document.createElement('div'); inner.className = 'help-panel-inner';
    inner.appendChild(buildHelpContent());
    panel.appendChild(inner);
  }
  function showHelpPanel() {
    var panel = $('#helpPanel'); if (!panel) return;
    renderHelpPanel();
    panel.classList.remove('hidden');
  }
  function hideHelpPanel() {
    var panel = $('#helpPanel'); if (panel) panel.classList.add('hidden');
  }

  // ---------------------------------------------------------------------
  //  Bluetooth (official SPP protocol over Web Serial)
  // ---------------------------------------------------------------------
  var btControl = loadStr('a1_blockly_bt_control', '1') !== '0';
  function btReady() {
    return !!(btControl && window.A1BT && window.A1BT.isConnected && window.A1BT.isConnected());
  }
  function btErrorText(e) {
    var msg = e && e.message ? String(e.message) : String(e || '');
    var name = e && e.name ? String(e.name) : '';
    if (e && e.code === 'unsupported') return T('bt_unsupported');
    if (name === 'NotFoundError' || /no port selected|port selection/i.test(msg)) return T('bt_cancelled');
    if (/handshake/i.test(msg)) return T('bt_no_reply');
    if (/disconnect|closed|lost/i.test(msg)) return T('bt_lost');
    return msg || T('bt_lost');
  }
  function btInfoRows(info) {
    var rows = [];
    function row(label, value) {
      if (value === undefined || value === null || value === '') return;
      rows.push('<b>' + esc(label) + '</b><span>' + esc(String(value)) + '</span>');
    }
    row(T('bt_name'), info.name);
    row(T('bt_hardware'), info.hardware);
    row(T('bt_software'), info.software);
    if (info.battery !== null && info.battery !== undefined) row(T('bt_battery'), info.battery + '%' + (info.charging ? ' ⚡' : ''));
    row(T('bt_encoding'), info.encoding ? String(info.encoding).toUpperCase() : '');
    return rows.join('');
  }
  function updateBtUI() {
    var info = window.A1BT && window.A1BT.getInfo ? window.A1BT.getInfo() : {state: 'disconnected', supported: false};
    var btn = $('#btBtn');
    if (btn) {
      btn.classList.toggle('on', info.state === 'connected');
      btn.classList.toggle('busy', info.state === 'connecting');
      btn.title = info.state === 'connected' ? (T('bt') + ': ' + (info.name || '')) : T('bt');
    }
    if (!btModal.open || !btModal.els) return;
    var els = btModal.els;
    els.dot.className = 'bt-dot' + (info.state === 'connecting' ? ' connecting' : info.state === 'connected' ? ' connected' : '');
    els.status.textContent = info.state === 'connected'
      ? (T('bt_status_connected') + (info.name ? ' · ' + info.name : ''))
      : info.state === 'connecting' ? T('bt_status_connecting') : T('bt_status_disconnected');
    els.info.innerHTML = info.state === 'connected' ? btInfoRows(info) : '';
    els.info.classList.toggle('hidden', info.state !== 'connected');
    els.connect.disabled = info.state === 'connecting' || info.state === 'connected' || !info.supported;
    els.disconnect.disabled = info.state !== 'connected';
    if (els.home) els.home.disabled = info.state !== 'connected';
    els.stop.disabled = info.state !== 'connected';
    if (!info.supported) {
      els.msg.className = 'bt-msg error'; els.msg.textContent = T('bt_unsupported');
    } else if (info.state === 'connected') {
      els.msg.className = 'bt-msg'; els.msg.textContent = '';
    } else if (info.state === 'disconnected' && info.error) {
      els.msg.className = 'bt-msg error'; els.msg.textContent = btErrorText(info.error);
    }
  }
  function openBtModal() {
    var hasBT = !!(window.A1BT && window.A1BT.getInfo);
    var supported = !!(hasBT && window.A1BT.supported && window.A1BT.supported());
    var wrap = document.createElement('div'); wrap.className = 'bt-panel';
    var status = document.createElement('div'); status.className = 'bt-status';
    var dot = document.createElement('span'); dot.className = 'bt-dot';
    var statusText = document.createElement('span');
    status.appendChild(dot); status.appendChild(statusText);
    var infoEl = document.createElement('div'); infoEl.className = 'bt-info hidden';
    var note = document.createElement('p'); note.className = 'bt-note'; note.textContent = T('bt_help');
    var note2 = document.createElement('p'); note2.className = 'bt-note'; note2.textContent = T('bt_help_note');
    var actions = document.createElement('div'); actions.className = 'bt-actions';
    var connectBtn = document.createElement('button'); connectBtn.type = 'button'; connectBtn.className = 'btn primary'; connectBtn.textContent = T('bt_connect');
    var discBtn = document.createElement('button'); discBtn.type = 'button'; discBtn.className = 'btn'; discBtn.textContent = T('bt_disconnect');
    var homeBtn = document.createElement('button'); homeBtn.type = 'button'; homeBtn.className = 'btn'; homeBtn.textContent = T('bt_pose');
    var stopBtn = document.createElement('button'); stopBtn.type = 'button'; stopBtn.className = 'btn danger-outline'; stopBtn.textContent = T('bt_stop');
    actions.appendChild(connectBtn); actions.appendChild(discBtn); actions.appendChild(homeBtn); actions.appendChild(stopBtn);
    var chkLabel = document.createElement('label'); chkLabel.className = 'sim-check';
    var chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = btControl;
    chkLabel.appendChild(chk);
    chkLabel.appendChild(document.createTextNode(' ' + T('bt_control')));
    chk.onchange = function () { btControl = !!chk.checked; saveStr('a1_blockly_bt_control', btControl ? '1' : '0'); };
    var msg = document.createElement('div'); msg.className = 'bt-msg';
    wrap.appendChild(status); wrap.appendChild(infoEl); wrap.appendChild(note); wrap.appendChild(note2);
    wrap.appendChild(actions); wrap.appendChild(chkLabel); wrap.appendChild(msg);
    if (!hasBT) { msg.className = 'bt-msg error'; msg.textContent = T('bt_unsupported'); }

    btModal.open = true;
    btModal.els = {dot: dot, status: statusText, info: infoEl, connect: connectBtn, disconnect: discBtn, home: homeBtn, stop: stopBtn, msg: msg};

    connectBtn.onclick = async function () {
      if (!window.A1BT) return;
      msg.className = 'bt-msg'; msg.textContent = '';
      try {
        var inf = await window.A1BT.connect();
        toast(T('bt_connected_to').replace('%1', (inf && inf.name) || 'Alpha 1S'));
      } catch (e) {
        msg.className = 'bt-msg error'; msg.textContent = btErrorText(e);
      }
      updateBtUI();
    };
    discBtn.onclick = async function () {
      try { if (window.A1BT) await window.A1BT.disconnect(); } catch (e) {}
      msg.className = 'bt-msg'; msg.textContent = T('bt_disconnected');
      updateBtUI();
    };
    homeBtn.onclick = function () {
      if (!window.A1BT || !window.A1BT.isConnected || !window.A1BT.isConnected()) return;
      try { window.A1BT.sendFrame(INIT_POSE, 600, 600); } catch (e) {}
      if (!state.running) { robot.q = INIT_POSE.slice(); syncServoUI(); }
    };
    stopBtn.onclick = function () {
      if (window.A1BT && window.A1BT.isConnected && window.A1BT.isConnected()) {
        window.A1BT.stop();
        toast(T('bt_stop_sent'));
      }
    };

    openModal({title: T('bt_title'), body: wrap, okText: T('close'), cancelText: null});
    updateBtUI();
  }
  var lastBtState = 'disconnected';
  function initBluetoothHooks() {
    if (!window.A1BT) { updateBtUI(); return; }
    window.A1BT.on('info', updateBtUI);
    window.A1BT.on('battery', function (b) {
      if (b && typeof b.percent === 'number' && isFinite(b.percent)) {
        sim.battery = b.percent;
        syncSensorUI();
      }
    });
    window.A1BT.on('state', function (info) {
      updateBtUI();
      if (info.state === 'connected' && lastBtState !== 'connected') {
        log(T('bt_connected_to').replace('%1', info.name || 'Alpha 1S'), 'ok');
      } else if (info.state === 'disconnected' && lastBtState === 'connected' && info.error) {
        log(T('bt_lost'), 'warn');
        toast(T('bt_lost'), true);
      }
      lastBtState = info.state;
    });
    window.A1BT.on('action', function (ev) {
      if (ev && ev.name) log(ev.name, 'ok');
    });
    lastBtState = window.A1BT.getInfo().state;
    updateBtUI();
  }
  window.A1UI = {
    openModal: openModal,
    closeModal: closeModal
  };
  var toastTimer = 0;
  function toast(text, isErr) {
    var t = $('#toast'); t.textContent = text; t.className = 'show' + (isErr ? ' error' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = ''; }, 2400);
  }

  // ---------------------------------------------------------------------
  //  Global state
  // ---------------------------------------------------------------------
  var actions = [];
  var SOUND_ENTRIES = window.A1_DATA ? window.A1_DATA.SOUND_ENTRIES : [];
  var workspace = null;
  var suppressAutosave = false;
  var toolboxMode = loadStr('a1_blockly_mode', 'full') === 'standard' ? 'standard' : 'full';

  var state = {
    running: false, token: null, vars: {}, speed: 1, varsReset: 0,
    autoTrigger: true, postures: {}, actionCache: {},
    servoPower: {}, eye: {state: 'normal', color: 'white'},
    loadingXml: false
  };
  for (var i = 1; i <= 16; i++) state.servoPower[String(i)] = 'on';

  var sim = {
    ir: 35, battery: 85, touch: 0, touchId: '1', tilt: '',
    gyro: {front: 0, back: 0, left: 0, right: 0}, axes: {x: 0, y: 0, z: 0},
    accel: {forward: 0, after: 0, up: 0, down: 0, left: 0, right: 0},
    gSensor: 0, robotState: 'pick_up', robotCond: 'takeUp', fallDown: false, voice: ''
  };

  // ---------------------------------------------------------------------
  //  Log
  // ---------------------------------------------------------------------
  function log(text, kind) {
    var list = $('#logList');
    if (!list) return;
    var empty = list.querySelector('.log-empty'); if (empty) empty.remove();
    var row = document.createElement('div');
    row.className = 'log-row' + (kind ? ' ' + kind : '');
    row.innerHTML = '<span class="log-time">' + esc(nowStr()) + '</span><span class="log-msg">' + esc(text) + '</span>';
    list.appendChild(row);
    while (list.children.length > 250) list.removeChild(list.firstChild);
    list.scrollTop = list.scrollHeight;
  }
  function clearLog() { var list = $('#logList'); if (list) list.innerHTML = '<div class="log-empty">' + esc(T('log_empty')) + '</div>'; }

  // ---------------------------------------------------------------------
  //  3D stage
  // ---------------------------------------------------------------------
  var THREE = window.THREE;
  var V3 = THREE ? THREE.Vector3 : null;
  var Q4 = THREE ? THREE.Quaternion : null;
  var RAD = Math.PI / 180;
  var INIT_POSE = [90, 90, 90, 90, 90, 90, 90, 60, 76, 110, 90, 90, 120, 104, 70, 90];
  var robot = {
    ready: false, error: false, joints: [], links: {}, q: INIT_POSE.slice(), yaw: 0,
    renderer: null, scene: null, camera: null, controls: null, root: null, meshesLoaded: false, grid: null
  };
  var stageUi = {bubbleTimer: 0};
  var btStreamLast = 0;
  function btStreamPose(force, moveMs, totalMs) {
    if (!btReady()) return;
    var now = Date.now();
    if (!force && now - btStreamLast < 50) return;
    btStreamLast = now;
    var mv = moveMs === undefined ? 60 : moveMs;
    var tt = totalMs === undefined ? mv : totalMs;
    try { window.A1BT.sendFrame(robot.q, mv, tt); } catch (e) {}
  }

  function initScene() {
    if (!THREE) { stageMessage(T('stage_error')); return; }
    var host = $('#stage');
    robot.scene = new THREE.Scene();
    robot.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 30);
    robot.camera.up.set(0, 0, 1);
    robot.camera.position.set(1.15, 0.55, 0.48);
    robot.renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
    robot.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.insertBefore(robot.renderer.domElement, host.firstChild);
    robot.controls = new THREE.OrbitControls(robot.camera, robot.renderer.domElement);
    robot.controls.target.set(0, 0, 0.24);
    robot.controls.enableDamping = true; robot.controls.dampingFactor = 0.08;
    robot.controls.update();
    robot.scene.add(new THREE.HemisphereLight(0xffffff, 0x556066, 0.95));
    var sun = new THREE.DirectionalLight(0xffffff, 0.55); sun.position.set(2, 1, 3); robot.scene.add(sun);
    var grid = new THREE.GridHelper(2.2, 22, 0x7a8a90, 0x7a8a90);
    grid.rotation.x = Math.PI / 2; grid.material.opacity = 0.35; grid.material.transparent = true; robot.grid = grid; applyStageTheme(); robot.scene.add(grid);
    robot.root = new THREE.Group(); robot.scene.add(robot.root);
    var resize = function () {
      var w = host.clientWidth || 360, h = host.clientHeight || 260;
      robot.renderer.setSize(w, h); robot.camera.aspect = w / Math.max(1, h); robot.camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(host);
    resize();
    robot.renderer.setAnimationLoop(renderFrame);
    // load in background
    loadRobot().catch(function (e) { robot.error = true; stageMessage(T('stage_error')); console.warn('3D model load failed:', e); });
  }

  function stageMessage(text) {
    var el = $('#stageMsg'); if (!el) return;
    if (text) { el.textContent = text; el.classList.remove('hidden'); } else el.classList.add('hidden');
  }

  async function robotMesh(name) {
    var res = await Promise.all([get('../meshes/visual/' + name + '.obj'), get('../meshes/visual/' + name + '.mtl')]);
    var obj = res[0], mtl = res[1];
    var col = {}, v = [], vn = [], parts = {}, norm = {}, cur;
    var ml = mtl.split('\n');
    for (var mi = 0; mi < ml.length; mi++) {
      var ma = ml[mi].split(' ');
      if (ma[0] === 'newmtl') cur = ma[1];
      else if (ma[0] === 'Kd') col[cur] = [Number(ma[1]), Number(ma[2]), Number(ma[3])];
    }
    var ol = obj.split('\n');
    for (var li = 0; li < ol.length; li++) {
      var a = ol[li].split(' ');
      var tag = a[0];
      if (tag === 'v') v.push([Number(a[1]), Number(a[2]), Number(a[3])]);
      else if (tag === 'vn') vn.push([Number(a[1]), Number(a[2]), Number(a[3])]);
      else if (tag === 'usemtl') cur = a[1];
      else if (tag === 'f') {
        var pp = parts[cur] || (parts[cur] = []), nn = norm[cur] || (norm[cur] = []);
        for (var k = 1; k < 4; k++) {
          var tok = a[k]; if (!tok) continue;
          var s1 = tok.indexOf('/'), s2 = tok.indexOf('/', s1 + 1);
          var vi = +tok.slice(0, s1 === -1 ? undefined : s1);
          var ni = s2 !== -1 ? +tok.slice(s2 + 1) : 0;
          var p = v[vi - 1] || [0, 0, 0], n = vn[(ni || 1) - 1] || [0, 0, 1];
          pp.push(p[0], p[1], p[2]); nn.push(n[0], n[1], n[2]);
        }
      }
    }
    var g = new THREE.Group();
    Object.keys(parts).forEach(function (key) {
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(parts[key], 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm[key], 3));
      var c = col[key] || [0.8, 0.8, 0.8];
      var mat = new THREE.MeshStandardMaterial({color: new THREE.Color(c[0], c[1], c[2]), roughness: 0.6, side: THREE.DoubleSide});
      g.add(new THREE.Mesh(geo, mat));
    });
    return g;
  }

  async function loadRobot() {
    stageMessage(T('stage_loading'));
    var servo = await get('servo.json', 'json');
    var doc = new DOMParser().parseFromString(await get('../urdf/alpha1s.urdf'), 'text/xml');
    var jl = doc.querySelectorAll('robot>joint[type=revolute]');
    var joints = [];
    for (var i = 0; i < jl.length; i++) {
      var j = jl[i];
      var pos = j.querySelector('origin').getAttribute('xyz').split(/\s+/).map(Number);
      var axis = j.querySelector('axis').getAttribute('xyz').split(/\s+/).map(Number);
      joints.push({name: j.getAttribute('name'), parent: j.querySelector('parent').getAttribute('link'), child: j.querySelector('child').getAttribute('link'),
        pos: new V3(pos[0], pos[1], pos[2]), axis: new V3(axis[0], axis[1], axis[2]), off: servo[i].off, min: servo[i].min, max: servo[i].max});
    }
    var names = ['base_link'].concat(joints.map(function (j) { return j.child; }));
    var groups = await Promise.all(names.map(function (n) { return robotMesh(n); }));
    names.forEach(function (n, idx) { robot.links[n] = groups[idx]; robot.root.add(groups[idx]); });
    robot.joints = joints;
    robot.ready = true;
    stageMessage('');
    // load servo ranges into UI
    joints.forEach(function (j, idx) {
      var inp = document.getElementById('sv' + idx); if (inp) { inp.min = j.min; inp.max = j.max; inp.value = clamp(robot.q[idx], j.min, j.max); }
    });
    syncServoUI();
  }

  function applyKinematic() {
    if (!robot.ready) return;
    var b = robot.links.base_link;
    b.position.set(0, 0, 0); b.quaternion.identity();
    robot.joints.forEach(function (j, idx) {
      var p = robot.links[j.parent], c = robot.links[j.child];
      c.position.copy(j.pos).applyQuaternion(p.quaternion).add(p.position);
      c.quaternion.setFromAxisAngle(j.axis, (robot.q[idx] + j.off) * RAD).premultiply(p.quaternion);
    });
    var low = Infinity, v = new V3();
    ['r_ankle_roll_link', 'l_ankle_roll_link'].forEach(function (n) {
      var g = robot.links[n]; if (!g) return;
      g.children.forEach(function (m) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        var bb = m.geometry.boundingBox;
        for (var k = 0; k < 8; k++) {
          v.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyQuaternion(g.quaternion).add(g.position);
          low = Math.min(low, v.z);
        }
      });
    });
    if (isFinite(low)) {
      robot.root.position.z = -low;
    }
    robot.root.rotation.z = robot.yaw * RAD;
  }

  function renderFrame() {
    applyKinematic();
    if (robot.controls) robot.controls.update();
    if (robot.renderer) robot.renderer.render(robot.scene, robot.camera);
  }

  function resetPose() {
    if (state.running) return;
    robot.q = INIT_POSE.slice(); robot.yaw = 0;
    if (robot.joints.length) robot.joints.forEach(function (j, idx) { robot.q[idx] = clamp(INIT_POSE[idx], j.min, j.max); });
    robot.root.rotation.z = 0;
    syncServoUI();
    btStreamPose(true, 300, 300);
  }
  function resetView() {
    if (!robot.camera) return;
    robot.camera.position.set(1.15, 0.55, 0.48);
    robot.controls.target.set(0, 0, 0.24);
    robot.controls.update();
  }

  function syncServoUI() {
    for (var i = 0; i < 16; i++) {
      var inp = document.getElementById('sv' + i), out = document.getElementById('svo' + i);
      if (inp && !inp._dragging) inp.value = clamp(robot.q[i], +inp.min || 0, +inp.max || 180);
      if (out) out.textContent = Math.round(robot.q[i]) + '°';
    }
  }

  // stage hardware preview ------------------------------------------------
  function setEyeVisual(stateKey, colorKey) {
    var hex = A1BL.EYE_HEX[colorKey] || '#ffffff';
    var wrap = $('#eyeWrap'); if (!wrap) return;
    wrap.className = 'eyes ' + (stateKey || 'normal') + ' c-' + (colorKey || 'white');
    $$('.eye', wrap).forEach(function (e) { e.style.background = hex; e.style.color = hex; e.style.boxShadow = '0 0 12px ' + hex; });
    state.eye = {state: stateKey || 'normal', color: colorKey || 'white'};
  }
  function setLedStrips(lightsArray) {
    var host = $('#ledStrips'); if (!host) return;
    $$('.led-strip', host).forEach(function (strip, idx) {
      var lights = lightsArray && lightsArray[idx] && lightsArray[idx].lights ? lightsArray[idx].lights : null;
      $$('.led-dot', strip).forEach(function (dot, j) {
        dot.style.background = lights ? (lights[j] || '#000') : '#26343a';
        dot.style.boxShadow = lights ? '0 0 6px ' + (lights[j] || '#000') : 'none';
      });
    });
  }
  function clearLedStrips() { setLedStrips(null); }
  function buildStageHardware() {
    var host = $('#ledStrips');
    var html = '';
    for (var i = 0; i < 4; i++) {
      html += '<div class="led-strip" title="LED ' + (i + 1) + '">';
      for (var j = 0; j < 8; j++) html += '<span class="led-dot"></span>';
      html += '</div>';
    }
    host.innerHTML = html;
    setEyeVisual('normal', 'white');
  }
  function showBubble(icon, text, ms) {
    var b = $('#bubble');
    b.innerHTML = '<span class="bub-icon">' + esc(icon || '') + '</span><span class="bub-text">' + esc(text || '') + '</span>';
    b.classList.add('show');
    clearTimeout(stageUi.bubbleTimer);
    stageUi.bubbleTimer = setTimeout(function () { b.classList.remove('show'); }, ms || 1600);
  }
  function setStageBadge(text) {
    var e = $('#stageBadge'); if (!e) return;
    if (text) { e.textContent = text; e.classList.add('show'); } else e.classList.remove('show');
  }

  // ---------------------------------------------------------------------
  //  Cancellable runtime primitives
  // ---------------------------------------------------------------------
  function createToken() {
    return {active: true, cleanups: new Set()};
  }
  function deactivateToken(token) {
    if (!token || !token.active) return;
    token.active = false;
    var fns = Array.from(token.cleanups);
    token.cleanups.clear();
    fns.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function checkToken(token) { if (!token.active) throw ABORT; }
  function wait(ms, token) {
    return new Promise(function (resolve, reject) {
      if (token && !token.active) { reject(ABORT); return; }
      var done = false, id = 0;
      function finish(err) {
        if (done) return; done = true;
        clearTimeout(id);
        if (token) token.cleanups.delete(cancel);
        if (err) reject(err); else resolve();
      }
      function cancel() { finish(ABORT); }
      id = setTimeout(function () { finish(); }, Math.max(0, toNum(ms)));
      if (token) token.cleanups.add(cancel);
    });
  }
  function scaled(ms) { return Math.max(0, ms / (state.speed || 1)); }
  function yieldUI(token) { return wait(0, token); }

  var activeAudioStops = new Set();
  function audioUrl(path) { return resUrl(path); }
  function stopAllSounds() {
    Array.from(activeAudioStops).forEach(function (fn) { try { fn(); } catch (e) {} });
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function playAudioFile(path, token, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (token && !token.active) { resolve(false); return; }
      var audio;
      try { audio = new Audio(audioUrl(path)); } catch (e) { resolve(false); return; }
      if (opts.rate) { try { audio.playbackRate = opts.rate; } catch (e) {} }
      if (opts.volume !== undefined) { try { audio.volume = opts.volume; } catch (e) {} }
      var done = false, safety = 0;
      var cancel = function () {
        if (done) return; done = true;
        clearTimeout(safety); cleanup();
        try { audio.pause(); } catch (e) {}
        resolve(false);
      };
      var finish = function (ended) {
        if (done) return; done = true;
        clearTimeout(safety); cleanup();
        audio.onended = audio.onerror = null;
        if (!ended) { try { audio.pause(); } catch (e) {} }
        resolve(ended);
      };
      var cleanup = function () {
        activeAudioStops.delete(cancel);
        if (token) token.cleanups.delete(cancel);
      };
      activeAudioStops.add(cancel);
      if (token) token.cleanups.add(cancel);
      audio.onended = function () { finish(true); };
      audio.onerror = function () { finish(false); };
      safety = setTimeout(function () { finish(false); }, opts.maxMs || 60000);
      try {
        var p = audio.play();
        if (p && p.catch) p.catch(function () { finish(false); });
      } catch (e) { finish(false); }
    });
  }
  function playAudioBackground(path, token, loop) {
    if (token && !token.active) return null;
    var audio;
    try { audio = new Audio(audioUrl(path)); } catch (e) { return null; }
    audio.loop = !!loop;
    try { audio.playbackRate = state.speed || 1; } catch (e) {}
    var stop = function () { try { audio.pause(); } catch (e) {} activeAudioStops.delete(stop); if (token) token.cleanups.delete(stop); };
    activeAudioStops.add(stop);
    if (token) token.cleanups.add(stop);
    audio.onended = function () { activeAudioStops.delete(stop); if (token) token.cleanups.delete(stop); };
    try { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    return {audio: audio, stop: stop};
  }
  function speakTTS(text, token) {
    text = String(text || '').trim();
    if (!text) return Promise.resolve();
    return new Promise(function (resolve) {
      checkToken(token);
      var done = false, safety = 0;
      var cleanup = function () { clearTimeout(safety); activeAudioStops.delete(cancel); if (token) token.cleanups.delete(cancel); };
      var finish = function () { if (done) return; done = true; cleanup(); resolve(); };
      var cancel = function () { if (done) return; done = true; cleanup(); try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {} resolve(); };
      activeAudioStops.add(cancel);
      if (token) token.cleanups.add(cancel);
      var est = clamp(text.length * (lang === 'en' ? 85 : 180) + 700, 900, 15000);
      safety = setTimeout(function () { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {} finish(); }, est);
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        setTimeout(finish, Math.min(est, 1400)); return;
      }
      try {
        var u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'en' ? 'en-US' : 'zh-HK';
        u.rate = 1; u.pitch = 1;
        u.onend = finish; u.onerror = finish;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) { setTimeout(finish, 800); }
    });
  }

  // ---------------------------------------------------------------------
  //  Action playback
  // ---------------------------------------------------------------------
  function parseHts(buf, name) {
    var d = new Uint8Array(buf), v = new DataView(buf), out = [];
    if (/\.hts$/i.test(name)) {
      for (var i = 0; i + 33 <= d.length; i += 33) {
        if (d[i] !== 0xfb || d[i + 1] !== 0xbf || d[i + 2] !== 1) continue;
        var angles = Array.from(d.subarray(i + 8, i + 24), function (x) { return Math.min(180, x); });
        var run = d[i + 28] * 20;
        out.push(angles.concat([run, Math.max(run, ((d[i + 29] << 8) | d[i + 30]) * 20)]));
      }
    }
    return out;
  }
  async function framesForAction(a) {
    if (!a) return [];
    if (state.actionCache[a.file]) return state.actionCache[a.file];
    var buf = await get('actions/' + a.file, 'arrayBuffer');
    var frames = parseHts(buf, a.file);
    state.actionCache[a.file] = frames;
    return frames;
  }
  function poseAtTime(frames, ms, fromPose) {
    if (!frames || !frames.length) return (fromPose || robot.q).slice();
    var prev = fromPose || frames[0];
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (ms < f[17]) {
        var k = f[16] > 0 ? Math.min(1, ms / f[16]) : 1;
        return f.slice(0, 16).map(function (a, idx) { return prev[idx] + (a - prev[idx]) * k; });
      }
      ms -= f[17]; prev = f;
    }
    return prev.slice(0, 16);
  }
  function findAction(name) {
    var clean = String(name || '').replace(/^[@#%]/, '').split(',')[0].trim();
    if (!clean) return null;
    var list = actions;
    var low = clean.toLowerCase();
    var hit = list.find(function (a) { return (a.name || '').toLowerCase() === low; });
    if (hit) return hit;
    hit = list.find(function (a) { return (a.name || '').toLowerCase().replace(/\s*\((alpha 1 app|tpl|1p)\)\s*$/, '') === low; });
    if (hit) return hit;
    hit = list.find(function (a) { return (a.name || '').toLowerCase().replace(/\s+/g, '_') === low.replace(/\s+/g, '_'); });
    return hit || null;
  }

  async function animatePoseTo(target, ms, token) {
    var from = robot.q.slice();
    var dur = scaled(Math.max(0, ms));
    if (dur <= 0) { for (var i = 0; i < 16; i++) if (target[i] !== undefined) robot.q[i] = target[i]; syncServoUI(); btStreamPose(true, 100, 100); return; }
    var t0 = performance.now();
    while (true) {
      checkToken(token);
      var k = Math.min(1, (performance.now() - t0) / dur);
      var ease = k < 0.5 ? 2 * k * k : -1 + (4 - 2 * k) * k;
      for (var j = 0; j < 16; j++) if (target[j] !== undefined) robot.q[j] = from[j] + (target[j] - from[j]) * ease;
      syncServoUI();
      btStreamPose(false, 60, 60);
      if (k >= 1) break;
      await wait(16, token);
    }
    btStreamPose(true, 60, 60);
  }

  async function playFrames(frames, token, opts) {
    opts = opts || {};
    if (!frames || !frames.length) return;
    var total = frames.reduce(function (s, f) { return s + f[17]; }, 0);
    if (!total) return;
    var startPose = robot.q.slice();
    var loop = !!opts.loop;
    var durationMs = loop ? (opts.durationMs || total) : total;
    var musicStopped = false;
    var music = null;
    if (opts.music) {
      music = playAudioBackground(opts.music, token, false);
    }
    var t0 = performance.now();
    var lastPose = startPose.slice();
    while (true) {
      checkToken(token);
      var elapsed = (performance.now() - t0) * (state.speed || 1);
      if (elapsed >= durationMs) {
        if (loop) robot.q = (frames[frames.length - 1] || frames[0]).slice(0, 16); else robot.q = poseAtTime(frames, total, startPose);
        syncServoUI();
        btStreamPose(true, 60, 60);
        break;
      }
      var ms = loop ? (elapsed % total) : elapsed;
      var fromPose = startPose;
      if (loop) {
        // start each loop from the end pose of the previous loop for smooth chaining
        var cycle = Math.floor(elapsed / total);
        fromPose = cycle === 0 ? startPose : (frames[frames.length - 1] || frames[0]).slice(0, 16);
      }
      robot.q = poseAtTime(frames, ms, fromPose);
      syncServoUI();
      btStreamPose(false, 60, 60);
      await wait(16, token);
    }
    if (music && !loop) { /* let music finish naturally if it is shorter; otherwise stop it */ }
  }

  async function playNamedAction(name, token) {
    var a = findAction(name);
    if (!a) { log(T('err_no_action').replace('%1', name), 'warn'); await wait(260, token); return; }
    log(T('log_action').replace('%1', a.name));
    setStageBadge('▶ ' + a.name);
    try {
      var frames = await framesForAction(a);
      if (!frames.length) { log('(' + a.file + ' 冇有效動作格)', 'warn'); await wait(300, token); return; }
      var bg = null;
      if (a.music) bg = playAudioBackground('music/' + a.music, token, false);
      await playFrames(frames, token, {loop: false});
    } finally {
      setStageBadge('');
    }
  }

  async function playWalk(direction, speed, seconds, token) {
    var name = direction + '_' + speed;
    var a = findAction(name);
    if (!a) { log(T('err_no_action').replace('%1', name), 'warn'); await wait(scaled(seconds * 1000), token); return; }
    log(T('log_walk').replace('%1', direction).replace('%2', speed).replace('%3', seconds));
    setStageBadge('🚶 ' + name + ' ' + seconds + 's');
    try {
      var frames = await framesForAction(a);
      if (!frames.length) { await wait(scaled(seconds * 1000), token); return; }
      await playFrames(frames, token, {loop: true, durationMs: seconds * 1000});
    } finally { setStageBadge(''); }
  }

  async function animateYaw(delta, token) {
    var from = robot.yaw, to = robot.yaw + delta;
    var dur = scaled(Math.max(280, Math.abs(delta) * 6));
    var t0 = performance.now();
    while (true) {
      checkToken(token);
      var k = Math.min(1, (performance.now() - t0) / dur);
      var ease = k < 0.5 ? 2 * k * k : -1 + (4 - 2 * k) * k;
      robot.yaw = from + (to - from) * ease;
      robot.root.rotation.z = robot.yaw * RAD;
      if (k >= 1) break;
      await wait(16, token);
    }
  }

  // ---------------------------------------------------------------------
  //  Sound / light effects
  // ---------------------------------------------------------------------
  function basename(p) { return String(p || '').split(/[\\/]/).pop(); }
  function findSoundByJson(v) {
    var o = null;
    try { o = typeof v === 'string' ? JSON.parse(v) : v; } catch (e) {}
    if (!o || typeof o !== 'object') return null;
    var key = o.key || o.filename || o.file;
    if (!key) return null;
    var k = basename(key);
    var entries = SOUND_ENTRIES;
    var hit = entries.find(function (e) { return e.key === key && e.type === o.type; });
    if (!hit) hit = entries.find(function (e) { return e.key === key || e.key === k || basename(e.key) === k; });
    return hit || null;
  }
  function soundLabel(e) { return e ? M(e.msg, e.key) : ''; }

  function showSoundBubble(icon, e) {
    showBubble(icon, soundLabel(e), 1700);
  }

  async function runSoundEffect(raw, count, opts, token) {
    opts = opts || {};
    var e = findSoundByJson(raw);
    var n = Math.max(0, Math.floor(toNum(count)));
    if (!e || n <= 0) return;
    log(T('log_sound').replace('%1', soundLabel(e)).replace('%2', n));
    var loop = async function () {
      for (var i = 0; i < n; i++) {
        checkToken(token);
        showSoundBubble(opts.icon || '🔊', e);
        await playAudioFile(e.file, token);
      }
    };
    if (opts.background) { loop().catch(function () {}); return; }
    await loop();
  }

  async function playTune(notes, token) {
    var text = String(notes || 'C5').trim();
    var tokens = text.split(/[\s,]+/).filter(Boolean);
    if (tokens.length === 1 && tokens[0].length > 3) {
      var m = tokens[0].match(/[A-G][#b]?\d/g); if (m) tokens = m;
    }
    if (!tokens.length) tokens = ['C5'];
    log(T('log_tune').replace('%1', tokens.join(' ')));
    showBubble('🎵', tokens.join(' '), 1600);
    var tuneFiles = {'C5': 1, 'D5': 1, 'E5': 1, 'F5': 1, 'G5': 1, 'A5': 1, 'B5': 1, 'C6': 1};
    for (var i = 0; i < tokens.length; i++) {
      checkToken(token);
      var n = tokens[i].toUpperCase();
      if (tuneFiles[n]) {
        await playAudioFile('blockly/sfx/tune/' + n + '.wav', token, {maxMs: 8000});
      } else {
        await beep(n, token);
      }
      await wait(20, token);
    }
  }
  function beep(note, token) {
    return wait(Math.max(120, scaled(320)), token).then(function () {
      var noteMap = {C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11};
      var m = /^([A-G]#?)(\d)$/.exec(note); if (!m) return;
      var midi = 12 * (+m[2] + 1) + noteMap[m[1]];
      var hz = 440 * Math.pow(2, (midi - 69) / 12);
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        var ctx = new AC(); var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = hz; gain.gain.value = 0.15;
        osc.connect(gain); gain.connect(ctx.destination); osc.start();
        setTimeout(function () { try { osc.stop(); ctx.close(); } catch (e) {} }, 260);
      } catch (e) {}
    });
  }

  async function runSceneLight(raw, count, token) {
    var arr = A1_DATA.normalizeScene(raw).slice();
    var n = Math.max(0, Math.floor(toNum(count)));
    if (n <= 0) return;
    log(T('log_scene').replace('%1', arr.map(function (it) { return M(A1BL.LED_EMOTION_KEYS[it.emotionIndex]); }).join(' / ')).replace('%2', n));
    showBubble('💡', M(A1BL.LED_EMOTION_KEYS[arr[0].emotionIndex]), 1200);
    var palette = ['#2dc6ec', '#ff4d6d', '#ffd166', '#4ade80', '#a78bfa', '#fb923c'];
    for (var c = 0; c < n; c++) {
      for (var step = 0; step < 6; step++) {
        checkToken(token);
        var lights = arr.map(function (it, idx) {
          var colors = [];
          for (var j = 0; j < 8; j++) colors.push(palette[(it.emotionIndex + step + j + idx) % palette.length]);
          return {id: it.id, lights: colors};
        });
        setLedStrips(lights);
        await wait(scaled(95), token);
      }
    }
    clearLedStrips();
  }

  async function runLedBlock(raw, timeMs, token) {
    var o = A1_DATA.normalizeLed(raw);
    log(T('log_led').replace('%1', Math.round(toNum(timeMs))));
    setLedStrips(o.lightArray);
    showBubble('💡', T('log_led').split('%1')[0].trim(), 1200);
    await wait(scaled(Math.max(0, toNum(timeMs))), token);
    clearLedStrips();
  }

  async function runEyeLight(stateKey, colorKey, timeSec, alongWith, token) {
    stateKey = String(stateKey || 'normal').toLowerCase();
    colorKey = String(colorKey || 'white').toLowerCase();
    if (!A1BL.EYE_HEX[colorKey]) {
      var cmap = {'#ff0000': 'red', '#ff7f00': 'orange', '#ffff00': 'yellow', '#00ff00': 'green', '#00ffff': 'cyan', '#0000ff': 'blue', '#8b00ff': 'purple', '#ffffff': 'white'};
      colorKey = cmap[colorKey] || 'white';
    }
    log(T('log_eye').replace('%1', M(({normal: 'id_normally_on', fast: 'id_fast_on', slow: 'id_slow_on', off: 'id_off_on'})[stateKey] || 'id_normally_on')).replace('%2', T('color_' + colorKey)));
    setEyeVisual(stateKey, colorKey);
    showBubble('👁️', T('color_' + colorKey), 1000);
    if (btReady()) {
      var modeMap = {normal: 1, fast: 2, slow: 3, off: 4};
      var hx = A1BL.EYE_HEX[colorKey] || '#FFFFFF';
      var rr = parseInt(hx.slice(1, 3), 16) || 0, gg = parseInt(hx.slice(3, 5), 16) || 0, bb = parseInt(hx.slice(5, 7), 16) || 0;
      var tbyte = Math.max(0, Math.min(255, Math.round(toNum(timeSec))));
      try { window.A1BT.setLed(modeMap[stateKey] || 1, rr, gg, bb, tbyte); } catch (e) {}
    }
    if (alongWith !== 'on' && toNum(timeSec) > 0) await wait(scaled(toNum(timeSec) * 1000), token);
  }

  // ---------------------------------------------------------------------
  //  Simulated sensors / expressions
  // ---------------------------------------------------------------------
  function opCompare(a, op, b) {
    a = toNum(a); b = toNum(b);
    switch (op) {
      case 'GT': case '>': return a > b;
      case 'LT': case '<': return a < b;
      case 'EQ': case '=': return Math.abs(a - b) < 1e-9;
      case 'NEQ': case '!=': case '≠': return Math.abs(a - b) >= 1e-9;
      case 'GTE': case '>=': return a >= b;
      case 'LTE': case '<=': return a <= b;
      default: return false;
    }
  }
  function touchLabelToNum(v) {
    var s = String(v === undefined ? '' : v).trim();
    if (/^[0-3]$/.test(s)) return parseInt(s, 10);
    var map = {release: 0, click: 1, db_click: 2, press_hold: 3};
    return map[s] !== undefined ? map[s] : 0;
  }
  function normTilt(v) {
    v = String(v || '').trim().toLowerCase();
    var alias = {left: 'left', right: 'right', up: 'up', down: 'down', swing: 'swing'};
    if (alias[v]) return alias[v];
    var all = ['zh-hant', 'en'];
    for (var i = 0; i < all.length; i++) {
      var m = L.msg[all[i]] || {};
      var keys = ['tilt_left', 'tilt_right', 'tilt_up', 'tilt_down', 'tilt_swing'];
      var vals = ['left', 'right', 'up', 'down', 'swing'];
      for (var j = 0; j < keys.length; j++) if (m[keys[j]] && String(m[keys[j]]).trim() === String(v)) return vals[j];
    }
    return v;
  }
  function robotStateKeyFromField(v) {
    var s = String(v || '').trim();
    if (BL_ROBOT_STATES.indexOf(s) >= 0) return s;
    var all = ['zh-hant', 'en'];
    for (var i = 0; i < all.length; i++) {
      var m = L.msg[all[i]] || {};
      var keys = ['id_pick_up', 'id_gravity_forward', 'id_gravity_after', 'id_strike_front', 'id_strike_after'];
      for (var j = 0; j < keys.length; j++) if (m[keys[j]] && String(m[keys[j]]).trim() === s) return BL_ROBOT_STATES[j];
    }
    return s;
  }
  var BL_ROBOT_STATES = ['pick_up', 'gravity_forward', 'gravity_after', 'strike_front', 'strike_after'];
  var ROBOT_COND_FROM_STATE = {takeUp: 'pick_up', putDown: 'pick_up', hitFront: 'strike_front', hitBack: 'strike_after',
    hitLeft: 'strike_front', hitRight: 'strike_after', turnForward: 'gravity_forward', turnBack: 'gravity_after', turnLeft: 'gravity_forward', turnRight: 'gravity_after'};

  async function evalExpr(block, token) {
    if (!block) return undefined;
    checkToken(token);
    var f = function (name) { return block.getFieldValue(name); };
    switch (block.type) {
      case 'custom_math_num': return toNum(f('NUM'));
      case 'custom_math_variables_get': { var vn = f('VAR') || Blockly.Msg.VARIABLES_DEFAULT_NAME || 'item'; return state.vars[vn] !== undefined ? state.vars[vn] : 0; }
      case 'custom_math_add_minus': {
        var a = toNum(await evalInput(block, 'FIRST_EXPRESSION', token, 0));
        var b = toNum(await evalInput(block, 'SECOND_EXPRESSION', token, 0));
        switch (f('OPERATOR')) { case 'ADD': return a + b; case 'MINUS': return a - b; case 'MULTIPLY': return a * b; case 'DIVIDE': return b === 0 ? 0 : a / b; default: return 0; }
      }
      case 'custom_math_random_int': {
        var lo = toNum(await evalInput(block, 'FROM', token, 0)), hi = toNum(await evalInput(block, 'TO', token, 0));
        if (lo > hi) { var t = lo; lo = hi; hi = t; }
        return Math.floor(Math.random() * (hi - lo + 1) + lo);
      }
      case 'custom_math_constrain': {
        var val = toNum(await evalInput(block, 'VALUE', token, 0));
        var low = toNum(await evalInput(block, 'LOW', token, 0)), high = toNum(await evalInput(block, 'HIGH', token, 0));
        return Math.min(Math.max(val, low), high);
      }
      case 'custom_math_logic_compare': {
        var A = await evalInput(block, 'A', token, 0), B = await evalInput(block, 'B', token, 0);
        var op = f('OP');
        if (op === 'EQ') return A == B;
        if (op === 'NEQ') return A != B;
        return opCompare(A, op, B);
      }
      case 'custom_math_logic_and': {
        var op2 = f('OP') === 'AND' ? 'AND' : 'OR';
        var hasA = !!block.getInputTargetBlock('A'), hasB = !!block.getInputTargetBlock('B');
        var def = op2 === 'AND';
        var va = hasA ? truthy(await evalInput(block, 'A', token, false)) : def;
        var vb = hasB ? truthy(await evalInput(block, 'B', token, false)) : def;
        return op2 === 'AND' ? (va && vb) : (va || vb);
      }
      case 'custom_math_logic_not': {
        var has = !!block.getInputTargetBlock('CUSTOM_MATH_LOGIC_NOT');
        var nv = has ? await evalInput(block, 'CUSTOM_MATH_LOGIC_NOT', token, true) : true;
        return !truthy(nv);
      }
      case 'event_mainboard_power': return sim.battery < 10;
      case 'event_infrared_sensor': return opCompare(sim.ir, f('OP'), f('DISTANCE'));
      case 'event_touch_sensor': {
        var sid = String(f('SENSOR_ID') || '1');
        if (/^\d+$/.test(sid) && sid !== String(sim.touchId)) return false;
        return touchLabelToNum(f('STATUS')) === toNum(sim.touch);
      }
      case 'event_gyroscope': {
        var tk = normGyroKey(f('TILT'));
        return opCompare(sim.gyro[tk], f('OP'), f('Angle'));
      }
      case 'event_phone_pad_tilt': return normTilt(f('TILT_TYPE')) === sim.tilt;
      case 'event_robot_fall_down': return !!sim.fallDown;
      case 'event_robot_state': return robotStateKeyFromField(f('State')) === sim.robotState;
      case 'event_robot_accelerated_speed': {
        var ak = normAccelKey(f('AddSpeed'));
        return opCompare(sim.accel[ak], f('OP'), await evalInput(block, 'value_input', token, 0));
      }
      case 'Infrared_sensor_events': return opCompare(sim.ir, f('INFRARED_SENSOR'), f('Distances'));
      case 'accelerated_speed_events': {
        var gop = f('INFRARED_SENSOR'), gv = toNum(f('Distances')), gs = toNum(sim.gSensor);
        if (gop === 'greater') return gs > gv; if (gop === 'less') return gs < gv; if (gop === 'equal') return Math.abs(gs - gv) < 1e-9; if (gop === 'noEqual') return Math.abs(gs - gv) >= 1e-9;
        return false;
      }
      case 'offline_commands_events': return normVoice(f('offlineEvent')) === normVoice(sim.voice);
      case 'sensor_infrared_sensor_distance': return toNum(sim.ir);
      case 'sensor_gyroscope_angle': return toNum(sim.gyro[normGyroKey(f('Angle'))]);
      case 'sensor_addSpeed': return toNum(sim.accel[normAccelKey(f('addspeed') || f('AddSpeed'))]);
      case 'sensor_touch_sensor_status': {
        var tsid = String(f('SENSOR_ID') || '1'); if (/^\d+$/.test(tsid) && tsid !== String(sim.touchId)) return 0;
        return toNum(sim.touch);
      }
      case 'sensor_gyroscope_sensor_angle': {
        var ax = String(f('AXIE') || 'x').toLowerCase();
        if (ax === 'x' || ax === 'x_axie') ax = 'x'; else if (ax === 'y' || ax === 'y_axie') ax = 'y'; else if (ax === 'z' || ax === 'z_axie') ax = 'z';
        return toNum(sim.axes[ax]);
      }
      case 'sensor_servo_angle': {
        var idx = parseInt(f('SENSOR_ID'), 10) - 1;
        return (idx >= 0 && idx < 16) ? Math.round(robot.q[idx]) : 0;
      }
      default: return 0;
    }
  }
  function normGyroKey(v) {
    v = String(v || '').trim().toLowerCase();
    var keys = ['front', 'back', 'left', 'right'];
    if (keys.indexOf(v) >= 0) return v;
    var all = ['zh-hant', 'en'], mk = ['id_before_angle', 'id_after_angle', 'id_left_angle', 'id_right_angle'];
    for (var i = 0; i < all.length; i++) {
      var m = L.msg[all[i]] || {};
      for (var j = 0; j < mk.length; j++) if (m[mk[j]] && String(m[mk[j]]).trim() === String(v)) return keys[j];
    }
    if (v === '前倾角' || v === '前傾角') return 'front';
    if (v === '后倾角' || v === '後傾角') return 'back';
    if (v === '左倾角' || v === '左傾角') return 'left';
    if (v === '右倾角' || v === '右傾角') return 'right';
    return 'front';
  }
  function normAccelKey(v) {
    v = String(v || '').trim().toLowerCase();
    var keys = ['forward', 'after', 'up', 'down', 'left', 'right'];
    if (keys.indexOf(v) >= 0) return v;
    var all = ['zh-hant', 'en'], mk = ['id_forward', 'id_after', 'id_up', 'id_down', 'id_left', 'id_right'];
    for (var i = 0; i < all.length; i++) {
      var m = L.msg[all[i]] || {};
      for (var j = 0; j < mk.length; j++) if (m[mk[j]] && String(m[mk[j]]).trim() === String(v)) return keys[j];
    }
    return 'forward';
  }
  function normVoice(v) { return String(v === undefined || v === null ? '' : v).trim().toLowerCase(); }
  function normRobotCond(v) {
    v = String(v || '').trim();
    var keys = ['takeUp', 'putDown', 'hitFront', 'hitBack', 'hitLeft', 'hitRight', 'turnForward', 'turnBack', 'turnLeft', 'turnRight'];
    if (keys.indexOf(v) >= 0) return v;
    var mk = ['tilt_takeUp', 'tilt_putDown', 'tilt_hitFront', 'tilt_hitBack', 'tilt_hitLeft', 'tilt_hitRight', 'tilt_turnForward', 'tilt_turnBack', 'tilt_turnLeft', 'tilt_turnRight'];
    var all = ['zh-hant', 'en'];
    for (var i = 0; i < all.length; i++) {
      var m = L.msg[all[i]] || {};
      for (var j = 0; j < mk.length; j++) if (m[mk[j]] && String(m[mk[j]]).trim() === v) return keys[j];
    }
    return v;
  }

  async function evalInput(block, name, token, def) {
    var target = block.getInputTargetBlock(name);
    if (!target) return def;
    var v = await evalExpr(target, token);
    return v === undefined ? def : v;
  }

  // ---------------------------------------------------------------------
  //  Interpreter statements
  // ---------------------------------------------------------------------
  function parseServoAngles(str) {
    var out = [];
    String(str || '').split(',').forEach(function (p) {
      var q = p.split(':');
      if (q.length === 2 && /^\d+$/.test(q[0].trim())) {
        var id = parseInt(q[0], 10); var v = q[1].trim();
        if (id >= 1 && id <= 16) {
          if (state.vars[v] !== undefined) v = state.vars[v];
          var n = parseFloat(v);
          if (isFinite(n)) out.push({idx: id - 1, angle: clamp(n, 0, 180), id: id});
        }
      }
    });
    return out;
  }

  function parseServoGroupJson(raw, fallback) {
    try { var o = JSON.parse(raw); return Array.isArray(o) ? o : fallback; } catch (e) { return fallback; }
  }

  function highlightBlock(block) {
    try {
      if (workspace) workspace.highlightBlock(block ? block.id : null);
    } catch (e) {}
  }

  async function dispense(event, token) {
    // placeholder to keep dispatch readable
  }

  async function execBlock(block, token, ctl) {
    var f = function (name) { return block.getFieldValue(name); };
    var type = block.type;
    switch (type) {
      // control ----------------------------------------------------------
      case 'custom_control_if':
        if (truthy(await evalInput(block, 'CUSTOM_CONTROL_IF', token, false))) {
          return await execChain(block.getInputTargetBlock('CUSTOM_CONTROL_DO0'), token, ctl);
        }
        return undefined;
      case 'custom_control_if_else':
        if (truthy(await evalInput(block, 'CUSTOM_CONTROL_IF', token, false))) {
          return await execChain(block.getInputTargetBlock('CUSTOM_CONTROL_DO0'), token, ctl);
        }
        return await execChain(block.getInputTargetBlock('CUSTOM_CONTROL_DO1'), token, ctl);
      case 'custom_control_wait_for':
        while (!truthy(await evalInput(block, 'CUSTOM_CONTROL_WAIT_FOR', token, false))) { await wait(40, token); }
        return undefined;
      case 'custom_control_while_do':
        while (truthy(await evalInput(block, 'BOOL', token, false))) {
          var r1 = await execChain(block.getInputTargetBlock('DO'), token, ctl);
          if (r1 === BREAK_SIG) break;
          await yieldUI(token);
        }
        return undefined;
      case 'custom_control_repeat_while_until': {
        var until = f('MODE') === 'UNTIL';
        while (true) {
          var c = truthy(await evalInput(block, 'BOOL', token, false));
          if (until ? c : !c) break;
          var r2 = await execChain(block.getInputTargetBlock('DO'), token, ctl);
          if (r2 === BREAK_SIG) break;
          await yieldUI(token);
        }
        return undefined;
      }
      case 'custom_control_do_while': {
        while (true) {
          var r3 = await execChain(block.getInputTargetBlock('DO'), token, ctl);
          if (r3 === BREAK_SIG) break;
          var done = truthy(await evalInput(block, 'BOOL', token, false));
          if (done) break;
          await yieldUI(token);
        }
        return undefined;
      }
      case 'custom_control_repeat_times': {
        var times = Math.max(0, Math.floor(toNum(await evalInput(block, 'CUSTOM_CONTROL_REPEAT_TIMES', token, 0))));
        if (times > 0) log(T('log_repeat').replace('%1', times));
        for (var ri = 0; ri < times; ri++) {
          checkToken(token);
          var r4 = await execChain(block.getInputTargetBlock('CUSTOM_CONTROL_DO0'), token, ctl);
          if (r4 === BREAK_SIG) break;
          await yieldUI(token);
        }
        return undefined;
      }
      case 'custom_control_repeat_infinite_times': {
        var guard = 0;
        while (token.active) {
          var r5 = await execChain(block.getInputTargetBlock('CUSTOM_CONTROL_DO0'), token, ctl);
          if (r5 === BREAK_SIG) break;
          await yieldUI(token);
          guard++;
        }
        return undefined;
      }
      case 'custom_control_wait_seconds': {
        var ms = toNum(await evalInput(block, 'CUSTOM_CONTROL_WAIT_SECONDS', token, 0));
        log(T('log_wait').replace('%1', Math.round(ms)));
        if (ms > 0) await wait(scaled(ms), token);
        return undefined;
      }
      case 'custom_control_break':
        return BREAK_SIG;
      case 'program_goto_start':
        return RESTART_SIG;

      // movement / actions ----------------------------------------------
      case 'movement_servo_change_angle_single': {
        var sid = parseInt(f('SERVO_ID'), 10) - 1;
        var angle = toNum(await evalInput(block, 'ANGLE', token, 0));
        var time = toNum(f('TIME'));
        if (sid >= 0 && sid < 16) {
          angle = clamp(angle, 0, 180);
          log(T('log_servo').replace('%1', sid + 1).replace('%2', Math.round(angle)).replace('%3', Math.round(time)));
          var target = {}; target[sid] = angle;
          await animatePoseTo(target, time, token);
        }
        return undefined;
      }
      case 'movement_servo_change_angle_multi': {
        var time2 = toNum(f('TIME'));
        var list = parseServoAngles(f('servoGroup'));
        if (list.length) {
          log(T('log_servos').replace('%1', list.map(function (s) { return (s.idx + 1) + ':' + Math.round(s.angle) + '°'; }).join(', ')).replace('%2', Math.round(time2)));
          var tgt = {}; list.forEach(function (s) { tgt[s.idx] = s.angle; });
          await animatePoseTo(tgt, time2, token);
        }
        return undefined;
      }
      case 'movement_servo_rotate_circle': {
        var arr = parseServoGroupJson(f('servoGroup'), []);
        if (arr.length) {
          log(T('log_rotate').replace('%1', arr.map(function (o) { return '#' + o.servoId + (o.direction === '2' ? ' ↺' : (o.direction === '3' ? ' ■' : ' ↻')) + o.speed; }).join(', ')));
          var tg = {};
          arr.forEach(function (o) {
            if (String(o.direction) === '3') return;
            var idx = parseInt(o.servoId, 10) - 1; if (idx < 0 || idx > 15) return;
            var dir = String(o.direction) === '2' ? -1 : 1;
            var cur = robot.q[idx];
            var next = cur + dir * 75; if (next > 180 || next < 0) next = cur - dir * 75;
            tg[idx] = clamp(next, 0, 180);
          });
          if (Object.keys(tg).length) await animatePoseTo(tg, 900, token); else await wait(120, token);
        }
        return undefined;
      }
      case 'movement_servo_power_control': {
        var pa = parseServoGroupJson(f('servoGroup'), []);
        var offs = [];
        pa.forEach(function (o) { state.servoPower[String(o.servoId)] = (o.power === 'off') ? 'off' : 'on'; if (o.power === 'off') offs.push(o.servoId); });
        updateServoPowerUI();
        log(T('log_power').replace('%1', offs.length ? offs.map(function (x) { return '#' + x; }).join(', ') + ' ' + M('id_unlock') : M('id_all') + ':' + M('id_lock')));
        if (btReady() && offs.length) {
          offs.forEach(function (id) { try { window.A1BT.servoOff(id); } catch (e) {} });
        }
        await wait(80, token);
        return undefined;
      }
      case 'movement_servo_status_read': {
        var pname = String(f('servoPosture') || '').trim();
        var rawGroup = String(f('servoGroup') || '').trim();
        var pt = toNum(f('TIME')) || 1000;
        log(T('log_posture').replace('%1', pname || M('movement_gesture')));
        var stored = state.postures[pname];
        if (rawGroup && rawGroup.charAt(0) === '[') {
          try {
            var pg = JSON.parse(rawGroup);
            if (Array.isArray(pg) && pg.length) {
              var targets = {};
              pg.forEach(function (o) { var idx = parseInt(o.servo, 10) - 1; if (idx >= 0 && idx < 16) targets[idx] = clamp(toNum(o.degree), 0, 180); });
              await animatePoseTo(targets, pt, token);
              return undefined;
            }
          } catch (e) {}
        }
        if (stored) await animatePoseTo(stored, pt, token);
        else { state.postures[pname || ('pose' + Object.keys(state.postures).length)] = robot.q.slice(); await wait(100, token); }
        return undefined;
      }
      case 'built_action_list':
        await playNamedAction(f('MODE'), token);
        return undefined;
      case 'built_action_status_read': {
        var data = null;
        try { data = JSON.parse(f('Effect')); } catch (e) {}
        var key = (data && data.key) || 'forward_slow_speed';
        var pair = A1BL.WALK_NAMES[key] || ['forward', 'slow'];
        var sec = Math.max(0, toNum(f('TIME')));
        await playWalk(pair[0], pair[1], sec, token);
        return undefined;
      }
      case 'stop_programm_move':
        log(T('log_stop_block'), 'warn');
        stopRun(false);
        throw STOP_RUN;
      case 'movement_turn_left':
      case 'movement_turn_right': {
        var ang = toNum(f('Angle')) || 45;
        var left = type === 'movement_turn_left';
        log(T('log_turn').replace('%1', T(left ? 'turn_left' : 'turn_right')).replace('%2', ang));
        setStageBadge((left ? '↺ ' : '↻ ') + T(left ? 'turn_left' : 'turn_right') + ' ' + ang + '°');
        try { await animateYaw(left ? ang : -ang, token); } finally { setStageBadge(''); }
        return undefined;
      }
      case 'statement_action_go_forward':
      case 'statement_action_go_left':
      case 'statement_action_go_right':
        log('測試動作：' + type.replace('statement_action_', ''));
        showBubble('🤖', type.replace('statement_action_', ''), 900);
        await wait(350, token);
        return undefined;

      // variables --------------------------------------------------------
      case 'custom_math_variables_set': {
        var vn = f('VAR') || Blockly.Msg.VARIABLES_DEFAULT_NAME || 'item';
        var vv = toNum(await evalInput(block, 'VALUE', token, 0));
        state.vars[vn] = vv;
        log(T('log_setvar').replace('%1', vn).replace('%2', vv));
        await yieldUI(token);
        return undefined;
      }
      case 'custom_math_variable_change': {
        var vn2 = f('VAR') || Blockly.Msg.VARIABLES_DEFAULT_NAME || 'item';
        var dv = toNum(await evalInput(block, 'value_input', token, 0));
        var cur = toNum(state.vars[vn2]);
        var sign = f('OP') === 'MINUS' ? -1 : 1;
        state.vars[vn2] = cur + sign * dv;
        log(T('log_changevar').replace('%1', vn2).replace('%2', f('OP') === 'MINUS' ? '−' : '+').replace('%3', dv) + ' → ' + state.vars[vn2]);
        await yieldUI(token);
        return undefined;
      }

      // show -------------------------------------------------------------
      case 'id_show_play_effects': {
        var c = Math.floor(toNum(await evalInput(block, 'value_input', token, 0)));
        await runSoundEffect(f('Effect'), c, {icon: '😀'}, token);
        return undefined;
      }
      case 'id_show_emoji': {
        var c2 = Math.floor(toNum(await evalInput(block, 'value_input', token, 0)));
        var along = f('alongWith') === 'on';
        await runSoundEffect(f('Effect'), c2, {icon: '🔊', background: along}, token);
        return undefined;
      }
      case 'id_show_play_tune':
        await playTune(f('Tune'), token);
        return undefined;
      case 'id_show_scenelight': {
        var c3 = Math.floor(toNum(await evalInput(block, 'value_input', token, 0)));
        await runSceneLight(f('Emotion') || f('Effect'), c3, token);
        return undefined;
      }
      case 'id_show_led': {
        var lt = toNum(await evalInput(block, 'value_input', token, 0));
        await runLedBlock(f('Light'), lt, token);
        return undefined;
      }
      case 'id_show_eyelight':
        await runEyeLight(f('settingEyeLight'), f('settingColor'), toNum(f('TIME')), f('alongWith'), token);
        return undefined;
      case 'id_show_TTS': {
        var tts = String(f('settingTTSVoice') || '');
        var hidden = String(f('HiddenTTS') || '');
        if (hidden) {
          try { var hj = JSON.parse(hidden); if (hj.cutStr || hj.text) { if (!tts || tts === T('tts_default')) tts = hj.cutStr || hj.text; } } catch (e) {}
        }
        if (!tts) tts = T('tts_default');
        log(T('log_tts').replace('%1', tts));
        showBubble('💬', tts, 2200);
        await speakTTS(tts, token);
        return undefined;
      }
      case 'id_show_stopVoice':
        log(T('log_voice_stop'));
        stopAllSounds();
        showBubble('🔇', T('log_voice_stop'), 1000);
        await wait(60, token);
        return undefined;
      case 'id_show_playAudio': {
        var e = findSoundByJson(f('Audio'));
        if (e) {
          log(T('log_sound').replace('%1', soundLabel(e)).replace('%2', 1));
          showSoundBubble('🎵', e);
          await playAudioFile(e.file, token);
        }
        return undefined;
      }

      // sensors statement ------------------------------------------------
      case 'sensor_set_gyrocope_to_zero':
        sim.gyro = {front: 0, back: 0, left: 0, right: 0}; sim.axes = {x: 0, y: 0, z: 0};
        syncSensorUI();
        log(T('log_sensorzero'));
        await wait(40, token);
        return undefined;

      // handler blocks encountered directly: just skip
      case 'program_start':
      case 'program_goto_condition':
      case 'program_goto_phone_condition':
      case 'program_goto_touch_condition':
      case 'Infrared_sensor_condition':
      case 'program_goto_robot_condition':
      case 'robot_speed_add':
      case 'Offline_voice_commands':
      case 'direction_phone_condition':
      case 'direction_robot_condition':
        return undefined;
      default:
        log('（未支援的積木：' + type + '）', 'warn');
        await yieldUI(token);
        return undefined;
    }
  }

  async function execChain(block, token, ctl) {
    var cur = block;
    while (cur && token.active) {
      checkToken(token);
      highlightBlock(cur);
      var res = await execBlock(cur, token, ctl);
      if (res === BREAK_SIG || res === RESTART_SIG) return res;
      cur = cur.getNextBlock();
    }
    return undefined;
  }

  // ---------------------------------------------------------------------
  //  Run / stop
  // ---------------------------------------------------------------------
  function setRunUI(running) {
    state.running = running;
    var runBtn = $('#runBtn'), runFab = $('#runFab'), stopBtn = $('#stopBtn'), chip = $('#statusChip');
    if (runBtn) { runBtn.textContent = running ? '■ ' + T('stop') : '▶ ' + T('run'); runBtn.className = 'btn ' + (running ? 'danger' : 'primary'); }
    if (runFab) { runFab.innerHTML = running ? '<span>■</span> ' + esc(T('stop')) : '<span>▶</span> ' + esc(T('run')); runFab.className = 'run-fab' + (running ? ' stop' : ''); }
    if (stopBtn) stopBtn.disabled = !running;
    if (chip) { chip.textContent = running ? T('running') : T('ready'); chip.className = 'chip ' + (running ? 'on' : ''); }
    $$('#tab-servos input[type=range]').forEach(function (inp) { inp.disabled = running; });
    var rp = $('#resetPose'); if (rp) rp.disabled = running;
  }

  function findMainStart() {
    if (!workspace) return null;
    return workspace.getTopBlocks(false).find(function (b) { return b.type === 'program_start'; }) || null;
  }

  function stopRun(manual) {
    var t = state.token;
    state.token = null;
    deactivateToken(t);
    setRunUI(false);
    highlightBlock(null);
    setStageBadge('');
    if (window.A1BT && window.A1BT.isConnected && window.A1BT.isConnected()) {
      try { window.A1BT.stop(); } catch (e) {}
    }
    if (manual) { log(T('log_stop'), 'warn'); toast(T('stopping')); }
  }

  function beginRun(entryBlock, opts) {
    opts = opts || {};
    if (state.token) deactivateToken(state.token);
    var token = createToken();
    state.token = token;
    stopAllSounds();
    if (opts.resetVars) state.vars = {};
    setRunUI(true);
    var ctl = {rootBlock: opts.rootBlock || null, mainEntry: opts.mainEntry || entryBlock};
    log(opts.label || T('log_start'), 'run');
    (async function () {
      try {
        var curEntry = entryBlock;
        var lastRestartLog = 0;
        while (true) {
          if (!curEntry) break;
          var res = await execChain(curEntry, token, ctl);
          if (res === RESTART_SIG) {
            checkToken(token);
            var main = findMainStart();
            if (!main) { log(T('err_no_start'), 'error'); break; }
            state.vars = {};
            ctl.rootBlock = main;
            curEntry = main.getNextBlock();
            if (Date.now() - lastRestartLog > 800) { lastRestartLog = Date.now(); log(T('log_restart'), 'run'); }
            await wait(60, token);
            continue;
          }
          break;
        }
        if (token.active) log(T('finished'), 'ok');
      } catch (e) {
        if (e === STOP_RUN || e === ABORT || isAbort(e) || !token.active) { /* stopped */ }
        else { console.error(e); log((e && e.message || String(e)), 'error'); }
      } finally {
        highlightBlock(null);
        if (state.token === token) {
          state.token = null;
          setRunUI(false);
          setStageBadge('');
        }
      }
    })();
  }

  function runMain() {
    if (state.running) { stopRun(true); return; }
    var start = findMainStart();
    if (!start) { toast(T('err_no_start'), true); log(T('err_no_start'), 'error'); return; }
    beginRun(start.getNextBlock(), {rootBlock: start, label: T('log_start'), resetVars: true});
  }

  // ---------------------------------------------------------------------
  //  Event branches (top-level condition blocks)
  // ---------------------------------------------------------------------
  function handlerMatches(h, kind, data) {
    var f = function (n) { return h.getFieldValue(n); };
    var t = h.type;
    if (kind === 'phone') {
      if (t === 'program_goto_phone_condition' || t === 'direction_phone_condition') return normTilt(f('TILT_TYPE') || f('VALUE')) === data;
      if (t === 'program_goto_condition' && String(f('SENSOR')) === 'phone') return normTilt(f('VALUE')) === data;
      return false;
    }
    if (kind === 'touch') {
      var sid = String(f('SENSOR_ID') || '');
      if (sid && /^\d+$/.test(sid) && sid !== String(data.id)) return false;
      if (t === 'program_goto_touch_condition') return touchLabelToNum(f('STATUS') || f('VALUE')) === toNum(data.status);
      if (t === 'program_goto_condition' && String(f('SENSOR')) === 'Touch') {
        var v = f('VALUE'); var n = /^\d+$/.test(String(v).trim()) ? parseInt(v, 10) : touchLabelToNum(v);
        return opCompare(toNum(data.status), f('OP'), n);
      }
      return false;
    }
    if (kind === 'infrared') {
      if (t === 'Infrared_sensor_condition') return toNum(data.distance) <= toNum(f('VALUE') || 30);
      if (t === 'program_goto_condition' && String(f('SENSOR')) === 'Infrared') return opCompare(toNum(data.distance), f('OP'), f('VALUE'));
      return false;
    }
    if (kind === 'robot') {
      if (t === 'program_goto_robot_condition' || t === 'direction_robot_condition') return normRobotCond(f('TILT_TYPE') || f('VALUE')) === data;
      if (t === 'program_goto_condition' && String(f('SENSOR')) === 'robot') return normRobotCond(f('VALUE')) === data;
      return false;
    }
    if (kind === 'addSpeed') {
      if (t === 'robot_speed_add') return opCompare(toNum(data), f('OP') || f('INFRARED_SENSOR') || 'GT', f('VALUE') || '1');
      return false;
    }
    if (kind === 'voice') {
      if (t === 'Offline_voice_commands') return normVoice(f('offlineEvent') || f('VALUE')) === normVoice(data);
      if (t === 'program_goto_condition' && String(f('SENSOR')) === 'speech') return normVoice(f('VALUE')) === normVoice(data);
      return false;
    }
    return false;
  }

  function fireEvent(kind, data) {
    if (!workspace) return;
    if (!state.running) return;
    if (!state.autoTrigger) return;
    var handlers = workspace.getTopBlocks(false).filter(function (b) { return HANDLER_TYPES.indexOf(b.type) >= 0; });
    for (var i = 0; i < handlers.length; i++) {
      var h = handlers[i];
      if (handlerMatches(h, kind, data)) {
        var label = T('log_handler').replace('%1', handlerLabel(h));
        beginRun(h.getNextBlock(), {rootBlock: h, label: label, mainEntry: h.getNextBlock(), resetVars: false});
        return true;
      }
    }
    return false;
  }
  var HANDLER_TYPES = ['program_goto_phone_condition', 'direction_phone_condition', 'program_goto_touch_condition',
    'Infrared_sensor_condition', 'program_goto_robot_condition', 'direction_robot_condition', 'robot_speed_add',
    'Offline_voice_commands', 'program_goto_condition'];
  function handlerLabel(h) {
    var f = function (n) { return h.getFieldValue(n); };
    switch (h.type) {
      case 'program_goto_phone_condition': case 'direction_phone_condition': return M('phone_pad') + ' ' + M('tilt_' + normTilt(f('TILT_TYPE') || f('VALUE')));
      case 'program_goto_touch_condition': return M('touch_sensor') + ' ID-' + f('SENSOR_ID') + ' ' + M(({0: 'release', 1: 'click', 2: 'db_click', 3: 'press_hold'})[touchLabelToNum(f('STATUS'))]);
      case 'Infrared_sensor_condition': return M('Infrared_sensor');
      case 'program_goto_robot_condition': case 'direction_robot_condition': { var k = normRobotCond(f('TILT_TYPE') || f('VALUE')); return M('robot_state') + ' ' + M('tilt_' + k); }
      case 'robot_speed_add': return M('robot_speed_add');
      case 'Offline_voice_commands': return M('robot_hear') + ' ' + (f('offlineEvent') || f('VALUE'));
      default: return h.type;
    }
  }

  // ---------------------------------------------------------------------
  //  Blockly workspace / projects / XML
  // ---------------------------------------------------------------------
  var DEFAULT_XML = '<xml xmlns="http://www.w3.org/1999/xhtml"><block type="program_start" id="a1start" deletable="false" x="60" y="45"></block></xml>';
  var xmlEsc = esc;

  function defaultXml() { return DEFAULT_XML; }

  function initBlockly() {
    var toolbox = A1BL.buildToolbox(toolboxMode, MSG, lang, function (k, fb) { return T(k, fb); });
    workspace = Blockly.inject('blocklyDiv', {
      toolbox: toolbox,
      media: 'blockly/media/',
      trashcan: true,
      sounds: true,
      scrollbars: true,
      zoom: {controls: true, wheel: true, startScale: 0.78, maxScale: 1.6, minScale: 0.4},
      grid: {spacing: 24, length: 3, colour: '#9aa7ac', snap: false},
      move: {scrollbars: true, drag: true, wheel: false}
    });
    Blockly.svgResize(workspace);
    workspace.registerToolboxCategoryCallback('A1_HELP', function () { return []; });
    workspace.addChangeListener(function (ev) {
      if (!ev || ev.type !== ((Blockly.Events && Blockly.Events.TOOLBOX_ITEM_SELECT) || 'toolbox_item_select')) return;
      var id = ev.newItem || '';
      if (!id) return;
      if (id === 'a1_help' || id === T('help')) showHelpPanel(); else hideHelpPanel();
    });
    workspace.addChangeListener(function (ev) {
      if (state.loadingXml || suppressAutosave) return;
      if (ev && (ev.type === 'ui' || ev.isUiEvent)) return;
      scheduleAutosave();
    });
    window.addEventListener('resize', function () { if (workspace) Blockly.svgResize(workspace); });
    // open the first toolbox category so the flyout is immediately usable
    openFirstToolboxCategorySoon();
  }

  function openFirstToolboxCategorySoon() {
    setTimeout(function () {
      if (!workspace) return;
      try {
        var tb = workspace.getToolbox && workspace.getToolbox();
        var items = tb && tb.getToolboxItems ? tb.getToolboxItems() : [];
        var first = items.filter(function (it) { return it && (typeof it.isSelectable === 'function' ? it.isSelectable() : true); })[0] || items[0];
        if (tb && first && tb.setSelectedItem) tb.setSelectedItem(first);
      } catch (e) {}
    }, 60);
  }
  function selectHelpCategorySoon() {
    setTimeout(function () {
      if (!workspace) return;
      try {
        var tb = workspace.getToolbox && workspace.getToolbox();
        var items = tb && tb.getToolboxItems ? tb.getToolboxItems() : [];
        var help = items.filter(function (it) { return it && typeof it.getName === 'function' && it.getName() === T('help'); })[0];
        if (tb && help && tb.setSelectedItem) tb.setSelectedItem(help);
      } catch (e) {}
    }, 60);
  }

  function workspaceXml() {
    if (!workspace) return defaultXml();
    try {
      var dom = Blockly.Xml.workspaceToDom(workspace);
      return Blockly.Xml.domToText(dom);
    } catch (e) { console.error(e); return defaultXml(); }
  }

  function loadXml(xmlText, opts) {
    if (!workspace) return false;
    opts = opts || {};
    if (state.token || state.running) stopRun(false);
    // Validate the XML before touching the current workspace so a bad import
    // never destroys the user's existing program.
    var probe;
    try { probe = new DOMParser().parseFromString(String(xmlText || ''), 'text/xml'); } catch (e) { probe = null; }
    if (!probe || (probe.getElementsByTagName && probe.getElementsByTagName('parsererror').length) || !probe.documentElement || String(probe.documentElement.nodeName).toLowerCase() !== 'xml') {
      if (!opts.silent) toast(T('err_invalid_xml'), true);
      return false;
    }
    var normalized = A1BL.preprocessXml(String(xmlText || ''));
    var dom;
    try { dom = xmlTextToDom(normalized); } catch (e) { console.error('XML parse error', e); if (!opts.silent) toast(T('import_err'), true); return false; }
    if (!dom || String(dom.tagName).toLowerCase() !== 'xml') { if (!opts.silent) toast(T('err_invalid_xml'), true); return false; }
    var backup = workspaceXml();
    state.loadingXml = true;
    try {
      workspace.clear();
      Blockly.Xml.domToWorkspace(dom, workspace);
      if (!workspace.getTopBlocks(false).some(function (b) { return b.type === 'program_start'; })) {
        var sb = workspace.newBlock('program_start');
        sb.initSvg(); sb.render();
        try { sb.moveBy(50, 40); } catch (e) {}
      }
      workspace.clearUndo();
      setTimeout(function () { state.loadingXml = false; }, 20);
      return true;
    } catch (e) {
      console.error('loadXml failed', e);
      // try to restore what was there before
      try {
        var bdom = xmlTextToDom(backup);
        workspace.clear();
        Blockly.Xml.domToWorkspace(bdom, workspace);
      } catch (e2) {}
      state.loadingXml = false;
      if (!opts.silent) toast(T('import_err') + ': ' + (e.message || e), true);
      return false;
    }
  }

  function resetWorkspace(xml) {
    if (state.token || state.running) stopRun(false);
    state.vars = {}; stopAllSounds(); clearLedStrips(); setEyeVisual('normal', 'white'); resetPose(); clearLog();
    loadXml(xml || defaultXml(), {silent: true});
    centerWorkspaceSoon();
  }
  function centerWorkspaceSoon() {
    setTimeout(function () {
      if (!workspace) return;
      try { Blockly.svgResize(workspace); } catch (e) {}
      try { if (workspace.scrollCenter) workspace.scrollCenter(); } catch (e) {}
    }, 120);
  }

  // projects ---------------------------------------------------------------
  function getProjects() {
    var p = loadJSON('a1_blockly_projects', {});
    return (p && typeof p === 'object' && !Array.isArray(p)) ? p : {};
  }
  function saveProjects(p) { saveJSON('a1_blockly_projects', p); }
  function currentName() { var inp = $('#projName'); return (inp ? inp.value : '').trim(); }
  function flushAutosave() {
    if (state.loadingXml) return;
    saveJSON('a1_blockly_autosave', {name: currentName() || T('uname_default'), xml: workspaceXml(), updated: Date.now(), mode: toolboxMode});
  }
  var autosaveTimer = 0;
  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(flushAutosave, 450);
  }
  function saveProject() {
    var name = currentName();
    if (!name) { toast(T('save_empty'), true); return false; }
    var p = getProjects();
    p[name] = {xml: workspaceXml(), updated: Date.now()};
    saveProjects(p);
    saveStr('a1_blockly_current', name);
    flushAutosave();
    toast(T('saved'));
    return true;
  }
  function openProject(name) {
    var p = getProjects();
    if (!p[name]) return;
    $('#projName').value = name;
    saveStr('a1_blockly_current', name);
    clearLog();
    loadXml(p[name].xml, {silent: true});
    centerWorkspaceSoon();
    toast(T('load_proj') + '：' + name);
    flushAutosave();
  }
  function showProjectsModal() {
    var body = document.createElement('div'); body.className = 'project-list';
    function render() {
      var p = getProjects();
      var names = Object.keys(p).sort(function (a, b) { return (p[b].updated || 0) - (p[a].updated || 0); });
      body.innerHTML = '';
      if (!names.length) { body.innerHTML = '<p class="empty-note">' + esc(T('no_projects')) + '</p>'; return; }
      names.forEach(function (name) {
        var row = document.createElement('div'); row.className = 'project-row';
        var info = document.createElement('div'); info.className = 'project-info';
        var b = document.createElement('b'); b.textContent = name;
        var sm = document.createElement('small'); sm.textContent = (p[name].updated ? new Date(p[name].updated).toLocaleString() : '');
        info.appendChild(b); info.appendChild(sm);
        var open = document.createElement('button'); open.type = 'button'; open.className = 'btn small primary'; open.textContent = T('open');
        open.onclick = function () { closeModal(); openProject(name); render(); };
        var del = document.createElement('button'); del.type = 'button'; del.className = 'btn small danger-outline'; del.textContent = T('delete');
        del.onclick = function () {
          openModal({title: T('delete'), body: '<p>' + esc(T('delete_q').replace('%1', name)) + '</p>', okText: T('delete'), onOk: function () {
            var pp = getProjects(); delete pp[name]; saveProjects(pp); toast(T('deleted')); render(); return true;
          }});
        };
        var actionsEl = document.createElement('div'); actionsEl.className = 'project-actions'; actionsEl.appendChild(open); actionsEl.appendChild(del);
        row.appendChild(info); row.appendChild(actionsEl); body.appendChild(row);
      });
    }
    render();
    openModal({title: T('projects'), body: body, okText: null, cancelText: T('close')});
    // after opening delete-confirm modal the list underneath gets replaced; user can reopen projects
  }
  function newProject(skipConfirm) {
    $('#projName').value = T('uname_default');
    saveStr('a1_blockly_current', '');
    resetWorkspace(defaultXml());
    flushAutosave();
    toast(T('new_project'));
  }
  function exportXml() {
    var name = (currentName() || 'alpha1-blockly').replace(/[\\/:*?"<>|]+/g, '_');
    var blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + workspaceXml()], {type: 'text/xml;charset=utf-8'});
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.xml';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast(T('exported'));
    flushAutosave();
  }
  function importXmlFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var ok = loadXml(String(reader.result || ''));
      if (ok) {
        var nm = (file.name || '').replace(/\.xml$/i, '');
        $('#projName').value = nm || currentName() || T('uname_default');
        clearLog();
        centerWorkspaceSoon();
        toast(T('imported'));
        flushAutosave();
      }
    };
    reader.onerror = function () { toast(T('import_err'), true); };
    reader.readAsText(file, 'utf-8');
  }

  function demoXml() {
    var laugh = xmlEsc(JSON.stringify({type: 'mood', key: 'id_laugh.wav', description: 'id_laugh'}));
    var clap = xmlEsc(JSON.stringify({type: 'animalSound', key: 'id_elephant.wav', description: 'id_elephant'}));
    var fwd = xmlEsc(JSON.stringify({key: 'forward_slow_speed'}));
    return '<xml xmlns="http://www.w3.org/1999/xhtml">'
      + '<block type="program_start" id="demoStart" deletable="false" x="50" y="40"><next>'
      + '<block type="id_show_emoji"><field name="Effect">' + clap + '</field><value name="value_input"><shadow type="custom_math_num"><field name="NUM">1</field></shadow></value><field name="alongWith">off</field><next>'
      + '<block type="custom_control_repeat_times"><value name="CUSTOM_CONTROL_REPEAT_TIMES"><shadow type="custom_math_num"><field name="NUM">2</field></shadow></value><statement name="CUSTOM_CONTROL_DO0">'
      + '<block type="built_action_status_read"><field name="Effect">' + fwd + '</field><field name="TIME">2</field><next>'
      + '<block type="movement_turn_left"><field name="Angle">90</field><next>'
      + '<block type="id_show_eyelight"><field name="settingEyeLight">normal</field><field name="settingColor">cyan</field><field name="TIME">1</field><field name="alongWith">on</field></block>'
      + '</next></block></next></block></statement></block>'
      + '</next></block></next></block>'
      + '<block type="program_goto_phone_condition" id="demoPhone" x="560" y="45"><field name="PROGRAM_BRANCH">91</field><field name="SENSOR">phone</field><field name="OP">EQ</field><field name="SENSOR_ID">0</field><field name="VALUE">left</field><field name="TILT_TYPE">left</field><next>'
      + '<block type="id_show_emoji"><field name="Effect">' + laugh + '</field><value name="value_input"><shadow type="custom_math_num"><field name="NUM">1</field></shadow></value><field name="alongWith">off</field><next>'
      + '<block type="movement_turn_right"><field name="Angle">90</field></block>'
      + '</next></block></next></block>'
      + '</xml>';
  }

  // --- generic XML builders for the extra built-in demos -----------------
  function demoNode(type, opts) {
    opts = opts || {};
    var s = '<block type="' + type + '">';
    Object.keys(opts.fields || {}).forEach(function (k) { s += '<field name="' + k + '">' + xmlEsc(opts.fields[k]) + '</field>'; });
    Object.keys(opts.values || {}).forEach(function (k) { s += '<value name="' + k + '">' + opts.values[k] + '</value>'; });
    Object.keys(opts.statements || {}).forEach(function (k) { s += '<statement name="' + k + '">' + demoChain(opts.statements[k]) + '</statement>'; });
    if (opts.next) s += '<next>' + opts.next + '</next>';
    return s + '</block>';
  }
  function demoChain(nodes) {
    var next = '';
    for (var i = nodes.length - 1; i >= 0; i--) {
      var n = nodes[i];
      next = demoNode(n.type, {fields: n.fields, values: n.values, statements: n.statements, next: next});
    }
    return next;
  }
  function xTilt(dir) { return '<block type="event_phone_pad_tilt"><field name="TILT_TYPE">' + dir + '</field></block>'; }
  function xIrEvent(op, n) { return '<block type="event_infrared_sensor"><field name="SENSOR_ID">1</field><field name="OP">' + op + '</field><field name="DISTANCE">' + n + '</field></block>'; }
  function eyeNode(state, color, time, along) { return {type: 'id_show_eyelight', fields: {settingEyeLight: state, settingColor: color, TIME: String(time), alongWith: along || 'on'}}; }
  function demoWrap(mainNodes, extraTop) {
    var xml = '<xml xmlns="http://www.w3.org/1999/xhtml"><block type="program_start" id="demoStart" deletable="false" x="40" y="40"><next>'
      + demoChain(mainNodes) + '</next></block>';
    (extraTop || []).forEach(function (t) { xml += demoNode(t.type, t); });
    return xml + '</xml>';
  }
  function walkNode(walkKey, sec) {
    return {type: 'built_action_status_read', fields: {Effect: JSON.stringify({key: walkKey}), TIME: String(sec)}};
  }

  // phone tilt remote — loops and reacts to the simulated phone tilt buttons
  function remoteDemoXml() {
    var main = [
      {type: 'custom_control_if', values: {CUSTOM_CONTROL_IF: xTilt('left')}, statements: {CUSTOM_CONTROL_DO0: [
        {type: 'movement_turn_left', fields: {Angle: '45'}}, eyeNode('normal', 'cyan', 0, 'on')]}},
      {type: 'custom_control_if', values: {CUSTOM_CONTROL_IF: xTilt('right')}, statements: {CUSTOM_CONTROL_DO0: [
        {type: 'movement_turn_right', fields: {Angle: '45'}}, eyeNode('normal', 'purple', 0, 'on')]}},
      {type: 'custom_control_if', values: {CUSTOM_CONTROL_IF: xTilt('up')}, statements: {CUSTOM_CONTROL_DO0: [
        walkNode('forward_slow_speed', 1), eyeNode('normal', 'green', 0, 'on')]}},
      {type: 'custom_control_if', values: {CUSTOM_CONTROL_IF: xTilt('down')}, statements: {CUSTOM_CONTROL_DO0: [
        walkNode('back_slow_speed', 1), eyeNode('normal', 'yellow', 0, 'on')]}},
      {type: 'program_goto_start'}
    ];
    return demoWrap(main);
  }

  // obstacle avoidance — loops; lower the simulated infrared distance below 20 cm
  function avoidDemoXml() {
    var main = [
      {type: 'custom_control_if_else', values: {CUSTOM_CONTROL_IF: xIrEvent('LT', 20)}, statements: {
        CUSTOM_CONTROL_DO0: [eyeNode('fast', 'red', 0, 'on'), walkNode('back_slow_speed', 1)],
        CUSTOM_CONTROL_DO1: [eyeNode('normal', 'cyan', 0, 'on'), walkNode('forward_slow_speed', 1)]
      }},
      {type: 'program_goto_start'}
    ];
    return demoWrap(main);
  }

  // music, LED & servo showcase — finite program
  function showDemoXml() {
    var rainbow = JSON.stringify({lightArray: [1, 2, 3, 4].map(function (id) { return {id: String(id), lights: A1_DATA.LED_PRESET.slice()}; })});
    var scene = JSON.stringify([1, 2, 3, 4].map(function (id) { return {id: String(id), emotionIndex: 12}; }));
    var main = [
      {type: 'movement_servo_change_angle_multi', fields: {servoGroup: '1:130,2:50,3:60,4:130,5:50,6:60', TIME: '600'}},
      {type: 'id_show_led', fields: {Light: rainbow}, values: {value_input: '<block type="custom_math_num"><field name="NUM">1200</field></block>'}},
      {type: 'id_show_scenelight', fields: {Emotion: scene}, values: {value_input: '<block type="custom_math_num"><field name="NUM">2</field></block>'}},
      eyeNode('slow', 'purple', 2, 'off'),
      {type: 'id_show_play_tune', fields: {Tune: 'C5'}},
      {type: 'id_show_TTS', fields: {settingTTSVoice: T('tts_default'), HiddenTTS: '', HiddenTTSVoice: ''}},
      {type: 'movement_servo_change_angle_multi', fields: {servoGroup: '1:90,2:90,3:90,4:90,5:90,6:90', TIME: '600'}}
    ];
    return demoWrap(main);
  }

  // ---------------------------------------------------------------------
  //  UI: sensor tab / servo tab / header
  // ---------------------------------------------------------------------
  function fmtNum(v) { return (Math.round(v * 100) / 100).toString(); }
  function syncSensorUI() {
    var set = function (id, v) { var e = document.getElementById(id); if (e && document.activeElement !== e) e.value = v; };
    set('simIr', sim.ir); var o = $('#simIrOut'); if (o) o.textContent = fmtNum(sim.ir) + ' cm';
    set('simBattery', sim.battery); o = $('#simBatteryOut'); if (o) o.textContent = fmtNum(sim.battery) + '%';
    set('simTouch', sim.touch);
    ['front', 'back', 'left', 'right'].forEach(function (k) { set('simG_' + k, sim.gyro[k]); });
    ['x', 'y', 'z'].forEach(function (k) { set('simA_' + k, sim.axes[k]); });
    ['forward', 'after', 'up', 'down', 'left', 'right'].forEach(function (k) { set('simAcc_' + k, sim.accel[k]); });
    set('simG', sim.gSensor);
    set('simFall', !!sim.fallDown);
    set('simRobotCond', sim.robotCond);
    set('simVoice', sim.voice);
  }

  function buildSensorsTab() {
    var host = $('#tab-sensors');
    var touchOpts = A1BL.TOUCH_STATUS.map(function (k, i) { return '<option value="' + k + '">' + esc(M(['release', 'click', 'db_click', 'press_hold'][i])) + '</option>'; }).join('');
    var tiltBtns = A1BL.TILT_KEYS.map(function (k) { return '<button type="button" class="btn small tilt-btn" data-tilt="' + k + '">' + esc(M('tilt_' + k)) + '</button>'; }).join('');
    var robotOpts = A1BL.ROBOT_COND_STATES.map(function (k, i) { return '<option value="' + k + '">' + esc(M('tilt_' + k)) + '</option>'; }).join('');
    var gyroRows = [['front', 'id_before_angle'], ['back', 'id_after_angle'], ['left', 'id_left_angle'], ['right', 'id_right_angle']].map(function (p) {
      return '<label class="sim-mini"><span>' + esc(M(p[1])) + '</span><input type="number" id="simG_' + p[0] + '" min="-90" max="90" step="1" value="' + sim.gyro[p[0]] + '"></label>';
    }).join('');
    var axisRows = [['x', 'x_axie'], ['y', 'y_axie'], ['z', 'z_axie']].map(function (p) {
      return '<label class="sim-mini"><span>' + esc(M(p[1])) + '</span><input type="number" id="simA_' + p[0] + '" min="-180" max="180" step="1" value="' + sim.axes[p[0]] + '"></label>';
    }).join('');
    var accelRows = [['forward', 'id_forward'], ['after', 'id_after'], ['up', 'id_up'], ['down', 'id_down'], ['left', 'id_left'], ['right', 'id_right']].map(function (p) {
      return '<label class="sim-mini"><span>' + esc(M(p[1])) + '</span><input type="number" id="simAcc_' + p[0] + '" step="1" value="' + sim.accel[p[0]] + '"></label>';
    }).join('');

    host.innerHTML =
      '<div class="sim-group">'
      + '<label class="sim-row"><span>' + esc(T('sim_ir')) + '</span><input type="range" id="simIr" min="0" max="100" step="1" value="' + sim.ir + '"><output id="simIrOut">' + fmtNum(sim.ir) + ' cm</output></label>'
      + '<label class="sim-row"><span>' + esc(T('sim_battery')) + '</span><input type="range" id="simBattery" min="0" max="100" step="1" value="' + sim.battery + '"><output id="simBatteryOut">' + fmtNum(sim.battery) + '%</output></label>'
      + '</div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_touch')) + '</div>'
      + '<div class="sim-inline"><select id="simTouch">' + touchOpts + '</select><button type="button" class="btn small primary" id="touchTrigger">' + esc(T('sim_trigger')) + '</button></div></div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_phone')) + '</div><div class="btn-row">' + tiltBtns + '</div></div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_gyro')) + '</div><div class="sim-grid-2">' + gyroRows + '</div>'
      + '<div class="sim-title small">' + esc(T('sim_axes')) + '</div><div class="sim-grid-3">' + axisRows + '</div></div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_accel')) + '</div><div class="sim-grid-3">' + accelRows + '</div>'
      + '<label class="sim-mini wide"><span>' + esc(T('sim_g')) + '</span><input type="number" id="simG" step="1" value="' + sim.gSensor + '"></label></div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_robot')) + '</div><div class="sim-inline"><select id="simRobotCond">' + robotOpts + '</select><button type="button" class="btn small primary" id="robotTrigger">' + esc(T('sim_trigger')) + '</button></div>'
      + '<label class="sim-check"><input type="checkbox" id="simFall"' + (sim.fallDown ? ' checked' : '') + '> ' + esc(T('sim_fall')) + '</label></div>'
      + '<div class="sim-group"><div class="sim-title">' + esc(T('sim_voice')) + '</div><div class="sim-inline"><input type="text" id="simVoice" value="' + esc(sim.voice) + '" placeholder="' + esc(T('voice_ph')) + '"><button type="button" class="btn small primary" id="voiceTrigger">' + esc(T('sim_trigger')) + '</button></div></div>'
      + '<div class="sim-group"><label class="sim-check"><input type="checkbox" id="simAuto"' + (state.autoTrigger ? ' checked' : '') + '> ' + esc(T('sim_auto')) + '</label>'
      + '<p class="sim-note">' + esc(T('sim_note')) + '</p></div>';

    $('#simIr').addEventListener('input', function (e) { sim.ir = toNum(e.target.value); $('#simIrOut').textContent = fmtNum(sim.ir) + ' cm'; });
    $('#simIr').addEventListener('change', function () { fireEvent('infrared', {distance: sim.ir}); });
    $('#simBattery').addEventListener('input', function (e) { sim.battery = toNum(e.target.value); $('#simBatteryOut').textContent = fmtNum(sim.battery) + '%'; });
    $('#simTouch').value = String(sim.touch);
    $('#simTouch').addEventListener('change', function (e) { sim.touch = parseInt(e.target.value, 10) || 0; });
    $('#touchTrigger').onclick = function () {
      var st = parseInt($('#simTouch').value, 10) || 0; sim.touch = st; fireEvent('touch', {id: sim.touchId, status: st});
    };
    $$('.tilt-btn', host).forEach(function (btn) {
      btn.onclick = function () {
        sim.tilt = btn.getAttribute('data-tilt');
        if (!fireEvent('phone', sim.tilt) && !state.running) toast(T('sim_phone') + '：' + M('tilt_' + sim.tilt));
        // A click simulates one tilt movement; keep the value briefly so polling
        // conditions (while / wait for / restart loops) can observe it.
        clearTimeout(stageUi.tiltTimer);
        stageUi.tiltTimer = setTimeout(function () { sim.tilt = ''; }, 180);
      };
    });
    ['front', 'back', 'left', 'right'].forEach(function (k) {
      var el = document.getElementById('simG_' + k);
      if (el) el.addEventListener('input', function (e) { sim.gyro[k] = toNum(e.target.value); });
    });
    ['x', 'y', 'z'].forEach(function (k) {
      var el = document.getElementById('simA_' + k);
      if (el) el.addEventListener('input', function (e) { sim.axes[k] = toNum(e.target.value); });
    });
    ['forward', 'after', 'up', 'down', 'left', 'right'].forEach(function (k) {
      var el = document.getElementById('simAcc_' + k);
      if (el) el.addEventListener('input', function (e) { sim.accel[k] = toNum(e.target.value); });
    });
    var gEl = document.getElementById('simG');
    if (gEl) {
      gEl.addEventListener('input', function (e) { sim.gSensor = toNum(e.target.value); });
      gEl.addEventListener('change', function () { fireEvent('addSpeed', sim.gSensor); });
    }
    $('#simRobotCond').value = sim.robotCond;
    $('#robotTrigger').onclick = function () {
      sim.robotCond = $('#simRobotCond').value;
      sim.robotState = ROBOT_COND_FROM_STATE[sim.robotCond] || 'pick_up';
      fireEvent('robot', sim.robotCond);
    };
    $('#simFall').addEventListener('change', function (e) { sim.fallDown = !!e.target.checked; });
    $('#voiceTrigger').onclick = function () {
      sim.voice = $('#simVoice').value;
      fireEvent('voice', sim.voice);
    };
    $('#simAuto').addEventListener('change', function (e) { state.autoTrigger = !!e.target.checked; });
  }

  function buildServoTab() {
    var host = $('#tab-servos');
    var html = '<div class="servo-head"><span>' + esc(T('tab_servos')) + '</span><span class="sim-note">#1–#16</span></div>';
    for (var i = 0; i < 16; i++) {
      var min = 0, max = 180;
      var poseVal = Math.round(toNum(robot.q && robot.q[i] !== undefined ? robot.q[i] : INIT_POSE[i]));
      html += '<div class="servo-row" id="svRow' + i + '"><span class="sv-name"><b>' + (i + 1) + '</b> ' + esc(T('s' + i)) + '</span>'
        + '<input type="range" id="sv' + i + '" min="' + min + '" max="' + max + '" step="1" value="' + poseVal + '">'
        + '<output id="svo' + i + '">' + poseVal + '°</output></div>';
    }
    host.innerHTML = html;
    for (var j = 0; j < 16; j++) {
      (function (idx) {
        var inp = document.getElementById('sv' + idx);
        inp.addEventListener('pointerdown', function () { inp._dragging = true; });
        inp.addEventListener('pointerup', function () { inp._dragging = false; });
        inp.addEventListener('change', function () { inp._dragging = false; });
        inp.addEventListener('input', function (e) {
          if (state.running) return;
          robot.q[idx] = toNum(e.target.value);
          document.getElementById('svo' + idx).textContent = Math.round(robot.q[idx]) + '°';
          btStreamPose(false, 80, 80);
        });
        inp.addEventListener('change', function () { if (!state.running) btStreamPose(true, 80, 80); });
      })(j);
    }
    updateServoPowerUI();
  }
  function updateServoPowerUI() {
    for (var i = 0; i < 16; i++) {
      var row = document.getElementById('svRow' + i);
      if (row) row.classList.toggle('unlocked', state.servoPower[String(i + 1)] === 'off');
    }
  }

  function setTab(name) {
    $$('#tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === name); });
    $$('#tabBody .tab').forEach(function (p) { p.classList.toggle('on', p.id === 'tab-' + name); });
  }

  // ---------------------------------------------------------------------
  //  Language switching (live, without reloading the page)
  // ---------------------------------------------------------------------
  function applyChromeLanguage() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
    document.title = T('title');
    var sub = $('#subtitle'); if (sub) sub.textContent = T('subtitle');
    var spl = $('#speedLabel'); if (spl) spl.textContent = T('speed');
    var pn = $('#projName'); if (pn) pn.placeholder = T('project_ph');
    var labels = {saveBtn: 'save', projectsBtn: 'projects', newBtn: 'new', importBtn: 'import', exportBtn: 'export', resetPose: 'reset_pose', clearLog: 'clear_log', btBtn: 'bt'};
    Object.keys(labels).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = T(labels[id]);
    });
    updateBtUI();
    var ms = $('#modeSel');
    if (ms && ms.options.length >= 2) {
      ms.options[0].textContent = T('mode_full');
      ms.options[1].textContent = T('mode_standard');
      ms.value = toolboxMode;
    }
    updateLangBtn();
    var rv = $('#resetView'); if (rv) rv.title = T('reset_view');
    $$('#tabs button').forEach(function (b) { b.textContent = T('tab_' + b.getAttribute('data-tab')); });
    var hp = $('#helpPanel');
    if (hp && !hp.classList.contains('hidden')) renderHelpPanel();
    setRunUI(state.running);
  }

  function switchLanguage(nextLang) {
    if (nextLang !== 'zh-hant' && nextLang !== 'en') nextLang = 'zh-hant';
    if (nextLang === lang) { updateLangBtn(); return; }
    var wasDefaultName = !currentName() || currentName() === T('uname_default');
    var helpWasOpen = !!(function () { var hp = $('#helpPanel'); return hp && !hp.classList.contains('hidden'); })();
    var xmlBefore = workspace ? workspaceXml() : null;
    var view = workspace ? {x: workspace.scrollX, y: workspace.scrollY, scale: workspace.scale} : null;
    if (state.token || state.running) stopRun(false);
    try { closeModal(); } catch (e) {}

    lang = nextLang;
    langIdx = lang === 'en' ? 1 : 0;
    MSG = Object.assign({}, L.msg[lang] || {});
    window.MSG = MSG;
    saveStr('a1_blockly_lang', lang);
    applyBlocklyLocale();
    A1BL.register(Blockly, MSG, lang, function (k, fb) { return T(k, fb); });

    if (wasDefaultName) { var pn = $('#projName'); if (pn) pn.value = T('uname_default'); }
    applyChromeLanguage();

    var activeTabBtn = $('#tabs button.on');
    var activeTab = activeTabBtn ? activeTabBtn.getAttribute('data-tab') : 'sensors';
    buildSensorsTab();
    buildServoTab();
    setTab(activeTab);

    if (workspace) {
      try { workspace.updateToolbox(A1BL.buildToolbox(toolboxMode, MSG, lang, function (k, fb) { return T(k, fb); })); } catch (e) { console.warn('updateToolbox failed', e); }
      if (xmlBefore) {
        var oldLoading = state.loadingXml;
        state.loadingXml = true;
        try {
          workspace.clear();
          var dom = xmlTextToDom(xmlBefore);
          Blockly.Xml.domToWorkspace(dom, workspace);
          workspace.clearUndo();
        } catch (e) {
          console.error('language workspace reload failed', e);
        }
        state.loadingXml = oldLoading;
      }
      try { Blockly.svgResize(workspace); } catch (e) {}
      if (view) {
        try { if (workspace.setScale) workspace.setScale(view.scale); } catch (e) {}
        try { if (workspace.scroll) workspace.scroll(view.x, view.y); } catch (e) {}
      }
      if (helpWasOpen) { renderHelpPanel(); selectHelpCategorySoon(); }
      else openFirstToolboxCategorySoon();
    }
    if (!document.querySelector('#logList .log-row')) clearLog();
    setRunUI(false);
    if (workspace) flushAutosave();
  }

  // ---------------------------------------------------------------------
  //  Boot
  // ---------------------------------------------------------------------
  async function boot() {
    applyTheme();
    buildStageHardware();
    // header controls
    applyChromeLanguage();
    $$('#tabBody .tab').forEach(function (p) { p.classList.remove('on'); });
    // header events
    $('#saveBtn').onclick = function () { saveProject(); };
    $('#projectsBtn').onclick = showProjectsModal;
    $('#newBtn').onclick = function () { newProject(); };
    $('#importBtn').onclick = function () { $('#fileInput').value = ''; $('#fileInput').click(); };
    $('#exportBtn').onclick = exportXml;
    $('#fileInput').onchange = function (e) { var f = e.target.files && e.target.files[0]; if (f) importXmlFile(f); };
    $('#themeBtn').onclick = function () { theme = theme === 'dark' ? 'light' : 'dark'; saveStr('a1_blockly_theme', theme); applyTheme(); };
    $('#langBtn').onclick = function () {
      switchLanguage(lang === 'en' ? 'zh-hant' : 'en');
    };
    $('#btBtn').onclick = openBtModal;
    initBluetoothHooks();
    $('#fsBtn').onclick = function () {
      var d = document, r = d.documentElement,
        req = r.requestFullscreen || r.webkitRequestFullscreen,
        fb = function () { d.body.classList.toggle('page-fs-fallback'); };
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (req) Promise.resolve(req.call(r)).catch(fb);
      else fb();
    };
    document.addEventListener('fullscreenchange', function () {
      if (workspace) { try { Blockly.svgResize(workspace); } catch (e) {} }
      if (robot.renderer) { try { robot.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); } catch (e) {} }
    });
    $('#modeSel').onchange = function (e) {
      hideHelpPanel();
      toolboxMode = e.target.value === 'standard' ? 'standard' : 'full';
      saveStr('a1_blockly_mode', toolboxMode);
      var tb = A1BL.buildToolbox(toolboxMode, MSG, lang, function (k, fb) { return T(k, fb); });
      try { workspace.updateToolbox(tb); } catch (err) { console.warn(err); }
      flushAutosave();
    };
    $('#resetView').onclick = resetView;
    $('#resetPose').onclick = function () { resetPose(); };
    $('#runBtn').onclick = runMain;
    $('#runFab').onclick = runMain;
    $('#stopBtn').onclick = function () { stopRun(true); };
    $('#speedSel').onchange = function (e) { state.speed = toNum(e.target.value) || 1; };
    $('#clearLog').onclick = clearLog;
    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tab]'); if (b) setTab(b.getAttribute('data-tab'));
    });
    $('#modalRoot').addEventListener('mousedown', function (e) { if (e.target === $('#modalRoot')) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeModal(); hideHelpPanel(); } });
    window.addEventListener('error', function (ev) { console.error('window error', ev.error || ev.message); });
    window.addEventListener('beforeunload', function () { flushAutosave(); });

    clearLog();
    // offline: ask for the project folder first
    if (offline) await pickFolderOverlay();

    // load data, UI & workspace
    buildSensorsTab();
    buildServoTab();
    setTab('sensors');
    try {
      actions = await get('actions.json', 'json');
    } catch (e) { console.warn('actions.json failed', e); actions = []; }
    initScene();
    initBlockly();

    // load autosave or current project or default
    var auto = loadJSON('a1_blockly_autosave', null);
    var loaded = false;
    if (auto && auto.xml) {
      $('#projName').value = auto.name || T('uname_default');
      if (auto.mode && (auto.mode === 'full' || auto.mode === 'standard') && auto.mode !== toolboxMode) {
        toolboxMode = auto.mode; saveStr('a1_blockly_mode', toolboxMode); $('#modeSel').value = toolboxMode;
        try { workspace.updateToolbox(A1BL.buildToolbox(toolboxMode, MSG, lang, function (k, fb) { return T(k, fb); })); } catch (e) {}
      }
      loaded = loadXml(auto.xml, {silent: true});
    }
    if (!loaded) {
      var cur = loadStr('a1_blockly_current', '');
      var projs = getProjects();
      if (cur && projs[cur]) {
        $('#projName').value = cur;
        loaded = loadXml(projs[cur].xml, {silent: true});
      }
    }
    if (!loaded) {
      $('#projName').value = T('uname_default');
      loadXml(defaultXml(), {silent: true});
    }
    clearLog();
    // finalize i18n placeholders inside blocks; make sure work area fits
    setTimeout(function () {
      if (!workspace) return;
      try { Blockly.svgResize(workspace); } catch (e) {}
      try { if (workspace.scrollCenter) workspace.scrollCenter(); } catch (e) {}
    }, 150);
    setRunUI(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot().catch(function (e) { console.error(e); toast(String(e && e.message || e), true); }); });
  else boot().catch(function (e) { console.error(e); toast(String(e && e.message || e), true); });
})();
