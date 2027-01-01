/*
 * Alpha 1 Blockly for the web
 * Custom block definitions ported from the official Alpha1 Blockly 1.0.9 package
 * (project/blocks/*, engine/adapter/*). Original block definitions: Copyright (c) 2016 UBT Company.
 * This web port keeps the official field names and XML shape so programs exported by the app
 * can be imported here and vice-versa.
 */
(function (global) {
  'use strict';

  var C = {
    start: '#7DD4A7',
    actions: '#93B9E5',
    moves: '#5fd9fe',
    sensors: '#54C8F2',
    events: '#E69F9F',
    math: '#C4ADA5',
    control: '#E7AC8D',
    show: '#DCB7E4'
  };

  var SERVO_IDS = [];
  for (var si = 1; si <= 16; si++) SERVO_IDS.push(String(si));
  var LIGHT_IDS = ['1', '2', '3', '4'];

  // (msg key, key, sound directory/type) — mirrors project/ionicPopup/soundEffects/sound.js
  var SOUND_DEFS = [
    ['animalSound', [
      ['id_elephant.wav', 'id_elephant'], ['id_dog.wav', 'id_dog'], ['id_chicken.wav', 'id_chicken'],
      ['id_tiger.wav', 'id_tiger'], ['id_donkey.wav', 'id_donkey'], ['id_horse.wav', 'id_horse'],
      ['id_cat.wav', 'id_cat'], ['id_cow.wav', 'id_cow'], ['id_duck.wav', 'id_duck'], ['id_sheep.wav', 'id_sheep']
    ]],
    ['mood', [
      ['id_laugh.wav', 'id_laugh'], ['id_sorry.mp3', 'id_sorry'], ['id_relax.mp3', 'id_relax'],
      ['id_nervous.wav', 'id_nervous'], ['id_happy.wav', 'id_happy'], ['id_angry.mp3', 'id_angry'],
      ['id_like.mp3', 'id_like'], ['id_abandon.wav', 'id_abandon'], ['id_boos.wav', 'id_boos'], ['id_doubt.mp3', 'id_doubt']
    ]],
    ['daily', [
      ['id_shutUp.wav', 'id_shutUp'], ['id_whistling.wav', 'id_whistling'], ['id_yawning.wav', 'id_yawning'],
      ['id_snore.wav', 'id_snore'], ['id_fart.wav', 'id_fart'], ['id_cough.wav', 'id_cough'],
      ['id_kiss.wav', 'id_kiss'], ['id_blowNose.wav', 'id_blowNose'], ['id_sneezing.wav', 'id_sneezing']
    ]],
    ['special', [
      ['id_kungFu.wav', 'id_kungFu'], ['id_guru.wav', 'id_guru'], ['id_monster.wav', 'id_monster'],
      ['id_robot.wav', 'id_robot'], ['id_giantMonster.wav', 'id_giantMonster'], ['id_aliens.wav', 'id_aliens'],
      ['id_yellowPeople.wav', 'id_yellowPeople'], ['id_Indian.wav', 'id_Indian'], ['id_ghost.wav', 'id_ghost'],
      ['id_apeMan.wav', 'id_apeMan']
    ]],
    ['machine', [
      ['ambulance', 'ambulance'], ['busy_tone', 'busy_tone'], ['carhorn', 'carhorn'], ['carhorn1', 'carhorn1'],
      ['doorbell', 'doorbell'], ['engine', 'engine'], ['laser', 'laser'], ['meebot', 'meebot'],
      ['police_car_1', 'police_car_1'], ['police_car_2', 'police_car_2'], ['ringtones', 'ringtones'],
      ['robot', 'robot'], ['telephone_call', 'telephone_call'], ['touch_tone', 'touch_tone'], ['wave', 'wave']
    ]],
    ['animal', [
      ['embrace.wav', 'Emoembrace', 'sounds/sfx/id_like.mp3'],
      ['hello.wav', 'Emohello', 'sounds/sfx/id_happy.wav'],
      ['cry.wav', 'EmobigCry', 'sounds/sfx/id_sorry.mp3'],
      ['laugh.wav', 'EmobigLaugh', 'sounds/sfx/id_laugh.wav'],
      ['thank.wav', 'Emothank', 'sounds/sfx/id_like.mp3'],
      ['snicker.wav', 'Emosnicker', 'sounds/sfx/id_boos.wav'],
      ['salute.wav', 'Emosalute', 'sounds/sfx/id_happy.wav'],
      ['happy.wav', 'Emohappy', 'sounds/sfx/id_happy.wav'],
      ['acting_cute.wav', 'Emoacting_cute', 'sounds/sfx/id_duck.wav'],
      ['angry.wav', 'Emoangry', 'sounds/sfx/id_angry.mp3'],
      ['handshake.wav', 'Emohandshake', 'sounds/sfx/id_happy.wav'],
      ['speechless.wav', 'Emospeechless', 'sounds/sfx/id_doubt.mp3'],
      ['goodbye.wav', 'Emogoodbye', 'sounds/sfx/id_yellowPeople.wav'],
      ['surprise.wav', 'Emosurprise', 'sounds/sfx/id_aliens.wav']
    ]]
  ];

  // index used by id_show_scenelight (show.jsx ledArray)
  var LED_EMOTION_KEYS = ['id_shutUp', 'id_blowNose', 'id_whistling', 'id_yawning', 'id_snore', 'id_elephant',
    'id_laugh', 'id_sorry', 'id_fart', 'id_relax', 'id_kungFu', 'id_dog', 'id_guru', 'id_monster', 'id_robot',
    'id_chicken', 'id_nervous', 'id_giantMonster', 'id_happy', 'id_cough', 'id_whistle', 'id_tiger', 'id_donkey',
    'id_horse', 'id_cat', 'id_cow', 'id_sneezing', 'id_kiss', 'id_angry', 'id_aliens', 'id_like', 'id_abandon',
    'id_yellowPeople', 'id_boos', 'id_duck', 'id_sheep', 'id_doubt', 'id_Indian', 'id_ghost', 'id_apeMan'];

  var LED_PRESET = ['#39C6EA', '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#8B00FF'];
  var EYE_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'white'];
  var EYE_HEX = {red: '#FF0000', orange: '#FF7F00', yellow: '#FFFF00', green: '#00FF00', cyan: '#00FFFF', blue: '#0000FF', purple: '#8B00FF', white: '#FFFFFF'};

  var BUILTIN_ACTIONS = ['Default', 'Move forward', 'Move back', 'Move Leftward', 'Move Rightward', 'Turn Left', 'Turn Right',
    'Left punch', 'Right punch', 'Push-up', 'get up', 'Presentation', 'Presentation extended edition',
    'stand up from the back', 'stand up from the front'];

  var WALK_KEYS = ['forward_slow_speed', 'forward_mid_speed', 'forward_qu_speed', 'back_slow_speed', 'back_mid_speed',
    'back_qu_speed', 'left_slow_speed', 'left_mid_speed', 'left_qu_speed', 'right_slow_speed', 'right_mid_speed', 'right_qu_speed'];
  var WALK_NAMES = {forward_slow_speed: ['forward', 'slow'], forward_mid_speed: ['forward', 'mid'], forward_qu_speed: ['forward', 'fast'],
    back_slow_speed: ['back', 'slow'], back_mid_speed: ['back', 'mid'], back_qu_speed: ['back', 'fast'],
    left_slow_speed: ['left', 'slow'], left_mid_speed: ['left', 'mid'], left_qu_speed: ['left', 'fast'],
    right_slow_speed: ['right', 'slow'], right_mid_speed: ['right', 'mid'], right_qu_speed: ['right', 'fast']};

  var ROBOT_STATES = ['pick_up', 'gravity_forward', 'gravity_after', 'strike_front', 'strike_after'];
  var ROBOT_STATE_KEYS = ['id_pick_up', 'id_gravity_forward', 'id_gravity_after', 'id_strike_front', 'id_strike_after'];
  var ROBOT_COND_STATES = ['takeUp', 'putDown', 'hitFront', 'hitBack', 'hitLeft', 'hitRight', 'turnForward', 'turnBack', 'turnLeft', 'turnRight'];
  var ROBOT_COND_KEYS = ['tilt_takeUp', 'tilt_putDown', 'tilt_hitFront', 'tilt_hitBack', 'tilt_hitLeft', 'tilt_hitRight',
    'tilt_turnForward', 'tilt_turnBack', 'tilt_turnLeft', 'tilt_turnRight'];
  var TILT_KEYS = ['left', 'right', 'up', 'down', 'swing'];
  var TILT_MSG = ['tilt_left', 'tilt_right', 'tilt_up', 'tilt_down', 'tilt_swing'];
  var ACCEL_KEYS = ['forward', 'after', 'up', 'down', 'left', 'right'];
  var ACCEL_MSG = ['id_forward', 'id_after', 'id_up', 'id_down', 'id_left', 'id_right'];
  var GYRO_KEYS = ['front', 'back', 'left', 'right'];
  var GYRO_MSG = ['id_before_angle', 'id_after_angle', 'id_left_angle', 'id_right_angle'];
  var AXIS_KEYS = ['x', 'y', 'z'];
  var AXIS_MSG = ['x_axie', 'y_axie', 'z_axie'];
  var TOUCH_STATUS = ['0', '1', '2', '3'];
  var TOUCH_MSG = ['release', 'click', 'db_click', 'press_hold'];
  var OP_KEYS = [['>', 'GT'], ['<', 'LT'], ['=', 'EQ'], ['≠', 'NEQ']];
  var COMPARE_OP = [['=', 'EQ'], ['≠', 'NEQ'], ['<', 'LT'], ['≤', 'LTE'], ['>', 'GT'], ['≥', 'GTE']];
  var EYE_STATE_KEYS = ['normal', 'fast', 'slow', 'off'];
  var EYE_STATE_MSG = ['id_normally_on', 'id_fast_on', 'id_slow_on', 'id_off_on'];

  function register(Blockly, MSG, lang, T) {
    var M = function (k, d) { return (MSG && MSG[k] !== undefined && MSG[k] !== '') ? MSG[k] : (Blockly.Msg[k] !== undefined ? Blockly.Msg[k] : (d !== undefined ? d : k)); };
    var defaultVar = Blockly.Msg.VARIABLES_DEFAULT_NAME || 'item';
    var branchCounter = 1;
    function nextBranch() { return String(branchCounter++); }
    function img(file, alt) { return new Blockly.FieldImage('blockly/images/toolbar/' + file, 18, 18, alt || 'icon'); }
    function txt(value, validator) { return new Blockly.FieldTextInput(value, validator); }
    function numField(value, min, max, fallback, step) {
      return new Blockly.FieldTextInput(String(value), function (v) {
        var n = parseFloat(v);
        if (isNaN(n)) return String(fallback);
        if (min !== undefined && n < min) n = min;
        if (max !== undefined && n > max) n = max;
        if (step) n = Math.round(n / step) * step;
        return String(n);
      });
    }
    function dd(pairs) { return new Blockly.FieldDropdown(pairs); }
    function hid(v) { var f = new Blockly.FieldTextInput(v); f.setVisible(false); return f; }
    function opDropdown() { return dd(OP_KEYS.map(function (p) { return [p[0], p[1]]; })); }

    // --- sound choices -----------------------------------------------------
    var SOUND_ENTRIES = [];
    SOUND_DEFS.forEach(function (def) {
      var type = def[0];
      def[1].forEach(function (it) {
        var file, msgKey;
        if (type === 'animal') {
          file = it[2]; msgKey = it[1];
        } else if (type === 'machine') {
          file = 'blockly/sfx/machine/' + it[0] + '.wav'; msgKey = it[1];
        } else {
          file = 'sounds/sfx/' + it[0]; msgKey = it[1];
        }
        SOUND_ENTRIES.push({type: type, key: it[0], msg: msgKey, file: file});
      });
    });
    function soundJson(e) { return JSON.stringify({type: e.type, key: e.key, description: e.msg}); }
    function soundOptions() {
      return SOUND_ENTRIES.map(function (e) {
        var cat = T('sound_cat_' + e.type);
        return [cat + ' · ' + M(e.msg, e.key), soundJson(e)];
      });
    }
    function soundDefault(type, key) {
      var e = SOUND_ENTRIES.filter(function (x) { return x.type === type && x.key === key; })[0] || SOUND_ENTRIES[0];
      return soundJson(e);
    }

    // --- custom field with an HTML modal editor (Blockly 13+ ES class field) -
    class FieldModal extends Blockly.Field {
      constructor(value, cfg) {
        super(Blockly.Field.SKIP_SETUP);
        this.cfg_ = cfg;
        this.SERIALIZABLE = true;
        this.EDITABLE = true;
        if (value !== Blockly.Field.SKIP_SETUP) this.setValue(value === null || value === undefined ? '' : value);
      }
      doClassValidation_(newValue) {
        if (newValue === null || newValue === undefined) return '';
        return String(newValue);
      }
      getText_() {
        var v = this.value_ === null || this.value_ === undefined ? '' : String(this.value_);
        if (!this.cfg_ || !this.cfg_.toText) return v;
        try { return String(this.cfg_.toText(v)); } catch (e) { return v; }
      }
      showEditor_() {
        var field = this;
        if (field.sourceBlock_ && field.sourceBlock_.workspace && field.sourceBlock_.workspace.isReadOnly && field.sourceBlock_.workspace.isReadOnly()) return;
        field.cfg_.open(field.getValue(), function (nv) {
          if (nv === null || nv === undefined) return;
          field.setValue(nv);
        });
      }
      static fromJson(options) {
        return new FieldModal(options.value || '', options.cfg);
      }
    }

    function parseJson(v, fallback) { try { var o = JSON.parse(v); return o && typeof o === 'object' ? o : fallback; } catch (e) { return fallback; } }
    function el(tag, attrs, children) {
      var e = document.createElement(tag);
      if (attrs) for (var k in attrs) {
        if (k === 'class') e.className = attrs[k];
        else if (k === 'text') e.textContent = attrs[k];
        else if (k.indexOf('on') === 0) e[k] = attrs[k];
        else if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
      }
      if (children) children.forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
      return e;
    }
    function openModal(title, body, okText, onOk) {
      global.A1UI.openModal({title: title, body: body, okText: okText, onOk: onOk});
    }

    // servo angle multi field (servoGroup: "1:90,3:45")
    var servoAngleCfg = {
      toText: function (v) {
        var parts = String(v || '').split(',').map(function (p) { return p.trim(); }).filter(Boolean);
        var valid = parts.map(function (p) { var q = p.split(':'); return {id: q[0], ang: q[1]}; }).filter(function (q) { return /^\d+$/.test(q.id) && q.ang !== undefined && q.ang !== ''; });
        if (!valid.length) return M('servo_id') + ' : ' + M('servo_angle');
        return valid.slice(0, 2).map(function (q) { return q.id + ':' + q.ang + (isNaN(q.ang) ? '' : '°'); }).join(', ') + (valid.length > 2 ? '…' : '');
      },
      open: function (cur, cb) {
        var map = {};
        String(cur || '').split(',').forEach(function (p) { var q = p.split(':'); if (/^\d+$/.test(q[0]) && q[1] !== undefined) map[q[0]] = q[1]; });
        var body = el('div', {class: 'a1-form'}, [el('p', {class: 'a1-form-hint', text: T('form_servo_angle_hint')})]);
        var grid = el('div', {class: 'a1-servo-grid'});
        SERVO_IDS.forEach(function (id) {
          var chk = el('input', {type: 'checkbox'});
          chk.checked = map[id] !== undefined;
          var val = el('input', {type: 'number', min: '0', max: '180', step: '1', value: map[id] !== undefined ? String(parseInt(map[id], 10) || 0) : '90', disabled: chk.checked ? null : 'disabled'});
          chk.onchange = function () { val.disabled = !chk.checked; };
          var row = el('label', {class: 'a1-servo-row'}, [chk, el('span', {text: '#' + id}), val, el('span', {text: '°'})]);
          row._chk = chk; row._val = val;
          grid.appendChild(row);
        });
        body.appendChild(grid);
        openModal(M('servo_angle_popup_title'), body, T('ok'), function () {
          var out = [];
          Array.prototype.forEach.call(grid.children, function (row, i) {
            if (row._chk.checked) {
              var n = Math.max(0, Math.min(180, parseFloat(row._val.value) || 0));
              out.push(SERVO_IDS[i] + ':' + n);
            }
          });
          cb(out.join(','));
          return true;
        });
      }
    };

    // rotate 360 field (servoGroup JSON array)
    var rotateCircleCfg = {
      toText: function (v) {
        var arr = parseJson(v, []);
        if (!Array.isArray(arr) || !arr.length) return M('servo_id') + ':' + M('servo_direction') + ':' + M('servo_speed');
        return arr.slice(0, 2).map(function (o) {
          var d = String(o.direction) === '2' ? '-' : (String(o.direction) === '1' ? '+' : '■');
          return o.servoId + ':' + (d === '■' ? d : d + (o.speed || 'VS'));
        }).join(', ') + (arr.length > 2 ? '…' : '');
      },
      open: function (cur, cb) {
        var arr = parseJson(cur, []);
        var map = {};
        if (Array.isArray(arr)) arr.forEach(function (o) { map[String(o.servoId)] = o; });
        var body = el('div', {class: 'a1-form'}, [el('p', {class: 'a1-form-hint', text: T('form_rotate_circle_hint')})]);
        var grid = el('div', {class: 'a1-wide-grid'});
        SERVO_IDS.forEach(function (id) {
          var o = map[id] || {direction: '1', speed: 'VS'};
          var chk = el('input', {type: 'checkbox'}); chk.checked = !!map[id];
          var dir = el('select', null, [['1', T('dir_cw')], ['2', T('dir_ccw')], ['3', T('dir_stop')]].map(function (p) { return el('option', {value: p[0], text: p[1]}); }));
          dir.value = o.direction === 2 || o.direction === '2' ? '2' : (String(o.direction) === '3' ? '3' : '1');
          var spd = el('select', null, ['VS', 'S', 'M', 'V', 'VF'].map(function (s) { return el('option', {value: s, text: M('speed_' + s)}); }));
          spd.value = o.speed || 'VS';
          dir.disabled = spd.disabled = !chk.checked;
          chk.onchange = function () { dir.disabled = spd.disabled = !chk.checked; };
          var row = el('label', {class: 'a1-servo-row wide'}, [chk, el('span', {text: '#' + id}), dir, spd]);
          row._chk = chk; row._dir = dir; row._spd = spd;
          grid.appendChild(row);
        });
        body.appendChild(grid);
        openModal(M('rotate_servo_popup_title'), body, T('ok'), function () {
          var out = [];
          Array.prototype.forEach.call(grid.children, function (row, i) {
            if (row._chk.checked) out.push({servoId: SERVO_IDS[i], direction: row._dir.value, speed: row._spd.value});
          });
          cb(JSON.stringify(out));
          return true;
        });
      }
    };

    // servo power control field (servoGroup JSON array)
    var powerCfg = {
      toText: function (v) {
        var arr = parseJson(v, []);
        if (!Array.isArray(arr) || !arr.length) return M('id_all') + ':' + M('id_lock');
        var off = arr.filter(function (o) { return o.power === 'off'; });
        if (!off.length) return M('id_all') + ':' + M('id_lock');
        if (off.length === arr.length) return M('id_all') + ':' + M('id_unlock');
        return off.slice(0, 2).map(function (o) { return o.servoId + ' ' + M('id_unlock'); }).join(', ') + (off.length > 2 ? '…' : '');
      },
      open: function (cur, cb) {
        var arr = parseJson(cur, []);
        var off = {};
        if (Array.isArray(arr)) arr.forEach(function (o) { if (o.power === 'off') off[String(o.servoId)] = true; });
        var body = el('div', {class: 'a1-form'}, [el('p', {class: 'a1-form-hint', text: M('servo_status_popup_tips')})]);
        var grid = el('div', {class: 'a1-power-grid'});
        var chks = [];
        SERVO_IDS.forEach(function (id) {
          var chk = el('input', {type: 'checkbox'}); chk.checked = !!off[id];
          chks.push(chk);
          grid.appendChild(el('label', {class: 'a1-power-row'}, [el('span', {text: '#' + id}), chk, el('span', {text: M('id_unlock')})]));
        });
        body.appendChild(grid);
        openModal(M('servo_status_popup_title'), body, T('ok'), function () {
          var out = SERVO_IDS.map(function (id, i) { return {servoId: id, power: chks[i].checked ? 'off' : 'on'}; });
          cb(JSON.stringify(out));
          return true;
        });
      }
    };

    // LED setting field: Light = {"lightArray":[{id,lights:[8 colors]}]}
    function normalizeLed(v) {
      var o = parseJson(v, null);
      var arr = null;
      if (Array.isArray(o)) arr = o;
      else if (o && Array.isArray(o.lightArray)) arr = o.lightArray;
      if (!arr || !arr.length) {
        arr = LIGHT_IDS.map(function (id) { return {id: id, lights: LED_PRESET.slice()}; });
      }
      return {
        lightArray: arr.map(function (it, i) {
          var lights = Array.isArray(it.lights) ? it.lights.slice(0, 8) : [];
          while (lights.length < 8) lights.push('#000000');
          return {id: String(it.id !== undefined ? it.id : LIGHT_IDS[i] || (i + 1)), lights: lights};
        })
      };
    }
    var ledCfg = {
      toText: function (v) {
        var o = normalizeLed(v);
        return o.lightArray.map(function (it, i) {
          var preset = it.lights.every(function (c) { return String(c).toUpperCase() === '#39C6EA'; });
          var rainbow = it.lights.every(function (c, j) { return String(c).toUpperCase() === LED_PRESET[j]; });
          return (i > 1 ? '' : 'ID-' + it.id + ':' + (preset ? T('led_all_on') : (rainbow ? T('led_rainbow') : T('led_custom'))));
        }).filter(Boolean).join(';') + (o.lightArray.length > 2 ? '…' : '');
      },
      open: function (cur, cb) {
        var o = normalizeLed(cur);
        var body = el('div', {class: 'a1-form'}, [el('p', {class: 'a1-form-hint', text: T('form_led_hint')})]);
        var rows = [];
        o.lightArray.forEach(function (it, idx) {
          var inputs = it.lights.map(function (c) { return el('input', {type: 'color', value: c}); });
          var btnAll = el('button', {type: 'button', class: 'a1-mini', text: T('led_all_on')});
          btnAll.onclick = function () { inputs.forEach(function (inp) { inp.value = '#39C6EA'; }); };
          var btnRainbow = el('button', {type: 'button', class: 'a1-mini', text: T('led_rainbow')});
          btnRainbow.onclick = function () { inputs.forEach(function (inp, j) { inp.value = LED_PRESET[j]; }); };
          var row = el('div', {class: 'a1-led-row'}, [el('div', {class: 'a1-led-head'}, [el('b', {text: 'ID-' + it.id}), btnAll, btnRainbow])].concat(inputs));
          rows.push({id: it.id, inputs: inputs});
          body.appendChild(row);
        });
        openModal(M('title_setting_light'), body, T('ok'), function () {
          var arr = rows.map(function (r) { return {id: r.id, lights: r.inputs.map(function (inp) { return inp.value.toUpperCase(); })}; });
          cb(JSON.stringify({lightArray: arr}));
          return true;
        });
      }
    };

    // scene light field: Emotion = [{"id":"1","emotionIndex":12}]
    function normalizeScene(v) {
      var o = parseJson(v, null);
      var arr = Array.isArray(o) ? o : (o && Array.isArray(o.lightArray) ? o.lightArray : null);
      if (!arr || !arr.length) arr = LIGHT_IDS.map(function (id) { return {id: id, emotionIndex: 12}; });
      return arr.map(function (it, i) {
        var n = parseInt(it.emotionIndex, 10); if (isNaN(n) || n < 0 || n >= LED_EMOTION_KEYS.length) n = 12;
        return {id: String(it.id !== undefined ? it.id : LIGHT_IDS[i] || (i + 1)), emotionIndex: n};
      });
    }
    var sceneCfg = {
      toText: function (v) {
        var arr = normalizeScene(v);
        return arr.map(function (it, i) { return i > 1 ? '' : 'ID-' + it.id + ':' + M(LED_EMOTION_KEYS[it.emotionIndex]); }).filter(Boolean).join(';') + (arr.length > 2 ? '…' : '');
      },
      open: function (cur, cb) {
        var arr = normalizeScene(cur);
        var body = el('div', {class: 'a1-form'}, [el('p', {class: 'a1-form-hint', text: T('form_scene_hint')})]);
        var selects = [];
        arr.forEach(function (it) {
          var sel = el('select', {class: 'a1-scene-select'}, LED_EMOTION_KEYS.map(function (k, i) { return el('option', {value: String(i), text: M(k)}); }));
          sel.value = String(it.emotionIndex);
          selects.push({id: it.id, sel: sel});
          body.appendChild(el('label', {class: 'a1-scene-row'}, [el('b', {text: 'ID-' + it.id}), sel]));
        });
        openModal(M('title_setting_scenelight'), body, T('ok'), function () {
          cb(JSON.stringify(selects.map(function (s) { return {id: s.id, emotionIndex: parseInt(s.sel.value, 10)}; })));
          return true;
        });
      }
    };

    global.A1_DATA = global.A1_DATA || {};
    global.A1_DATA = {
      SERVO_IDS: SERVO_IDS, LIGHT_IDS: LIGHT_IDS, SOUND_ENTRIES: SOUND_ENTRIES, SOUND_DEFS: SOUND_DEFS,
      LED_EMOTION_KEYS: LED_EMOTION_KEYS, LED_PRESET: LED_PRESET, EYE_COLORS: EYE_COLORS, EYE_HEX: EYE_HEX,
      BUILTIN_ACTIONS: BUILTIN_ACTIONS, WALK_KEYS: WALK_KEYS, WALK_NAMES: WALK_NAMES,
      ROBOT_STATES: ROBOT_STATES, ROBOT_COND_STATES: ROBOT_COND_STATES, TILT_KEYS: TILT_KEYS,
      ACCEL_KEYS: ACCEL_KEYS, GYRO_KEYS: GYRO_KEYS, AXIS_KEYS: AXIS_KEYS, TOUCH_STATUS: TOUCH_STATUS,
      EYE_STATE_KEYS: EYE_STATE_KEYS, EYE_STATE_MSG: EYE_STATE_MSG, normalizeLed: normalizeLed, normalizeScene: normalizeScene,
      MSG_KEYS: {
        robotState: ROBOT_STATE_KEYS, robotCond: ROBOT_COND_KEYS, tilt: TILT_MSG, accel: ACCEL_MSG,
        gyro: GYRO_MSG, axis: AXIS_MSG, touch: TOUCH_MSG, eyeState: EYE_STATE_MSG
      }
    };

    // =====================================================================
    //  START
    // =====================================================================
    Blockly.Blocks['program_start'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start); this.setDeletable(false);
      this.appendDummyInput('images').appendField(img('icon_play.png', 'start'));
      this.appendDummyInput().appendField(M('id_when_start'));
      this.setInputsInline(true);
    }};
    Blockly.Blocks['program_goto_start'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(false); this.setColour(C.start);
      this.appendDummyInput('images').appendField(img('go_back.png', 'go_back'));
      this.appendDummyInput().appendField(M('id_go_to_start'));
      this.setInputsInline(true);
    }};
    Blockly.Blocks['program_goto_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid('0'), 'PROGRAM_BRANCH');
      this.appendDummyInput('images').appendField(img('icon_play.png', 'start')).appendField(T('when'));
      this.appendDummyInput().appendField(dd([[M('id_sensor_IR_sensor'), 'Infrared'], [M('id_sensor_touch_sensor'), 'Touch']]), 'SENSOR')
        .appendField(dd([['ID-1', '1'], ['ID-2', '2'], ['ID-3', '3'], ['ID-4', '4']]), 'SENSOR_ID')
        .appendField(opDropdown(), 'OP').appendField(txt('30'), 'VALUE');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['program_goto_phone_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sendor').appendField(hid('phone'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('EQ'), 'OP');
      this.appendDummyInput('sensorId').appendField(hid('0'), 'SENSOR_ID');
      this.appendDummyInput('value').appendField(hid('left'), 'VALUE');
      this.appendDummyInput('images').appendField(img('icon_phone_pad.png', 'phone')).appendField(M('phone_pad'))
        .appendField(dd(TILT_KEYS.map(function (k, i) { return [M(TILT_MSG[i]), k]; })), 'TILT_TYPE');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['direction_phone_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('action_input_value').appendField(M('phone_pad'))
        .appendField(dd(TILT_KEYS.map(function (k, i) { return [M(TILT_MSG[i]), k]; })), 'TILT_TYPE');
    }};
    Blockly.Blocks['Infrared_sensor_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sendor').appendField(hid('Infrared'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('EQ'), 'OP');
      this.appendDummyInput('sensorId').appendField(hid('0'), 'SENSOR_ID');
      this.appendDummyInput('value').appendField(hid('30'), 'VALUE');
      this.appendDummyInput('images').appendField(img('icon_prevent.png', 'infrared')).appendField(M('Infrared_sensor'));
      this.setInputsInline(true);
    }};
    Blockly.Blocks['direction_robot_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('action_input_value').appendField(M('robot_state'))
        .appendField(dd(ROBOT_COND_STATES.map(function (k, i) { return [M(ROBOT_COND_KEYS[i]), k]; })), 'TILT_TYPE');
    }};
    Blockly.Blocks['program_goto_robot_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sendor').appendField(hid('robot'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('EQ'), 'OP');
      this.appendDummyInput('sensorId').appendField(hid('0'), 'SENSOR_ID');
      this.appendDummyInput('value').appendField(hid('takeUp'), 'VALUE');
      this.appendDummyInput('images').appendField(img('icon_robot.png', 'robot')).appendField(M('robot_state'))
        .appendField(dd(ROBOT_COND_STATES.map(function (k, i) { return [M(ROBOT_COND_KEYS[i]), k]; })), 'TILT_TYPE');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['robot_speed_add'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sendor').appendField(hid('addSpeed'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('GT'), 'OP');
      this.appendDummyInput('sensorId').appendField(hid('0'), 'SENSOR_ID');
      this.appendDummyInput('images').appendField(img('icon_acceleration.png', 'speed')).appendField(M('robot_speed_add'))
        .appendField(opDropdown(), 'OP').appendField(txt('1', function (v) { var n = parseFloat(v); return isNaN(n) ? '1' : String(n); }), 'VALUE');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['Offline_voice_commands'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sendor').appendField(hid('speech'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('EQ'), 'OP');
      this.appendDummyInput('sensorId').appendField(hid('0'), 'SENSOR_ID');
      this.appendDummyInput('value').appendField(hid(T('voice_default')), 'VALUE');
      this.appendDummyInput('images').appendField(img('icon_hear.png', 'voice')).appendField(M('robot_hear'))
        .appendField(txt(T('voice_default')), 'offlineEvent');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['program_goto_touch_condition'] = {init: function () {
      this.setPreviousStatement(false); this.setNextStatement(true); this.setColour(C.start);
      this.appendDummyInput('branch').appendField(hid(nextBranch()), 'PROGRAM_BRANCH');
      this.appendDummyInput('sensor').appendField(hid('touch'), 'SENSOR');
      this.appendDummyInput('operator').appendField(hid('EQ'), 'OP');
      this.appendDummyInput('value').appendField(hid('1'), 'VALUE');
      this.appendDummyInput('images').appendField(img('icon_play.png', 'start')).appendField(M('touch_sensor'))
        .appendField(dd([['ID-1', '1'], ['ID-2', '2'], ['ID-3', '3'], ['ID-4', '4']]), 'SENSOR_ID')
        .appendField(M('status')).appendField(dd(TOUCH_STATUS.map(function (k, i) { return [M(TOUCH_MSG[i]), k]; })), 'STATUS');
      this.setInputsInline(true);
    }};

    // legacy / dynamic "test" action blocks (defined by actions.jsx)
    [['statement_action_go_forward', 'go_forward'], ['statement_action_go_left', 'go_left'], ['statement_action_go_right', 'go_right']].forEach(function (a) {
      Blockly.Blocks[a[0]] = {init: function () {
        this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
        this.appendDummyInput().appendField(a[1]);
      }};
    });

    // =====================================================================
    //  MOVEMENT / ACTIONS
    // =====================================================================
    Blockly.Blocks['movement_servo_change_angle'] = {init: function () {
      this.jsonInit({message0: 'servos %1 action', args0: [{type: 'input_value', name: 'SERVOS', check: 'Array'}], previousStatement: null, nextStatement: null, colour: 120});
    }};
    Blockly.Blocks['movement_servo_change_angle_multi'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.moves);
      this.appendDummyInput('images').appendField(img('icon_servo.png', 'servo')).appendField(M('id_servos'))
        .appendField(new FieldModal('', servoAngleCfg), 'servoGroup');
      this.appendDummyInput('servo_3').appendField(M('id_in')).appendField(numField(400, 0, 5000, 400, 1), 'TIME').appendField(M('id_millsecond'));
      this.setInputsInline(true);
    }};
    Blockly.Blocks['movement_servo_change_angle_single'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.moves);
      this.appendDummyInput('servo').appendField(img('icon_servo.png', 'servo')).appendField(M('id_servo'))
        .appendField(dd(SERVO_IDS.map(function (id) { return ['#' + id, id]; })), 'SERVO_ID');
      this.appendValueInput('ANGLE').setCheck('Number').appendField(M('id_rotate'));
      this.appendDummyInput('servo2').appendField(M('id_degree')).appendField(M('id_in'))
        .appendField(numField(400, 0, 5000, 400, 1), 'TIME').appendField(M('id_millsecond'));
      this.setInputsInline(true);
    }};
    Blockly.Blocks['movement_servo_rotate_circle'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.moves);
      this.appendDummyInput('servos').appendField(img('icon_servo.png', 'servo')).appendField(M('id_rotate_circle'))
        .appendField(new FieldModal('', rotateCircleCfg), 'servoGroup');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['movement_servo_power_control'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.moves);
      this.appendDummyInput('servos').appendField(img('icon_servo.png', 'servo')).appendField(M('id_servo'))
        .appendField(new FieldModal('', powerCfg), 'servoGroup');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['movement_servo_status_read'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.moves);
      this.appendDummyInput('servos').appendField(img('icon_play.png', 'servo')).appendField(M('id_play_to'))
        .appendField(txt(M('movement_gesture')), 'servoPosture')
        .appendField(M('id_in')).appendField(numField(1000, 0, 10000, 1000, 1), 'TIME').appendField(M('id_millsecond'));
      this.appendDummyInput('servosGroup').appendField(hid(''), 'servoGroup');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['built_action_list'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
      var opts = BUILTIN_ACTIONS.map(function (name) { return [T('act_' + name.replace(/\s+/g, '_').replace(/-/g, '_'), name), name]; });
      this.appendDummyInput('action_status').appendField(img('action_copy.png', 'action')).appendField(dd(opts), 'MODE');
    }};
    Blockly.Blocks['built_action_status_read'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
      var opts = WALK_KEYS.map(function (k) { return [M(k), JSON.stringify({key: k})]; });
      this.appendDummyInput('action_status').appendField(img('icon_go.png', 'walk')).appendField(M('id_walk_to'))
        .appendField(dd(opts), 'Effect').appendField(M('id_in')).appendField(numField(10, 1, 100, 10, 1), 'TIME').appendField(M('id_second'));
    }};
    Blockly.Blocks['stop_programm_move'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
      this.appendDummyInput('action_status').appendField(img('icon_stop.png', 'stop')).appendField(M('stop_move'));
    }};
    Blockly.Blocks['movement_turn_left'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
      this.appendDummyInput('action_status').appendField(img('icon_turn left.png', 'turn')).appendField(M('id_turn_left'))
        .appendField(numField(45, 1, 360, 45, 1), 'Angle').appendField(M('id_angle_unit'));
    }};
    Blockly.Blocks['movement_turn_right'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true); this.setColour(C.actions);
      this.appendDummyInput('action_status').appendField(img('icon_turn right.png', 'turn')).appendField(M('id_turn_right'))
        .appendField(numField(45, 1, 360, 45, 1), 'Angle').appendField(M('id_angle_unit'));
    }};

    // =====================================================================
    //  CONTROL
    // =====================================================================
    Blockly.Blocks['custom_control_if'] = {init: function () {
      this.setPreviousStatement(true);
      this.appendValueInput('CUSTOM_CONTROL_IF').setCheck('Boolean').appendField(Blockly.Msg.CONTROLS_IF_MSG_IF || 'if');
      this.appendStatementInput('CUSTOM_CONTROL_DO0').setCheck(null).appendField(Blockly.Msg.CONTROLS_IF_MSG_THEN || 'do');
      this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_if_else'] = {init: function () {
      this.appendValueInput('CUSTOM_CONTROL_IF').setCheck('Boolean').appendField(Blockly.Msg.CONTROLS_IF_MSG_IF || 'if');
      this.appendStatementInput('CUSTOM_CONTROL_DO0').setCheck(null);
      this.appendDummyInput().setAlign(Blockly.ALIGN_RIGHT).appendField(Blockly.Msg.CONTROLS_IF_MSG_ELSE || 'else');
      this.appendStatementInput('CUSTOM_CONTROL_DO1').setCheck(null);
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_repeat_while_until'] = {init: function () {
      var ops = [[Blockly.Msg.CONTROLS_WHILEUNTIL_OPERATOR_WHILE || 'while', 'WHILE'], [Blockly.Msg.CONTROLS_WHILEUNTIL_OPERATOR_UNTIL || 'until', 'UNTIL']];
      this.setColour(C.control);
      this.appendValueInput('BOOL').setCheck('Boolean').appendField(dd(ops), 'MODE');
      this.appendStatementInput('DO').appendField(Blockly.Msg.CONTROLS_WHILEUNTIL_INPUT_DO || 'do');
      this.setPreviousStatement(true); this.setNextStatement(true);
    }};
    Blockly.Blocks['custom_control_while_do'] = {init: function () {
      this.setColour(C.control);
      this.appendValueInput('BOOL').setCheck('Boolean').appendField(M('id_while'));
      this.appendStatementInput('DO').appendField(M('id_repeat'));
      this.setPreviousStatement(true); this.setNextStatement(true);
    }};
    Blockly.Blocks['custom_control_do_while'] = {init: function () {
      this.setColour(C.control);
      this.appendStatementInput('DO').appendField(M('id_repeat'));
      this.appendValueInput('BOOL').setCheck('Boolean').appendField(M('id_until'));
      this.setPreviousStatement(true); this.setNextStatement(true);
    }};
    Blockly.Blocks['custom_control_wait_for'] = {init: function () {
      this.appendValueInput('CUSTOM_CONTROL_WAIT_FOR').setCheck('Boolean').appendField(M('id_control_wait_for'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_repeat_times'] = {init: function () {
      this.appendValueInput('CUSTOM_CONTROL_REPEAT_TIMES').setCheck('Number').appendField(M('id_control_repert2'));
      this.appendDummyInput().appendField(M('id_control_repeat_times'));
      this.appendStatementInput('CUSTOM_CONTROL_DO0').setCheck(null);
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_repeat_infinite_times'] = {init: function () {
      this.appendDummyInput('CUSTOM_CONTROL_REPEAT_TIMES').appendField(M('id_control_repeat'));
      this.appendStatementInput('CUSTOM_CONTROL_DO0').setCheck(null);
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_wait_seconds'] = {init: function () {
      this.appendValueInput('CUSTOM_CONTROL_WAIT_SECONDS').setCheck('Number').appendField(M('id_control_wait'));
      this.appendDummyInput().appendField(M('id_control_seconds'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};
    Blockly.Blocks['custom_control_break'] = {init: function () {
      this.appendDummyInput('CUSTOM_CONTROL_BREAK').appendField(M('id_control_break'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null);
      this.setColour(C.control);
    }};

    // =====================================================================
    //  EVENTS
    // =====================================================================
    Blockly.Blocks['event_mainboard_power'] = {init: function () {
      this.appendDummyInput().appendField(img('icon_power.png', 'power')).appendField(M('low_power'));
      this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_infrared_sensor'] = {init: function () {
      this.appendDummyInput('infrared_sensor_images').appendField(img('icon_infrared_sensor.png', 'infrared')).appendField(M('ir_sensor'));
      this.appendDummyInput('infrared_sensor_input').appendField(dd([['ID-1', '1'], ['ID-2', '2'], ['ID-3', '3'], ['ID-4', '4']]), 'SENSOR_ID');
      this.appendDummyInput('infrared_sensor_operator').appendField(M('id_sensor_reflectance_between_obstacle'))
        .appendField(opDropdown(), 'OP').appendField(txt('30', function (v) { var n = parseFloat(v); return isNaN(n) ? '30' : String(n); }), 'DISTANCE');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_touch_sensor'] = {init: function () {
      this.appendDummyInput().appendField(img('icon_touch_sensor.png', 'touch')).appendField(M('touch_sensor'));
      this.appendDummyInput('touch_sensor_input').appendField(dd([['ID-1', '1'], ['ID-2', '2'], ['ID-3', '3'], ['ID-4', '4']]), 'SENSOR_ID');
      this.appendDummyInput().appendField(M('status')).appendField(dd(TOUCH_STATUS.map(function (k, i) { return [M(TOUCH_MSG[i]), k]; })), 'STATUS');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_gyroscope'] = {init: function () {
      this.appendDummyInput().appendField(img('icon_angle.png', 'gyro')).appendField(M('id_robot_posture'))
        .appendField(dd(GYRO_KEYS.map(function (k, i) { return [M(GYRO_MSG[i]), k]; })), 'TILT');
      this.appendDummyInput().appendField(M('id_sensor_angle')).appendField(opDropdown(), 'OP')
        .appendField(numField(30, 0, 180, 30, 1), 'Angle').appendField(M('set_dushu'));
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_phone_pad_tilt'] = {init: function () {
      this.appendDummyInput('images').appendField(img('icon_phone_pad.png', 'tilt')).appendField(M('phone_pad'))
        .appendField(dd(TILT_KEYS.map(function (k, i) { return [M(TILT_MSG[i]), k]; })), 'TILT_TYPE');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_robot_fall_down'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_fall.png', 'fall')).appendField(M('fall_down'));
      this.appendDummyInput('FALL_DOWN').appendField(hid(M('fall_down')), 'FALL_DOWN');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_robot_state'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_robot.png', 'robot')).appendField(M('id_robot_event'))
        .appendField(dd(ROBOT_STATES.map(function (k, i) { return [M(ROBOT_STATE_KEYS[i]), k]; })), 'State');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['event_robot_accelerated_speed'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_acceleration.png', 'speed')).appendField(M('id_robot_event'))
        .appendField(dd(ACCEL_KEYS.map(function (k, i) { return [M(ACCEL_MSG[i]), k]; })), 'AddSpeed').appendField(M('id_addSpeed'))
        .appendField(opDropdown(), 'OP');
      this.appendValueInput('value_input').setCheck('Number');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['Infrared_sensor_events'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_prevent.png', 'infrared')).appendField(M('roadblock'))
        .appendField(opDropdown(), 'INFRARED_SENSOR').appendField(numField(10, 0, 200, 10, 1), 'Distances').appendField(M('distance_unit'));
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['accelerated_speed_events'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_power.png', 'g')).appendField(M('G_Sensor'))
        .appendField(dd([['>', 'greater'], ['<', 'less'], ['=', 'equal'], ['≠', 'noEqual']]), 'INFRARED_SENSOR')
        .appendField(numField(0, -1000, 1000, 0, 0.1), 'Distances');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};
    Blockly.Blocks['offline_commands_events'] = {init: function () {
      this.appendDummyInput('action_input_value').appendField(img('icon_hear.png', 'voice')).appendField(M('robot_hear'))
        .appendField(txt(T('voice_default')), 'offlineEvent');
      this.setInputsInline(true); this.setOutput(true, 'Boolean'); this.setColour(C.events);
    }};

    // =====================================================================
    //  SHOW
    // =====================================================================
    Blockly.Blocks['id_show_play_effects'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_expresion.png', 'effect'));
      this.appendDummyInput().appendField(M('id_show_show_emoji'))
        .appendField(dd(soundOptions()), 'Effect').appendField('×');
      this.appendValueInput('value_input').setCheck('Number');
      this.appendDummyInput().appendField(M('id_show_times'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_play_tune'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_sound_effect.png', 'tune')).appendField(M('id_show_play_tune'))
        .appendField(txt('C5', function (v) { return String(v || 'C5').toUpperCase().replace(/[^A-G0-9#,\s]/g, ''); }), 'Tune');
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_emoji'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_audio.png', 'sound')).appendField(M('sound_effects_popup_title'))
        .appendField(dd(soundOptions()), 'Effect');
      this.appendValueInput('value_input').setCheck('Number');
      this.appendDummyInput().appendField(M('id_show_times')).appendField(M('id_along_with'))
        .appendField(dd([['on', 'on'], ['off', 'off']]), 'alongWith');
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_scenelight'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_scenelight.png', 'scene')).appendField(M('id_show_scenelight'))
        .appendField(new FieldModal('', sceneCfg), 'Emotion');
      this.appendValueInput('value_input').setCheck('Number');
      this.appendDummyInput().appendField(M('id_show_times'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_led'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('light_input').appendField(img('icon_light.png', 'led')).appendField(M('id_show_light'))
        .appendField(new FieldModal('', ledCfg), 'Light');
      this.appendValueInput('value_input').setCheck('Number');
      this.appendDummyInput().appendField(M('id_show_time_ms'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_eyelight'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_eye.png', 'eye')).appendField(M('id_show_eye_light'))
        .appendField(dd(EYE_STATE_KEYS.map(function (k, i) { return [M(EYE_STATE_MSG[i]), k]; })), 'settingEyeLight')
        .appendField(M('catColour')).appendField(dd(EYE_COLORS.map(function (k) { return [T('color_' + k), k]; })), 'settingColor')
        .appendField(M('id_show_time_during')).appendField(numField(3, 0, 3600, 3, 0.5), 'TIME').appendField(M('id_second'))
        .appendField(M('id_along_with')).appendField(dd([['on', 'on'], ['off', 'off']]), 'alongWith');
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_TTS'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_talk.png', 'tts')).appendField(M('id_show_tts_voice'))
        .appendField(txt(T('tts_default')), 'settingTTSVoice');
      this.appendDummyInput().appendField(hid(''), 'HiddenTTS');
      this.appendDummyInput().appendField(hid(''), 'HiddenTTSVoice');
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_stopVoice'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_stop_talking.png', 'stopvoice')).appendField(M('id_show_stopVoice'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};
    Blockly.Blocks['id_show_playAudio'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_audio2.png', 'audio')).appendField(M('id_play_audio'))
        .appendField(dd(soundOptions()), 'Audio');
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.show);
    }};

    // =====================================================================
    //  SENSORS
    // =====================================================================
    Blockly.Blocks['sensor_infrared_sensor_distance'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_prevent.png', 'infrared')).appendField(M('id_sensor_detection_range'));
      this.appendDummyInput('infrared_sensor_distance').appendField(hid('10'), 'infrared_sensor_distance');
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_gyroscope_angle'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_angle.png', 'gyro')).appendField(M('id_read_robot'))
        .appendField(dd(GYRO_KEYS.map(function (k, i) { return [M(GYRO_MSG[i]), k]; })), 'Angle').appendField(M('id_angle_value'));
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_addSpeed'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_acceleration.png', 'accel')).appendField(M('id_read_robot'))
        .appendField(dd(ACCEL_KEYS.map(function (k, i) { return [M(ACCEL_MSG[i]), k]; })), 'addspeed').appendField(M('id_add_value'));
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_touch_sensor_status'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_touch_sensor.png', 'touch')).appendField(M('id_sensor_touch_sensor'));
      this.appendDummyInput('touch_sensor_input').appendField(dd([['ID-1', '1'], ['ID-2', '2'], ['ID-3', '3'], ['ID-4', '4']]), 'SENSOR_ID')
        .appendField(M('id_sensor_touch_sensor_status'));
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_gyroscope_sensor_angle'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_gyroscope_sensor.png', 'gyro')).appendField(M('id_sensor_gyroscope'));
      this.appendDummyInput('gyro_sensor_input').appendField(dd([['ID-1', '1'], ['ID-2', '2']]), 'SENSOR_ID')
        .appendField(dd(AXIS_KEYS.map(function (k, i) { return [M(AXIS_MSG[i]), k]; })), 'AXIE').appendField(M('id_sensor_angle'));
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_servo_angle'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_servo.png', 'servo')).appendField(M('servo'));
      this.appendDummyInput('servo_input_value').appendField(dd(SERVO_IDS.map(function (id) { return ['#' + id, id]; })), 'SENSOR_ID')
        .appendField(M('id_sensor_angle'));
      this.setOutput(true, 'Number'); this.setColour(C.sensors);
    }};
    Blockly.Blocks['sensor_set_gyrocope_to_zero'] = {init: function () {
      this.setInputsInline(true);
      this.appendDummyInput('images').appendField(img('icon_gyroscope_sensor.png', 'gyro')).appendField(M('id_sensor_set_gyroscope'));
      this.appendDummyInput('gyro_sensor_input').appendField(dd([['ID-1', '1'], ['ID-2', '2']]), 'SENSOR_ID')
        .appendField(M('id_sensor_angle_to_zero'));
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.sensors);
    }};

    // =====================================================================
    //  MATH
    // =====================================================================
    Blockly.Blocks['custom_math_num'] = {init: function () {
      this.appendDummyInput().appendField(numField(0, -100000, 100000, 0, 1), 'NUM');
      this.setOutput(true, 'Number'); this.setColour(C.math);
    }};
    Blockly.Blocks['custom_math_variables_get'] = {init: function () {
      this.setColour(C.math);
      this.appendDummyInput().appendField(txt(defaultVar), 'VAR');
      this.setOutput(true);
    }};
    Blockly.Blocks['custom_math_variables_set'] = {init: function () {
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.appendDummyInput('SET').appendField(M('id_set')).appendField(txt(defaultVar), 'VAR');
      this.appendValueInput('VALUE').setCheck('Number').appendField('=');
      this.setColour(C.math); this.setInputsInline(true);
    }};
    Blockly.Blocks['custom_math_variable_change'] = {init: function () {
      this.appendValueInput('value_input').setCheck('Number').appendField(txt(defaultVar), 'VAR')
        .appendField(dd([['+', 'ADD'], ['-', 'MINUS']]), 'OP');
      this.appendDummyInput();
      this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(C.math);
    }};
    Blockly.Blocks['custom_math_add_minus'] = {init: function () {
      this.appendValueInput('FIRST_EXPRESSION').setCheck('Number');
      this.appendDummyInput().appendField(dd([['+', 'ADD'], ['-', 'MINUS'], ['×', 'MULTIPLY'], ['÷', 'DIVIDE']]), 'OPERATOR');
      this.appendValueInput('SECOND_EXPRESSION').setCheck('Number');
      this.setOutput(true, 'Number'); this.setColour(C.math); this.setInputsInline(true);
    }};
    Blockly.Blocks['custom_math_random_int'] = {init: function () {
      this.jsonInit({
        message0: Blockly.Msg.MATH_RANDOM_INT_TITLE || 'random integer from %1 to %2',
        args0: [{type: 'input_value', name: 'FROM', check: 'Number'}, {type: 'input_value', name: 'TO', check: 'Number'}],
        inputsInline: true, output: 'Number', colour: C.math, tooltip: Blockly.Msg.MATH_RANDOM_INT_TOOLTIP || ''
      });
      this.setColour(C.math);
    }};
    Blockly.Blocks['custom_math_constrain'] = {init: function () {
      this.jsonInit({
        message0: Blockly.Msg.MATH_CONSTRAIN_TITLE || 'constrain %1 low %2 high %3',
        args0: [{type: 'input_value', name: 'VALUE', check: 'Number'}, {type: 'input_value', name: 'LOW', check: 'Number'}, {type: 'input_value', name: 'HIGH', check: 'Number'}],
        inputsInline: true, output: 'Number', colour: C.math, tooltip: Blockly.Msg.MATH_CONSTRAIN_TOOLTIP || ''
      });
      this.setColour(C.math);
    }};
    Blockly.Blocks['custom_math_logic_compare'] = {init: function () {
      this.setColour(C.math); this.setOutput(true, 'Boolean');
      this.appendValueInput('A');
      this.appendValueInput('B').appendField(dd(COMPARE_OP), 'OP');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['custom_math_logic_and'] = {init: function () {
      this.setColour(C.math); this.setOutput(true, 'Boolean');
      this.appendValueInput('A').setCheck('Boolean');
      this.appendValueInput('B').setCheck('Boolean')
        .appendField(dd([[Blockly.Msg.LOGIC_OPERATION_AND || 'and', 'AND'], [Blockly.Msg.LOGIC_OPERATION_OR || 'or', 'OR']]), 'OP');
      this.setInputsInline(true);
    }};
    Blockly.Blocks['custom_math_logic_not'] = {init: function () {
      this.appendValueInput('CUSTOM_MATH_LOGIC_NOT').setCheck('Boolean').appendField(M('id_math_not'));
      this.appendDummyInput();
      this.setOutput(true, 'Boolean'); this.setColour(C.math);
    }};
  }

  // -----------------------------------------------------------------------
  //  Toolbox XML
  // -----------------------------------------------------------------------
  function buildToolbox(mode, MSG, lang, T) {
    var M = function (k, d) { return (MSG && MSG[k] !== undefined && MSG[k] !== '') ? MSG[k] : (d !== undefined ? d : k); };
    function shadowNum(n) { return '<value name="%N%"><shadow type="custom_math_num"><field name="NUM">' + n + '</field></shadow></value>'; }
    var cat = [];
    function add(nameKey, colour, blocks) {
      if (!blocks || !blocks.length) {
        if (mode === 'full') return;
      }
      cat.push('<category name="' + esc(M(nameKey)) + '" colour="' + colour + '">' + (blocks || []).join('') + '</category>');
    }
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function b(type, body) { return '<block type="' + type + '">' + (body || '') + '</block>'; }
    function val(name, n) { return '<value name="' + name + '"><shadow type="custom_math_num"><field name="NUM">' + n + '</field></shadow></value>'; }

    if (mode === 'standard') {
      add('id_start', C.start, [b('program_goto_start'), b('program_goto_phone_condition')]);
      add('id_actions', C.actions, [b('built_action_list'), b('built_action_status_read'), b('stop_programm_move')]);
      add('id_control', C.control, [b('custom_control_if'), b('custom_control_if_else'), b('custom_control_while_do'), b('custom_control_do_while'),
        b('custom_control_wait_for'), b('custom_control_repeat_times', val('CUSTOM_CONTROL_REPEAT_TIMES', 3)), b('custom_control_repeat_infinite_times'),
        b('custom_control_wait_seconds', val('CUSTOM_CONTROL_WAIT_SECONDS', 5000))]);
      add('id_events', C.events, [b('event_mainboard_power'), b('event_phone_pad_tilt')]);
      add('id_show', C.show, [b('id_show_emoji', val('value_input', 3))]);
      add('id_sensors', C.sensors, []);
      add('id_math', C.math, [mathBlocks()]);
    } else {
      add('id_start', C.start, [b('program_goto_start'), b('program_goto_phone_condition'), b('program_goto_touch_condition'),
        b('Infrared_sensor_condition'), b('program_goto_robot_condition'), b('robot_speed_add'), b('Offline_voice_commands'),
        b('direction_phone_condition'), b('direction_robot_condition'), b('program_goto_condition')]);
      add('id_actions', C.actions, [b('built_action_list'), b('built_action_status_read'), b('stop_programm_move'),
        b('movement_servo_change_angle_single', val('ANGLE', 90)), b('movement_servo_change_angle_multi'), b('movement_servo_rotate_circle'),
        b('movement_servo_power_control'), b('movement_servo_status_read'), b('movement_turn_left'), b('movement_turn_right')]);
      add('id_control', C.control, [b('custom_control_if'), b('custom_control_if_else'), b('custom_control_repeat_while_until'),
        b('custom_control_while_do'), b('custom_control_do_while'), b('custom_control_wait_for'),
        b('custom_control_repeat_times', val('CUSTOM_CONTROL_REPEAT_TIMES', 3)), b('custom_control_repeat_infinite_times'),
        b('custom_control_wait_seconds', val('CUSTOM_CONTROL_WAIT_SECONDS', 5000)), b('custom_control_break')]);
      add('id_events', C.events, [b('event_mainboard_power'), b('Infrared_sensor_events'), b('event_infrared_sensor'), b('event_touch_sensor'),
        b('event_gyroscope'), b('event_phone_pad_tilt'), b('event_robot_fall_down'), b('event_robot_state'),
        b('event_robot_accelerated_speed', val('value_input', 0)), b('accelerated_speed_events'), b('offline_commands_events')]);
      add('id_show', C.show, [b('id_show_play_effects', val('value_input', 1)), b('id_show_play_tune'), b('id_show_emoji', val('value_input', 1)),
        b('id_show_scenelight', val('value_input', 1)), b('id_show_led', val('value_input', 3000)), b('id_show_eyelight'),
        b('id_show_TTS'), b('id_show_stopVoice'), b('id_show_playAudio')]);
      add('id_sensors', C.sensors, [b('sensor_infrared_sensor_distance'), b('sensor_gyroscope_sensor_angle'), b('sensor_servo_angle'),
        b('sensor_touch_sensor_status'), b('sensor_gyroscope_angle'), b('sensor_addSpeed'), b('sensor_set_gyrocope_to_zero')]);
      add('id_math', C.math, [mathBlocks()]);
    }
    var helpName = T ? T('help', 'Help') : 'Help';
    cat.push('<category id="a1_help" name="' + esc(helpName) + '" colour="#64748b" custom="A1_HELP"></category>');
    return '<xml>' + cat.join('') + '</xml>';

    function mathBlocks() {
      return [b('custom_math_num'), b('custom_math_variables_get'), b('custom_math_variables_set', val('VALUE', 0)),
        b('custom_math_variable_change', val('value_input', 1)), b('custom_math_add_minus', val('FIRST_EXPRESSION', 1) + val('SECOND_EXPRESSION', 1)),
        b('custom_math_random_int', val('FROM', 1) + val('TO', 100)), b('custom_math_constrain', val('VALUE', 50) + val('LOW', 1) + val('HIGH', 100)),
        b('custom_math_logic_compare'), b('custom_math_logic_and'), b('custom_math_logic_not')].join('');
    }
  }

  // -----------------------------------------------------------------------
  //  Normalise XML exported by the official app (labels -> canonical keys)
  // -----------------------------------------------------------------------
  function preprocessXml(xmlText) {
    var L = global.A1_LANG;
    if (!L) return xmlText;
    var docs;
    try { docs = new DOMParser().parseFromString(xmlText, 'text/xml'); } catch (e) { return xmlText; }
    if (!docs || docs.getElementsByTagName('parsererror').length) return xmlText;
    var langs = [L.msg['zh-hant'], L.msg['en']];
    function lookupLabel(table, value) {
      if (value === undefined || value === null) return value;
      var v = String(value).trim();
      if (Object.prototype.hasOwnProperty.call(table, v)) return table[v];
      var low = v.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(table, low)) return table[low];
      return null;
    }
    function buildMap(keysMsgList, extra) {
      var map = {};
      keysMsgList.forEach(function (pair) {
        var key = pair[0], msgKey = pair[1];
        map[key] = key; map[key.toLowerCase()] = key;
        langs.forEach(function (m) { if (m && m[msgKey]) { map[String(m[msgKey]).trim()] = key; } });
      });
      if (extra) for (var k in extra) { map[k] = extra[k]; map[String(k).toLowerCase()] = extra[k]; }
      return map;
    }
    var phoneMap = buildMap(TILT_KEYS.map(function (k, i) { return [k, TILT_MSG[i]]; }));
    var robotCondMap = buildMap(ROBOT_COND_STATES.map(function (k, i) { return [k, ROBOT_COND_KEYS[i]]; }));
    var robotStateMap = buildMap(ROBOT_STATES.map(function (k, i) { return [k, ROBOT_STATE_KEYS[i]]; }));
    var touchMap = buildMap(TOUCH_STATUS.map(function (k, i) { return [k, TOUCH_MSG[i]]; }), {release: '0', click: '1', db_click: '2', press_hold: '3'});
    var opMap = buildMap([['GT', null], ['LT', null], ['EQ', null], ['NEQ', null]], {'>': 'GT', '<': 'LT', '=': 'EQ', '≠': 'NEQ', '!=': 'NEQ'});
    var gyroMap = buildMap(GYRO_KEYS.map(function (k, i) { return [k, GYRO_MSG[i]]; }), {'前倾角': 'front', '后倾角': 'back', '左倾角': 'left', '右倾角': 'right'});
    var accelMap = buildMap(ACCEL_KEYS.map(function (k, i) { return [k, ACCEL_MSG[i]]; }));
    var axisMap = buildMap(AXIS_KEYS.map(function (k, i) { return [k, AXIS_MSG[i]]; }), {x_axie: 'x', y_axie: 'y', z_axie: 'z', roll: 'x', pitch: 'y', yaw: 'z'});
    var eyeMap = buildMap(EYE_STATE_KEYS.map(function (k, i) { return [k, EYE_STATE_MSG[i]]; }), {'normal': 'normal', 'fast': 'fast', 'slow': 'slow', 'off': 'off'});
    var colorMap = {red: 'red', orange: 'orange', yellow: 'yellow', green: 'green', cyan: 'cyan', blue: 'blue', purple: 'purple', white: 'white',
      '#ff0000': 'red', '#ff7f00': 'orange', '#ffff00': 'yellow', '#00ff00': 'green', '#00ffff': 'cyan', '#0000ff': 'blue', '#8b00ff': 'purple', '#ffffff': 'white',
      '紅色': 'red', '红色': 'red', '橙色': 'orange', '黃色': 'yellow', '黄色': 'yellow', '綠色': 'green', '绿色': 'green', '青色': 'cyan', '藍色': 'blue', '蓝色': 'blue', '紫色': 'purple', '白色': 'white'};
    var accentless = function (s) {
      try { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); } catch (e) { return String(s).toLowerCase(); }
    };
    function setField(block, field, value) {
      if (value === null || value === undefined || !field) return;
      var cur = field.textContent;
      if (cur !== String(value)) field.textContent = String(value);
    }
    function canonSound(val) {
      try {
        var o = JSON.parse(val);
        var entries = (global.A1_DATA && global.A1_DATA.SOUND_ENTRIES) || [];
        var hit = entries.filter(function (e) { return e.key === o.key && (e.type === o.type || o.type === 'audio' || e.key !== 'id_laugh.wav'); })[0]
          || entries.filter(function (e) { return e.key === o.key; })[0];
        if (hit) return JSON.stringify({type: hit.type, key: hit.key, description: hit.msg});
        if (o.key) return JSON.stringify({type: o.type || 'animal', key: o.key, description: o.description || o.key});
      } catch (e) {}
      return null;
    }
    function soundByKey(key) {
      var entries = (global.A1_DATA && global.A1_DATA.SOUND_ENTRIES) || [];
      var hit = entries.filter(function (e) { return e.key === key; })[0];
      return hit ? JSON.stringify({type: hit.type, key: hit.key, description: hit.msg}) : null;
    }

    var topOnlyTypes = {
      program_start: 1, program_goto_phone_condition: 1, program_goto_robot_condition: 1,
      program_goto_touch_condition: 1, Infrared_sensor_condition: 1, direction_phone_condition: 1,
      direction_robot_condition: 1, robot_speed_add: 1, Offline_voice_commands: 1, program_goto_condition: 1
    };
    var holders = [];
    ['next', 'statement'].forEach(function (tag) {
      var list = docs.getElementsByTagName(tag);
      for (var hi = 0; hi < list.length; hi++) holders.push(list[hi]);
    });
    for (var hi2 = holders.length - 1; hi2 >= 0; hi2--) {
      var holder = holders[hi2];
      var childBlock = null;
      for (var cn = holder.firstChild; cn; cn = cn.nextSibling) {
        if (cn.nodeType === 1 && String(cn.tagName).toLowerCase() === 'block') { childBlock = cn; break; }
      }
      if (!childBlock || !topOnlyTypes[childBlock.getAttribute('type')]) continue;
      holder.removeChild(childBlock);
      if (!childBlock.getAttribute('x')) childBlock.setAttribute('x', '40');
      if (!childBlock.getAttribute('y')) childBlock.setAttribute('y', '120');
      docs.documentElement.appendChild(childBlock);
    }

    var blocks = docs.getElementsByTagName('block');
    for (var i = 0; i < blocks.length; i++) {
      var blk = blocks[i], type = blk.getAttribute('type');
      var fields = blk.getElementsByTagName('field');
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j], name = f.getAttribute('name'), v = f.textContent, mapped;
        switch (type + ':' + name) {
          case 'program_goto_phone_condition:TILT_TYPE':
          case 'program_goto_phone_condition:VALUE':
          case 'direction_phone_condition:TILT_TYPE':
          case 'event_phone_pad_tilt:TILT_TYPE':
            mapped = lookupLabel(phoneMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'program_goto_robot_condition:TILT_TYPE':
          case 'program_goto_robot_condition:VALUE':
          case 'direction_robot_condition:TILT_TYPE':
            mapped = lookupLabel(robotCondMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'event_robot_state:State':
            mapped = lookupLabel(robotStateMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'program_goto_touch_condition:STATUS':
          case 'event_touch_sensor:STATUS':
            mapped = lookupLabel(touchMap, v); if (mapped !== null) setField(blk, f, mapped); break;
          case 'program_goto_touch_condition:VALUE':
          case 'program_goto_robot_condition:VALUE_SKIP':
            break;
          case 'event_gyroscope:TILT':
          case 'sensor_gyroscope_angle:Angle':
          case 'sensor_addSpeed:addspeed':
          case 'event_robot_accelerated_speed:AddSpeed':
            if (type === 'event_gyroscope' || type === 'sensor_gyroscope_angle') { mapped = lookupLabel(gyroMap, v); }
            else { mapped = lookupLabel(accelMap, v); }
            if (mapped) setField(blk, f, mapped); break;
          case 'sensor_gyroscope_sensor_angle:AXIE':
            mapped = lookupLabel(axisMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'id_show_eyelight:settingEyeLight':
            mapped = lookupLabel(eyeMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'id_show_eyelight:settingColor':
            mapped = lookupLabel(colorMap, v) || lookupLabel(colorMap, accentless(v)); if (mapped) setField(blk, f, mapped); break;
          case 'program_goto_condition:SENSOR':
            mapped = lookupLabel(buildMap([['Infrared', 'id_sensor_IR_sensor'], ['Touch', 'id_sensor_touch_sensor'], ['phone', 'phone_pad'], ['touch', 'touch_sensor'], ['Infrared', 'ir_sensor']]), v);
            if (mapped) setField(blk, f, mapped); break;
          case 'program_goto_phone_condition:SENSOR': setField(blk, f, 'phone'); break;
          case 'program_goto_robot_condition:SENSOR': setField(blk, f, 'robot'); break;
          case 'program_goto_touch_condition:SENSOR': setField(blk, f, 'touch'); break;
          case 'program_goto_touch_condition:OP':
          case 'program_goto_phone_condition:OP': setField(blk, f, 'EQ'); break;
          case 'program_goto_condition:OP':
          case 'event_infrared_sensor:OP':
          case 'event_gyroscope:OP':
          case 'Infrared_sensor_events:INFRARED_SENSOR':
          case 'robot_speed_add:OP':
          case 'robot_speed_add:INFRARED_SENSOR':
          case 'event_robot_accelerated_speed:OP':
            mapped = lookupLabel(opMap, v); if (mapped) setField(blk, f, mapped); break;
          case 'event_infrared_sensor:DISTANCE':
          case 'program_goto_condition:VALUE':
          case 'robot_speed_add:VALUE':
            setField(blk, f, v.trim()); break;
          case 'id_show_emoji:Effect':
          case 'id_show_play_effects:Effect':
          case 'id_show_playAudio:Audio':
            mapped = canonSound(v); if (mapped) setField(blk, f, mapped); break;
          case 'built_action_status_read:Effect':
            try { var e = JSON.parse(v); setField(blk, f, JSON.stringify({key: e.key})); } catch (err) { if (WALK_KEYS.indexOf(v) >= 0) setField(blk, f, JSON.stringify({key: v})); } break;
          case 'built_action_list:MODE':
            var av = String(v).replace(/^[@#%]/, '').split(',')[0].trim();
            var match = BUILTIN_ACTIONS.filter(function (x) { return x.toLowerCase() === av.toLowerCase(); })[0];
            setField(blk, f, match || av); break;
          case 'id_show_led:Light':
            try { setField(blk, f, JSON.stringify(global.A1_DATA.normalizeLed(v))); } catch (err) {} break;
          case 'id_show_scenelight:Emotion':
          case 'id_show_scenelight:Effect':
            try { setField(blk, f, JSON.stringify(global.A1_DATA.normalizeScene(v))); } catch (err) {} break;
          case 'movement_servo_rotate_circle:servoGroup':
            try { var ra = JSON.parse(v); if (Array.isArray(ra)) setField(blk, f, JSON.stringify(ra)); } catch (err) {} break;
          case 'movement_servo_power_control:servoGroup':
            try { var pa = JSON.parse(v); if (Array.isArray(pa)) setField(blk, f, JSON.stringify(pa)); } catch (err) {} break;
          case 'id_show_TTS:HiddenTTS':
            try { var t = JSON.parse(v); if (t.cutStr || t.text) { var vis = blk.getElementsByTagName('field'); for (var q = 0; q < vis.length; q++) if (vis[q].getAttribute('name') === 'settingTTSVoice' && (!vis[q].textContent || vis[q].textContent === vis[q].getAttribute('data-default'))) setField(blk, vis[q], t.cutStr || t.text); } } catch (err) {} break;
          case 'id_show_TTS:HiddenTTSVoice':
            setField(blk, f, v); break;
          case 'program_goto_start:PROGRAM_BRANCH': break;
          default:
            if (name === 'STATUS' && (type === 'custom_control' || type === 'event_touch_sensor')) { mapped = lookupLabel(touchMap, v); if (mapped !== null) setField(blk, f, mapped); }
        }
      }
      // sync hidden condition mirrors
      if (type === 'program_goto_phone_condition') {
        var tt = getField(blk, 'TILT_TYPE'); if (tt) { setField(blk, getField(blk, 'VALUE'), tt); }
      }
      if (type === 'program_goto_robot_condition') {
        var rt = getField(blk, 'TILT_TYPE'); if (rt) setField(blk, getField(blk, 'VALUE'), rt);
      }
      if (type === 'program_goto_touch_condition') {
        var st = getField(blk, 'STATUS'); if (st) setField(blk, getField(blk, 'VALUE'), st);
      }
      if (type === 'Offline_voice_commands') {
        var oe = getField(blk, 'offlineEvent'); if (oe && !getField(blk, 'VALUE')) setField(blk, getField(blk, 'VALUE'), oe);
      }
    }
    try { return new XMLSerializer().serializeToString(docs); } catch (e) { return xmlText; }
    function getField(b, n) { var fs = b.children; for (var k = 0; k < fs.length; k++) if (fs[k].tagName === 'field' && fs[k].getAttribute('name') === n) return fs[k]; return null; }
  }

  global.A1BL = {
    register: register,
    buildToolbox: buildToolbox,
    preprocessXml: preprocessXml,
    C: C,
    SERVO_IDS: SERVO_IDS,
    LIGHT_IDS: LIGHT_IDS,
    LED_EMOTION_KEYS: LED_EMOTION_KEYS,
    EYE_HEX: EYE_HEX,
    WALK_NAMES: WALK_NAMES,
    ROBOT_STATES: ROBOT_STATES,
    ROBOT_COND_STATES: ROBOT_COND_STATES,
    TILT_KEYS: TILT_KEYS,
    ACCEL_KEYS: ACCEL_KEYS,
    GYRO_KEYS: GYRO_KEYS,
    AXIS_KEYS: AXIS_KEYS,
    TOUCH_STATUS: TOUCH_STATUS,
    EYE_STATE_KEYS: EYE_STATE_KEYS
  };
})(window);
