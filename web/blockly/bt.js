/* Alpha 1S / 1P / 1E Bluetooth SPP protocol over Web Serial.
 * Packet framing follows the official Alpha+1 app (see PROTOCOL.md):
 *   FB BF LEN CMD PARAM... CHK ED
 * Classic Bluetooth SPP cannot be reached with Web Bluetooth; browsers can
 * open the OS-paired SPP virtual COM port through the Web Serial API.
 */
(function (root) {
  'use strict';

  var SOF1 = 0xFB, SOF2 = 0xBF, END = 0xED;
  var CMD = {
    HANDSHAKE: 0x01, GET_ACTION_FILE: 0x02, PLAY_ACTION: 0x03, STOP_PLAY: 0x05,
    VOICE: 0x06, PAUSE: 0x07, KEEP_ALIVE: 0x08, READ_STATUS: 0x0A, VOLUME: 0x0B,
    SERVO_OFF_ALL: 0x0C, LIGHT: 0x0D, ADJUST_TIME: 0x0E, READ_SOFTWARE: 0x11,
    READ_BATTERY: 0x18, READ_HARDWARE: 0x20, SET_ACTION_DEFAULT: 0x21,
    CTRL_ALL_ENGINE: 0x23, CTRL_ONE_ENGINE: 0x24, READ_ALL_ENGINE: 0x25,
    ACTION_FINISH: 0x31, PLAY_SOUND: 0x60, SET_LED_LIGHT: 0x61, PLAY_SPEECH: 0x62,
    PLAY_EMOJI: 0x63, STOP_VOICE: 0x64, STOP_LED_LIGHT: 0x65, STOP_EMOJI: 0x69,
    HANDSHAKE_B7: 0xB7
  };

  // ---------------------------------------------------------------------
  //  Framing (matches ProtocolPacket.packetData / setData_ in the app)
  // ---------------------------------------------------------------------
  function toBytes(v) {
    if (!v) return [];
    if (v instanceof Uint8Array) return Array.prototype.slice.call(v);
    if (Array.isArray(v)) return v.slice();
    return Array.prototype.slice.call(v);
  }
  function encodePacket(cmd, param) {
    cmd &= 0xFF;
    var p = toBytes(param);
    // 0x02 / 0x14 have one extra byte in the official overhead (length prefix / trailing 0x01).
    var nTotal = (cmd === CMD.GET_ACTION_FILE || cmd === 0x14) ? 7 : 6;
    var size = p.length ? nTotal + p.length : nTotal + 1;
    var out = [SOF1, SOF2, (size - 1) & 0xFF, cmd];
    if (!p.length) {
      out.push(0x00);
    } else {
      if (cmd === CMD.GET_ACTION_FILE) out.push(p.length & 0xFF);
      for (var i = 0; i < p.length; i++) out.push(p[i] & 0xFF);
    }
    if (cmd === 0x14) out.push(0x01);
    var sum = 0;
    for (var j = 2; j < out.length; j++) sum += out[j];
    out.push(sum & 0xFF);
    out.push(END);
    while (out.length < size) out.push(0x00);
    return new Uint8Array(out);
  }

  function PacketParser() { this.buf = new Uint8Array(0); }
  PacketParser.prototype.feed = function (chunk) {
    var incoming = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk || []);
    var merged = new Uint8Array(this.buf.length + incoming.length);
    merged.set(this.buf, 0); merged.set(incoming, this.buf.length);
    this.buf = merged;
    var out = [];
    while (true) {
      var buf = this.buf;
      var start = -1;
      for (var k = 0; k < buf.length - 1; k++) {
        if (buf[k] === SOF1 && buf[k + 1] === SOF2) { start = k; break; }
      }
      if (start < 0) {
        if (buf.length && buf[buf.length - 1] === SOF1) this.buf = buf.slice(buf.length - 1);
        else this.buf = new Uint8Array(0);
        break;
      }
      if (start) this.buf = buf.slice(start);
      buf = this.buf;
      if (buf.length < 3) break;
      var total = buf[2] + 1;
      if (total < 7) { this.buf = buf.slice(2); continue; }
      if (buf.length < total) break;
      var chk = 0;
      for (var s = 2; s < total - 2; s++) chk += buf[s];
      if (buf[total - 1] !== END || (chk & 0xFF) !== buf[total - 2]) { this.buf = buf.slice(2); continue; }
      out.push({cmd: buf[3], param: Array.prototype.slice.call(buf.subarray(4, total - 2))});
      this.buf = buf.slice(total);
    }
    return out;
  };

  // ---------------------------------------------------------------------
  //  Text encoding (GBK for Alpha 1S / 1P, UTF-8 for Alpha 1E)
  // ---------------------------------------------------------------------
  var gbkMap = null;
  function getGbkMap() {
    if (gbkMap) return gbkMap;
    gbkMap = new Map();
    var dec;
    try { dec = new TextDecoder('gbk'); } catch (e) { return gbkMap; }
    for (var lead = 0x81; lead <= 0xFE; lead++) {
      for (var trail = 0x40; trail <= 0xFE; trail++) {
        if (trail === 0x7F) continue;
        var s = dec.decode(new Uint8Array([lead, trail]));
        if (s && s.length === 1 && s !== '\uFFFD' && !gbkMap.has(s)) gbkMap.set(s, [lead, trail]);
      }
    }
    return gbkMap;
  }
  function encodeText(str, encoding) {
    str = String(str === undefined || str === null ? '' : str);
    if (!encoding || /utf-?8/i.test(encoding)) return new TextEncoder().encode(str);
    var map = getGbkMap(), out = [];
    var chars = Array.from(str);
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i], cp = ch.codePointAt(0);
      if (cp < 0x80) out.push(cp);
      else {
        var pair = map.get(ch);
        if (pair) { out.push(pair[0], pair[1]); }
        else out.push(0x3F);
      }
    }
    return new Uint8Array(out);
  }
  function decodeText(bytes, encoding) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(toBytes(bytes));
    var end = arr.length;
    while (end > 0 && arr[end - 1] === 0) end--;
    var sub = arr.subarray(0, end);
    try { return new TextDecoder(encoding || 'gbk').decode(sub); }
    catch (e) {
      try { return new TextDecoder('utf-8').decode(sub); } catch (e2) { return ''; }
    }
  }

  // ---------------------------------------------------------------------
  //  Controller
  // ---------------------------------------------------------------------
  function createBT() {
    var bt = {
      state: 'disconnected',
      name: '', hardware: '', software: '', battery: null, charging: null,
      encoding: 'gbk', status: {},
      port: null, reader: null, writer: null, parser: new PacketParser(),
      waiters: [], listeners: {state: [], info: [], packet: [], battery: [], action: []},
      keepTimer: 0, pollTimer: 0, lastSend: 0, writeChain: Promise.resolve(),
      closing: false, error: ''
    };

    function supported() {
      try { return !!(root.navigator && root.navigator.serial); } catch (e) { return false; }
    }
    function isConnected() { return bt.state === 'connected'; }
    function getInfo() {
      return {
        state: bt.state, name: bt.name, hardware: bt.hardware, software: bt.software,
        battery: bt.battery, charging: bt.charging, encoding: bt.encoding,
        status: bt.status, error: bt.error, supported: supported()
      };
    }
    function on(evt, fn) {
      if (!bt.listeners[evt]) bt.listeners[evt] = [];
      bt.listeners[evt].push(fn);
      return function () { off(evt, fn); };
    }
    function off(evt, fn) {
      var arr = bt.listeners[evt]; if (!arr) return;
      var i = arr.indexOf(fn); if (i >= 0) arr.splice(i, 1);
    }
    function emit(evt, data) {
      var arr = bt.listeners[evt]; if (!arr) return;
      arr.slice().forEach(function (fn) { try { fn(data); } catch (e) { console.warn('A1BT listener error', e); } });
    }
    function notifyInfo() { emit('info', getInfo()); }
    function setState(s, err) {
      bt.state = s; bt.error = err ? String(err.message || err) : '';
      emit('state', getInfo());
      notifyInfo();
    }

    // -- waiters -----------------------------------------------------------
    function removeWaiter(w) {
      var i = bt.waiters.indexOf(w); if (i >= 0) bt.waiters.splice(i, 1);
    }
    function waitAny(cmds, timeoutMs) {
      return new Promise(function (resolve) {
        var done = false;
        var waiter = {
          cmds: cmds,
          resolve: function (val) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            removeWaiter(waiter);
            resolve(val);
          }
        };
        var timer = setTimeout(function () { waiter.resolve(null); }, Math.max(1, timeoutMs || 2000));
        bt.waiters.push(waiter);
      });
    }
    function failWaiters() {
      bt.waiters.slice().forEach(function (w) { w.resolve(null); });
    }
    function request(cmd, param, timeoutMs) {
      var p = waitAny([cmd], timeoutMs || 2000);
      send(cmd, param);
      return p.then(function (r) { return r ? r.param : null; });
    }

    // -- raw IO ------------------------------------------------------------
    function send(cmd, param) {
      if (!bt.writer || bt.closing) return false;
      var pkt = encodePacket(cmd, param);
      bt.lastSend = Date.now();
      emit('packet', {dir: 'out', cmd: cmd, param: toBytes(param)});
      bt.writeChain = bt.writeChain.then(function () {
        if (!bt.writer || bt.closing) throw new Error('port closed');
        return bt.writer.write(pkt);
      }).catch(function (e) {
        if (!bt.closing && bt.state === 'connected') emit('writeerror', e);
      });
      return true;
    }

    function parseBattery(param) {
      if (!param || param.length < 4) return;
      bt.charging = param[2] === 1;
      bt.battery = param[3];
      emit('battery', {percent: bt.battery, charging: bt.charging});
      notifyInfo();
    }
    function onPacket(cmd, param) {
      emit('packet', {dir: 'in', cmd: cmd, param: param});
      if (cmd === CMD.READ_BATTERY) parseBattery(param);
      else if (cmd === CMD.READ_STATUS) {
        if (param.length >= 2) {
          bt.status[param[0]] = param[1];
          notifyInfo();
        }
      } else if (cmd === CMD.ACTION_FINISH) {
        emit('action', {name: decodeText(param, bt.encoding)});
      }
      var ws = bt.waiters.slice();
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i];
        if (w.cmds.indexOf(cmd) >= 0) { w.resolve({cmd: cmd, param: param}); break; }
      }
    }
    function onData(chunk) {
      var pkts = bt.parser.feed(chunk);
      for (var i = 0; i < pkts.length; i++) onPacket(pkts[i].cmd, pkts[i].param);
    }

    function clearTimers() {
      if (bt.keepTimer) { clearInterval(bt.keepTimer); bt.keepTimer = 0; }
      if (bt.pollTimer) { clearInterval(bt.pollTimer); bt.pollTimer = 0; }
    }
    function startKeepalive() {
      clearTimers();
      // Official app: keep-alive (0x08) and battery poll (0x18 {04}) every 2 s.
      bt.keepTimer = setInterval(function () {
        if (!bt.connected()) return;
        send(CMD.KEEP_ALIVE);
      }, 2000);
      bt.pollTimer = setInterval(function () {
        if (!bt.connected()) return;
        send(CMD.READ_BATTERY, [0x04]);
      }, 2000);
    }
    bt.connected = function () { return bt.state === 'connected'; };

    async function closeConnection(sendStop) {
      bt.closing = true;
      clearTimers();
      failWaiters();
      if (sendStop && bt.writer) {
        try {
          var pkt = encodePacket(CMD.STOP_PLAY);
          await bt.writeChain.then(function () {
            if (bt.writer) return bt.writer.write(pkt);
          });
        } catch (e) {}
      }
      try { if (bt.reader) await bt.reader.cancel(); } catch (e) {}
      try { if (bt.reader) bt.reader.releaseLock(); } catch (e) {}
      bt.reader = null;
      try { if (bt.writer) bt.writer.releaseLock(); } catch (e) {}
      bt.writer = null;
      try { if (bt.port) await bt.port.close(); } catch (e) {}
      bt.port = null;
      bt.writeChain = Promise.resolve();
      bt.parser = new PacketParser();
    }
    function resetInfo() {
      bt.name = ''; bt.hardware = ''; bt.software = ''; bt.battery = null; bt.charging = null;
      bt.encoding = 'gbk'; bt.status = {}; bt.lastSend = 0;
    }
    async function handleLost(err) {
      if (bt.closing) return;
      await closeConnection(false);
      resetInfo();
      setState('disconnected', err || 'connection lost');
    }
    function startReadLoop() {
      (async function () {
        try {
          while (bt.reader) {
            var res = await bt.reader.read();
            if (res.done) break;
            if (res.value && res.value.length) onData(res.value);
          }
          if (!bt.closing) handleLost();
        } catch (e) {
          if (!bt.closing) handleLost(e);
        }
      })();
    }

    async function handshake() {
      send(CMD.HANDSHAKE);
      var deadline = Date.now() + 10000;
      var nameParam = null;
      while (Date.now() < deadline) {
        var w = await waitAny([CMD.HANDSHAKE, CMD.HANDSHAKE_B7], Math.min(1000, Math.max(1, deadline - Date.now())));
        if (!w) { send(CMD.HANDSHAKE); continue; }
        if (w.cmd === CMD.HANDSHAKE_B7) { send(CMD.HANDSHAKE); continue; }
        var nm = decodeText(w.param, 'gbk');
        if (!nm || !nm.replace(/\0/g, '').trim()) continue; // ignore empty/echo packets
        nameParam = w.param;
        bt.name = nm;
        break;
      }
      if (!nameParam) throw new Error('handshake timeout');
      // time sync: [year%100, month, day, hour, minute, second]
      var d = new Date();
      send(CMD.ADJUST_TIME, [d.getFullYear() % 100, d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]);
      await waitAny([CMD.ADJUST_TIME], 1200);
      var sw = await request(CMD.READ_SOFTWARE, [0x00], 1200);
      if (sw) bt.software = decodeText(sw, 'ascii');
      var hw = await request(CMD.READ_HARDWARE, [0x00], 1200);
      if (hw) {
        bt.hardware = decodeText(hw, 'ascii');
        if (/1e/i.test(bt.hardware)) bt.encoding = 'utf-8';
      }
      var bat = await request(CMD.READ_BATTERY, [0x04], 1500);
      if (bat) parseBattery(bat);
      send(CMD.READ_STATUS, [0x00]);
      bt.status = {};
      setState('connected');
      startKeepalive();
      notifyInfo();
    }

    async function connect() {
      if (bt.state === 'connecting') return getInfo();
      if (bt.state === 'connected') return getInfo();
      if (!supported()) {
        var err = new Error('unsupported');
        err.code = 'unsupported';
        throw err;
      }
      bt.closing = false;
      setState('connecting');
      var port;
      try {
        port = await root.navigator.serial.requestPort();
      } catch (e) {
        setState('disconnected');
        throw e;
      }
      try {
        bt.port = port;
        bt.parser = new PacketParser();
        await port.open({ baudRate: 115200, bufferSize: 1024 });
        bt.reader = port.readable.getReader();
        bt.writer = port.writable.getWriter();
        bt.writeChain = Promise.resolve();
        resetInfo();
        startReadLoop();
        await handshake();
        return getInfo();
      } catch (e) {
        await closeConnection(false);
        resetInfo();
        setState('disconnected', e);
        throw e;
      }
    }

    async function disconnect() {
      if (bt.state === 'disconnected' && !bt.port) return;
      await closeConnection(true);
      resetInfo();
      setState('disconnected');
    }

    // -- high-level official commands -------------------------------------
    function sendFrame(angles, moveMs, totalMs) {
      if (!isConnected()) return false;
      var payload = new Uint8Array(19);
      for (var i = 0; i < 16; i++) {
        var a = angles && angles[i] !== undefined && angles[i] !== null ? Number(angles[i]) : 90;
        payload[i] = Math.max(0, Math.min(255, Math.round(a))) & 0xFF;
      }
      var mv = Math.round((toNum(moveMs)) / 20);
      var tt = Math.round((totalMs === undefined || totalMs === null ? toNum(moveMs) : toNum(totalMs)) / 20);
      payload[16] = Math.max(0, Math.min(255, mv)) & 0xFF;
      tt = Math.max(0, Math.min(0xFFFF, tt));
      payload[17] = (tt >> 8) & 0xFF;
      payload[18] = tt & 0xFF;
      return send(CMD.CTRL_ALL_ENGINE, payload);
    }
    function toNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function stop() { return send(CMD.STOP_PLAY); }
    function pause(resume) { return send(CMD.PAUSE, [resume ? 1 : 0]); }
    function stopVoice() { return send(CMD.STOP_VOICE); }
    function stopLed() { return send(CMD.STOP_LED_LIGHT); }
    function stopEmoji() { return send(CMD.STOP_EMOJI); }
    function servoOff(id) { return send(CMD.CTRL_ONE_ENGINE, [clampInt(id, 1, 16)]); }
    function servoOffAll() { return send(CMD.SERVO_OFF_ALL); }
    function setLed(mode, r, g, b, time) {
      return send(CMD.SET_LED_LIGHT, [clampInt(mode, 0, 255), clampInt(r, 0, 255), clampInt(g, 0, 255), clampInt(b, 0, 255), clampInt(time, 0, 255)]);
    }
    function resetDefaultAction() { return send(CMD.SET_ACTION_DEFAULT, [0x00]); }
    function playAction(path) {
      if (!isConnected()) return false;
      // Make sure the path starts with action/ and ends with .hts like the app.
      path = String(path || '');
      if (path.indexOf('/') < 0) path = 'action/' + path + (/\.hts$/i.test(path) ? '' : '.hts');
      return send(CMD.PLAY_ACTION, encodeText(path, bt.encoding));
    }
    function clampInt(v, a, b) { v = Math.round(Number(v) || 0); return Math.max(a, Math.min(b, v)); }

    // -- offline self-test -------------------------------------------------
    function hex(u8) {
      return Array.prototype.map.call(u8, function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join(' ');
    }
    function selfTest() {
      var failures = [];
      function eq(name, got, want) { if (got !== want) failures.push(name + ': got ' + got + ' want ' + want); }
      eq('handshake', hex(encodePacket(0x01)), 'fb bf 06 01 00 07 ed');
      eq('time', hex(encodePacket(0x0E, [0x1A, 0x0C, 0x1E, 0x01, 0x17, 0x2D])), 'fb bf 0b 0e 1a 0c 1e 01 17 2d a2 ed');
      eq('stop', hex(encodePacket(0x05)), 'fb bf 06 05 00 0b ed');
      eq('pause', hex(encodePacket(0x07, [0x00])), 'fb bf 06 07 00 0d ed');
      eq('resume', hex(encodePacket(0x07, [0x01])), 'fb bf 06 07 01 0e ed');
      eq('battery', hex(encodePacket(0x18, [0x04])), 'fb bf 06 18 04 22 ed');
      eq('status', hex(encodePacket(0x0A, [0x00])), 'fb bf 06 0a 00 10 ed');
      eq('list', hex(encodePacket(0x02, encodeText('action', 'gbk'))), 'fb bf 0c 02 06 61 63 74 69 6f 6e 92 ed');
      eq('play', hex(encodePacket(0x03, encodeText('action/default.hts', 'gbk'))), 'fb bf 17 03 61 63 74 69 6f 6e 2f 64 65 66 61 75 6c 74 2e 68 74 73 29 ed');
      eq('led', hex(encodePacket(0x61, [0x01, 0xFF, 0x00, 0x00, 0x0A])), 'fb bf 0a 61 01 ff 00 00 0a 75 ed');
      eq('stream', hex(encodePacket(0x23, [0x5A,0x5A,0x5A,0x5A,0x5A,0x5A,0x5A,0x3C,0x4C,0x6E,0x5A,0x5A,0x78,0x68,0x46,0x5A,0x32,0x00,0x32])), 'fb bf 18 23 5a 5a 5a 5a 5a 5a 5a 3c 4c 6e 5a 5a 78 68 46 5a 32 00 32 3f ed');
      var parser = new PacketParser();
      var pkts = parser.feed(new Uint8Array([0x00, 0xFB].concat(Array.prototype.slice.call(encodePacket(0x05)), Array.prototype.slice.call(encodePacket(0x18, [0x04])))));
      eq('parse-count', pkts.length, 2);
      eq('parse-cmd', pkts[0] && pkts[0].cmd, 0x05);
      eq('parse-param', pkts[1] && pkts[1].param.join(','), '4');
      eq('gbk-decode', decodeText([0xBA, 0xC3], 'gbk'), '好');
      eq('gbk-encode', Array.from(encodeText('好', 'gbk')).join(','), '186,195');
      return {ok: failures.length === 0, failures: failures};
    }

    bt.supported = supported;
    bt.isConnected = isConnected;
    bt.getInfo = getInfo;
    bt.on = on;
    bt.off = off;
    bt.connect = connect;
    bt.disconnect = disconnect;
    bt.send = send;
    bt.request = request;
    bt.sendFrame = sendFrame;
    bt.stop = stop;
    bt.pause = pause;
    bt.stopVoice = stopVoice;
    bt.stopLed = stopLed;
    bt.stopEmoji = stopEmoji;
    bt.servoOff = servoOff;
    bt.servoOffAll = servoOffAll;
    bt.setLed = setLed;
    bt.resetDefaultAction = resetDefaultAction;
    bt.playAction = playAction;
    bt.encodeText = encodeText;
    bt.decodeText = decodeText;
    bt.encodePacket = encodePacket;
    bt.PacketParser = PacketParser;
    bt.selfTest = selfTest;
    bt.CMD = CMD;

    if (root.navigator && root.navigator.serial && root.navigator.serial.addEventListener) {
      try {
        root.navigator.serial.addEventListener('disconnect', function (ev) {
          if (bt.port && ev && ev.target === bt.port) handleLost(new Error('device disconnected'));
        });
      } catch (e) {}
    }
    return bt;
  }

  root.A1BT = createBT();
  if (typeof module !== 'undefined' && module.exports) module.exports = root.A1BT;
})(typeof window !== 'undefined' ? window : globalThis);
