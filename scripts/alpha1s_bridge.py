#!/usr/bin/env python3
"""Alpha 1S / 1P / 1E Bluetooth SPP bridge (stdlib only, pyserial optional for --port).

Protocol reverse-engineered from the official Alpha+1 3.2.1.0 APK
(com.ubt.alpha1s / com.ubtechinc.base); see PROTOCOL.md.  NOT tested on real
hardware - start with read-only commands such as `info` and `list`.

Examples:
  python scripts/alpha1s_bridge.py --mac AA:BB:CC:DD:EE:FF info
  python scripts/alpha1s_bridge.py --port COM5 list
  python scripts/alpha1s_bridge.py --port COM5 upload web/actions/Celebrate.hts
  python scripts/alpha1s_bridge.py --port COM5 play Celebrate
  python scripts/alpha1s_bridge.py --port COM5 stream web/actions/Celebrate.hts --loop
  python scripts/alpha1s_bridge.py --self-test
"""
from __future__ import annotations

import argparse
import collections
import os
import socket
import struct
import sys
import threading
import time

SOF = b"\xfb\xbf"
END = 0xED
CHUNK = 245
SPP_UUID = "00001101-0000-1000-8000-00805F9B34FB"

# ConstValue in com.ubtechinc.base.ConstValue
DV_HANDSHAKE = 0x01
DV_GETACTIONFILE = 0x02
DV_PLAYACTION = 0x03
DV_STOPPLAY = 0x05
DV_VOICE = 0x06
DV_PAUSE = 0x07
DV_XT = 0x08
DV_MODIFYNAME = 0x09
DV_READSTATUS = 0x0A
DV_VOLUME = 0x0B
DV_DIAODIAN = 0x0C
DV_LIGHT = 0x0D
DV_ADJUST_TIME = 0x0E
DV_READ_ALARM = 0x0F
DV_WRITE_ALARM = 0x10
DV_READ_SOFTWARE_VERSION = 0x11
DV_DELETE_FILE = 0x12
DV_MODIFY_FILENAME = 0x13
DV_FILE_UPLOAD_START = 0x14
DV_FILE_UPLOADING = 0x15
DV_FILE_UPLOAD_END = 0x16
DV_FILE_UPLOAD_CANCEL = 0x17
DV_READ_BATTERY = 0x18
DV_READ_HARDWARE_VERSION = 0x20
DV_SET_ACTION_DEFAULT = 0x21
CTRL_ALL_ENGINE = 0x23
CTRL_ONE_ENGINE = 0x24
READ_ALL_ENGINE = 0x25
DV_ACTION_FINISH = 0x31
SET_PLAYING_CHARGING = 0x32
DV_SET_PLAY_SOUND = 0x60
DV_SET_LED_LIGHT = 0x61
DV_SET_PLAY_SPEECH = 0x62
DV_SET_PLAY_EMOJI = 0x63
DV_SET_STOP_VOICE = 0x64
DV_SET_STOP_LED_LIGHT = 0x65
DV_SET_STOP_EMOJI = 0x69
DV_READ_INFRARED_DISTANCE = 0x50
DV_READ_ROBOT_GYROSCOPE_DATA = 0x52
DV_READ_ROBOT_FALL_DOWN = 0x53
DV_READ_ROBOT_ACCELERATION = 0x54
DV_TAP_HEAD = 0x70
DV_FALL_DOWN = 0x71
UV_GETACTIONFILE = 0x80
UV_STOPACTIONFILE = 0x81
DV_READ_BLUETOOTH_VERSION = 0x9A
DV_HANDSHAKE_B_SEVEN = 0xB7

LED_COLORS = {
    "red": (255, 0, 0),
    "orange": (255, 127, 0),
    "yellow": (255, 255, 0),
    "green": (0, 255, 0),
    "cyan": (0, 255, 255),
    "blue": (0, 0, 255),
    "purple": (255, 0, 255),
    "white": (255, 255, 255),
}
LED_MODES = {"normal": 1, "fast": 2, "slow": 3, "off": 4}


# ---------------------------------------------------------------------------
# Framing (ProtocolPacket.java)

def encode_packet(cmd: int, param: bytes = b"") -> bytes:
    """Encode one packet exactly like ProtocolPacket.packetData().

    Normal packet: FB BF LEN CMD PARAM CHK ED, LEN = total - 1, CHK = sum(LEN..PARAM).
    No param -> one 0x00 padding byte so PARAM is always non-empty.
    Quirks kept for compatibility:
      cmd 0x02 (list): an extra param-length byte precedes PARAM; +1 in LEN.
      cmd 0x14 (upload start): one trailing 0x01 byte is appended; +1 in LEN.
      cmd 0x02 with no param: the app returns an 8-byte array with a trailing 0x00.
    """
    param = bytes(param or b"")
    cmd &= 0xFF
    n_total = 7 if cmd in (DV_GETACTIONFILE, DV_FILE_UPLOAD_START) else 6
    size = n_total + 1 if not param else n_total + len(param)
    out = bytearray([0xFB, 0xBF, (size - 1) & 0xFF, cmd])
    if not param:
        out.append(0x00)
    else:
        if cmd == DV_GETACTIONFILE:
            out.append(len(param) & 0xFF)
        out.extend(param)
    if cmd == DV_FILE_UPLOAD_START:
        out.append(0x01)
    out.append(sum(out[2:]) & 0xFF)
    out.append(END)
    if len(out) < size:            # cmd 0x02 with empty param (app quirk)
        out.extend(b"\x00" * (size - len(out)))
    return bytes(out)


class PacketParser:
    """Byte stream -> (cmd, param) packets, same framing as ProtocolPacket.setData_()."""

    def __init__(self) -> None:
        self.buf = bytearray()

    def feed(self, data: bytes):
        self.buf.extend(data)
        out = []
        while True:
            i = self.buf.find(SOF)
            if i < 0:
                # keep a possible trailing 0xFB for the next read
                if self.buf and self.buf[-1] == 0xFB:
                    del self.buf[:-1]
                else:
                    self.buf.clear()
                break
            if i:
                del self.buf[:i]
            if len(self.buf) < 3:
                break
            length = self.buf[2]
            total = length + 1
            if total < 7:
                del self.buf[:2]
                continue
            if len(self.buf) < total:
                break
            frame = bytes(self.buf[:total])
            if frame[-1] != END or (sum(frame[2:-2]) & 0xFF) != frame[-2]:
                del self.buf[:2]
                continue
            del self.buf[:total]
            out.append((frame[3], frame[4:-2]))
        return out


# ---------------------------------------------------------------------------
# .hts files and upload helpers

def parse_hts(data: bytes):
    """Return the valid 33-byte frames of an .hts file (zero header/footer skipped)."""
    frames = []
    for i in range(0, len(data) - 32, 33):
        b = data[i:i + 33]
        if b[:3] != b"\xfb\xbf\x01":
            continue
        frames.append(b)
    return frames


def frame_angles(frame: bytes):
    return list(frame[8:24])


def frame_timing_ms(frame: bytes):
    """(move_ms, total_ms): byte 28 = eng_time, bytes 29-30 big-endian = totle_time, unit 20 ms.

    Matches `FrameActionInfo.getData()` / `libHtsHelper` (`ReadFrameDataFromBufPcm`).
    The native writer subtracts 40 ms from totle_time (when >= 60 ms) before storing.
    """
    move = frame[28] * 20
    total = ((frame[29] << 8) | frame[30]) * 20
    return move, total


def stream_frames(frames):
    """Yield (19-byte 0x23 payload, move_ms) using the raw .hts frame bytes.

    `libHtsHelper` / `FrameActionInfo` pass angle bytes 0..255 straight through
    (no clamping or sentinel handling), so the payload is frame[8:24] + frame[28:31].
    The web player clamps >180 to 180 only for display.
    """
    for frame in frames:
        yield bytes(frame[8:24]) + bytes(frame[28:31]), frame[28] * 20


def stream_payload(frame: bytes, angles=None) -> bytes:
    """19-byte payload for CTRL_ALL_ENGINE (0x23), same as FrameActionInfo.getData()."""
    return bytes(angles if angles is not None else frame[8:24]) + bytes(frame[28:31])


def upload_start_param(remote_path: str, file_size: int, encoding: str = "gbk") -> bytes:
    name = remote_path.encode(encoding)
    if len(name) > 255:
        raise ValueError("remote path is longer than 255 bytes in %s" % encoding)
    max_frame = (file_size + CHUNK - 1) // CHUNK
    if file_size == 0:
        raise ValueError("empty file")
    if max_frame > 0xFFFF:
        raise ValueError("file too large for the 16-bit frame counter (%d chunks)" % max_frame)
    return bytes([len(name)]) + name + struct.pack("<H", max_frame)


def upload_chunk_param(index: int, chunk: bytes) -> bytes:
    """Chunk index (1-based) little-endian + up to 245 raw file bytes."""
    return struct.pack("<H", index) + chunk


# ---------------------------------------------------------------------------
# Transports / link

class SocketTransport:
    def __init__(self, mac: str, channel: int = 1) -> None:
        if not hasattr(socket, "AF_BLUETOOTH"):
            raise RuntimeError(
                "This Python has no AF_BLUETOOTH socket support. Pair the robot and "
                "use --port COMx (Windows, needs pyserial) or a Linux BlueZ RFCOMM socket/device.")
        self.sock = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
        self.sock.connect((mac, channel))

    def read(self, n: int) -> bytes:
        data = self.sock.recv(n)
        if not data:
            raise EOFError("robot closed the Bluetooth SPP connection")
        return data

    def write(self, data: bytes) -> None:
        self.sock.sendall(data)

    def close(self) -> None:
        try:
            self.sock.close()
        except OSError:
            pass


class SerialTransport:
    def __init__(self, port: str, baud: int = 115200) -> None:
        try:
            import serial  # type: ignore
        except ImportError:
            raise RuntimeError("pyserial is required for --port: pip install pyserial")
        self.ser = serial.Serial(port, baudrate=baud, timeout=0.5)

    def read(self, n: int) -> bytes:
        return self.ser.read(n)

    def write(self, data: bytes) -> None:
        self.ser.write(data)
        self.ser.flush()

    def close(self) -> None:
        try:
            self.ser.close()
        except Exception:
            pass


class Link:
    def __init__(self, transport, verbose: bool = False) -> None:
        self.transport = transport
        self.verbose = verbose
        self.parser = PacketParser()
        self.cond = threading.Condition()
        self.queues = collections.defaultdict(collections.deque)
        self.running = True
        self.error = None
        self._write_lock = threading.Lock()
        self._last_send = 0.0
        self._thread = threading.Thread(target=self._reader, daemon=True)

    def start(self) -> None:
        self._thread.start()

    def _reader(self) -> None:
        try:
            while self.running:
                try:
                    chunk = self.transport.read(1024)
                except Exception:
                    if not self.running:
                        break
                    raise
                if not chunk:
                    continue
                for cmd, param in self.parser.feed(chunk):
                    if self.verbose:
                        print("<- %02X %s" % (cmd, param.hex(" ")), flush=True)
                    with self.cond:
                        self.queues[cmd].append(param)
                        self.cond.notify_all()
        except Exception as exc:      # noqa: BLE001 - report link errors to caller
            if self.running:
                self.error = exc
            self.running = False
            with self.cond:
                self.cond.notify_all()

    def send(self, cmd: int, param: bytes = b"") -> None:
        pkt = encode_packet(cmd, param)
        if self.verbose:
            print("-> %02X %s" % (cmd, param.hex(" ")), flush=True)
        with self._write_lock:
            self.transport.write(pkt)
            self._last_send = time.monotonic()

    def send_if_idle(self, cmd: int, interval: float = 2.0) -> None:
        if time.monotonic() - self._last_send >= interval:
            self.send(cmd)

    def clear(self, *cmds: int) -> None:
        with self.cond:
            for c in cmds:
                self.queues[c].clear()

    def wait_for(self, cmd: int, timeout: float):
        deadline = time.monotonic() + timeout
        with self.cond:
            while self.running and not self.queues[cmd]:
                rem = deadline - time.monotonic()
                if rem <= 0:
                    return None
                self.cond.wait(rem)
            if self.queues[cmd]:
                return self.queues[cmd].popleft()
            return None

    def wait_any(self, cmds, timeout: float):
        deadline = time.monotonic() + timeout
        with self.cond:
            while self.running:
                for c in cmds:
                    if self.queues[c]:
                        return c, self.queues[c].popleft()
                rem = deadline - time.monotonic()
                if rem <= 0:
                    return None
                self.cond.wait(rem)
            return None

    def collect_until(self, item_cmd: int, done_cmd: int, timeout: float):
        out = []
        deadline = time.monotonic() + timeout
        with self.cond:
            while True:
                while self.queues[item_cmd]:
                    out.append(self.queues[item_cmd].popleft())
                if self.queues[done_cmd]:
                    self.queues[done_cmd].popleft()
                    break
                rem = deadline - time.monotonic()
                if rem <= 0 or not self.running:
                    break
                self.cond.wait(rem)
        return out

    def request(self, cmd: int, param: bytes = b"", timeout: float = 3.0):
        self.clear(cmd)
        self.send(cmd, param)
        return self.wait_for(cmd, timeout)

    def close(self) -> None:
        self.running = False
        self.transport.close()
        with self.cond:
            self.cond.notify_all()


class Robot:
    def __init__(self, link: Link, encoding: str = "gbk") -> None:
        self.link = link
        self.encoding = encoding
        self.name = ""
        self._keep = True
        self._keep_thread = None

    def connect(self, timeout: float = 10.0) -> str:
        link = self.link
        link.clear(DV_HANDSHAKE, DV_HANDSHAKE_B_SEVEN)
        link.send(DV_HANDSHAKE)
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            got = link.wait_any([DV_HANDSHAKE, DV_HANDSHAKE_B_SEVEN], min(1.0, deadline - time.monotonic()))
            if got is None:
                continue
            cmd, param = got
            if cmd == DV_HANDSHAKE_B_SEVEN:
                link.send(DV_HANDSHAKE)      # app answers 0xB7 with another 0x01
            else:
                self.name = param.rstrip(b"\x00").decode(self.encoding, "replace")
                break
        if not self.name:
            raise TimeoutError("no handshake reply (0x01/0xB7); is the robot paired and not connected elsewhere?")
        t = time.localtime()
        time_param = bytes([t.tm_year % 100, t.tm_mon, t.tm_mday, t.tm_hour, t.tm_min, t.tm_sec])
        link.clear(DV_ADJUST_TIME)
        link.send(DV_ADJUST_TIME, time_param)
        link.wait_for(DV_ADJUST_TIME, 3.0)
        return self.name

    def start_keepalive(self, interval: float = 2.0) -> None:
        def loop():
            while self._keep and self.link.running:
                time.sleep(0.2)
                if not self._keep:
                    break
                try:
                    self.link.send_if_idle(DV_XT, interval)
                except Exception:
                    break
        self._keep_thread = threading.Thread(target=loop, daemon=True)
        self._keep_thread.start()

    def stop_keepalive(self) -> None:
        self._keep = False

    def dec(self, data: bytes) -> str:
        return data.rstrip(b"\x00").decode(self.encoding, "replace")

    # -- actions ---------------------------------------------------------
    def list_actions(self, path: str = "action", timeout: float = 4.0):
        link = self.link
        link.clear(UV_GETACTIONFILE, UV_STOPACTIONFILE)
        link.send(DV_GETACTIONFILE, path.encode(self.encoding))
        items = link.collect_until(UV_GETACTIONFILE, UV_STOPACTIONFILE, timeout)
        return [self.dec(x) for x in items]

    def play(self, path: str, wait: bool = True, timeout: float = 120.0) -> None:
        link = self.link
        if wait:
            link.clear(DV_ACTION_FINISH)
        link.send(DV_PLAYACTION, path.encode(self.encoding))
        if wait:
            resp = link.wait_for(DV_ACTION_FINISH, timeout)
            if resp is not None:
                print("finished:", self.dec(resp))

    def stop(self) -> None:
        self.link.send(DV_STOPPLAY)

    def pause(self, continue_: bool = False) -> None:
        self.link.send(DV_PAUSE, bytes([1 if continue_ else 0]))

    # -- live frame stream -----------------------------------------------
    def stream(self, frames, loop: bool = False) -> None:
        link = self.link
        payloads = list(stream_frames(frames))
        try:
            while True:
                for payload, move_ms in payloads:
                    link.send(CTRL_ALL_ENGINE, payload)
                    if move_ms:
                        time.sleep(move_ms / 1000.0)
                    if not link.running:
                        raise RuntimeError("link closed: %r" % (link.error,))
                if not loop:
                    break
        except KeyboardInterrupt:
            print("\nstopped")

    # -- file upload -----------------------------------------------------
    def upload(self, data: bytes, remote_path: str, timeout: float = 8.0, retries: int = 3):
        """Upload raw file bytes to remote_path. Returns (status_text, chunks)."""
        link = self.link
        param = upload_start_param(remote_path, len(data), self.encoding)
        chunks = (len(data) + CHUNK - 1) // CHUNK
        for attempt in range(1, retries + 1):
            link.clear(DV_FILE_UPLOAD_START)
            link.send(DV_FILE_UPLOAD_START, param)
            resp = link.wait_for(DV_FILE_UPLOAD_START, timeout)
            if resp is None:
                raise TimeoutError("no reply to upload start (0x14)")
            status = resp[0] if resp else -1
            if status == 8:
                return "already exists (robot code 8), not overwritten", chunks
            if status == 3:
                raise RuntimeError("robot busy (code 3)")
            if status != 0:
                raise RuntimeError("upload start rejected (code %d)" % status)
            ok = True
            for i in range(1, chunks + 1):
                chunk = data[(i - 1) * CHUNK:i * CHUNK]
                cmd = DV_FILE_UPLOAD_END if i == chunks else DV_FILE_UPLOADING
                link.clear(cmd)
                link.send(cmd, upload_chunk_param(i, chunk))
                ack = link.wait_for(cmd, timeout)
                if ack is None:
                    raise TimeoutError("no ACK for chunk %d/%d" % (i, chunks))
                st = ack[0] if ack else -1
                if st != 0:
                    if cmd == DV_FILE_UPLOAD_END and st == 11:
                        print("robot asked to retry upload (code 11), attempt %d/%d" % (attempt, retries))
                        ok = False
                        break
                    raise RuntimeError("chunk %d rejected (code %d)" % (i, st))
                if chunks >= 20 and (i == 1 or i == chunks or i % max(1, chunks // 10) == 0):
                    print("  chunk %d/%d" % (i, chunks), flush=True)
            if ok:
                return "ok", chunks
        raise RuntimeError("upload failed after %d attempts" % retries)

    def delete(self, path: str) -> int:
        link = self.link
        link.clear(DV_DELETE_FILE)
        link.send(DV_DELETE_FILE, path.encode(self.encoding))
        resp = link.wait_for(DV_DELETE_FILE, 3.0)
        return resp[0] if resp else -1

    # -- status / control -------------------------------------------------
    def battery(self, timeout: float = 3.0):
        link = self.link
        link.clear(DV_READ_BATTERY)
        link.send(DV_READ_BATTERY, b"\x04")
        resp = link.wait_for(DV_READ_BATTERY, timeout)
        if resp is None:
            return None
        charging = (resp[2] == 1) if len(resp) > 2 else None
        percent = resp[3] if len(resp) > 3 else None
        return charging, percent, resp

    def status(self, timeout: float = 1.5):
        link = self.link
        link.clear(DV_READSTATUS)
        link.send(DV_READSTATUS, b"\x00")
        seen = {}
        deadline = time.monotonic() + timeout
        while len(seen) < 5:
            rem = deadline - time.monotonic()
            if rem <= 0:
                break
            resp = link.wait_for(DV_READSTATUS, rem)
            if resp is None:
                break
            if len(resp) >= 2:
                seen[resp[0]] = resp[1]
        return seen

    def request(self, cmd: int, param: bytes = b"", timeout: float = 3.0):
        link = self.link
        link.clear(cmd)
        link.send(cmd, param)
        return link.wait_for(cmd, timeout)


# ---------------------------------------------------------------------------
# Self-test (no robot needed)

def self_test() -> int:
    # framing
    pkt = encode_packet(DV_STOPPLAY)
    assert pkt == bytes.fromhex("fb bf 06 05 00 0b ed"), pkt.hex(" ")
    assert (sum(pkt[2:-2]) & 0xFF) == pkt[-2]
    pparse = PacketParser()
    pkts = pparse.feed(b"junk" + pkt + encode_packet(0x18, b"\x04"))
    assert pkts == [(0x05, b"\x00"), (0x18, b"\x04")], pkts
    p2 = PacketParser().feed(encode_packet(DV_FILE_UPLOAD_START, upload_start_param("action/x.hts", 300)))
    assert len(p2) == 1 and p2[0][0] == 0x14 and p2[0][1][-1] == 1
    assert encode_packet(DV_GETACTIONFILE, b"action")[3] == 0x02
    # HTS files in the repo
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    actions = os.path.join(root, "web", "actions")
    if os.path.isdir(actions):
        files = [f for f in os.listdir(actions) if f.lower().endswith(".hts")]
        assert files, "no .hts files found"
        total = 0
        for name in files:
            data = open(os.path.join(actions, name), "rb").read()
            assert len(data) % 33 == 0, name
            assert data[:33] == b"\x00" * 33, name
            assert len(data) >= 99, name
            frames = parse_hts(data)
            assert frames, name
            total += len(frames)
            for frame, (payload, move_ms) in zip(frames, stream_frames(frames)):
                assert payload == frame[8:24] + frame[28:31], name
                assert move_ms == frame[28] * 20, name
            for i, f in enumerate(frames, 1):
                assert (sum(f[2:31]) & 0xFF) == f[31], name
                assert f[32] == 0xED, name
                assert (f[4] | (f[5] << 8)) == len(frames), name
                assert (f[6] | (f[7] << 8)) == i, name
                expected_type = 3 if len(frames) == 1 else (1 if i == 1 else 3 if i == len(frames) else 2)
                assert f[3] == expected_type, name
            assert all(b == 0 for b in data[-33:-4]) and data[-1] == 0, name
        print("self-test OK: framing + %d .hts files (%d frames)" % (len(files), total))
    else:
        print("self-test OK: framing (web/actions not found)")
    return 0


# ---------------------------------------------------------------------------
# CLI

def open_link(args) -> Link:
    if args.mac:
        tr = SocketTransport(args.mac, args.channel)
    elif args.port:
        tr = SerialTransport(args.port, args.baud)
    else:
        raise SystemExit("specify --mac AA:BB:CC:DD:EE:FF (Linux RFCOMM) or --port COMx (pyserial)")
    return Link(tr, verbose=args.verbose)


def cmd_info(robot: Robot) -> None:
    print("name:", robot.name)
    sw = robot.request(DV_READ_SOFTWARE_VERSION, b"\x00", 3.0)
    if sw is not None:
        print("software:", sw.rstrip(b"\x00").decode("ascii", "replace"))
    hw = robot.request(DV_READ_HARDWARE_VERSION, b"\x00", 3.0)
    if hw is not None:
        print("hardware:", hw.rstrip(b"\x00").decode("ascii", "replace"))
    bat = robot.battery()
    if bat:
        charging, percent, raw = bat
        print("battery: %s%%, charging=%s (raw %s)" % (percent, charging, raw.hex(" ")))
    st = robot.status()
    if st:
        print("status: voice_raw=%s volume=%s light=%s sdcard=%s other=%s" % (
            st.get(0), st.get(2), st.get(3), st.get(4),
            {k: v for k, v in st.items() if k not in (0, 1, 2, 3, 4)}))
    else:
        print("status: no reply")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Alpha 1S Bluetooth SPP bridge (reverse-engineered; untested on hardware)")
    ap.add_argument("--mac", help="robot Bluetooth MAC (Linux RFCOMM socket)")
    ap.add_argument("--channel", type=int, default=1, help="RFCOMM channel for --mac (default 1)")
    ap.add_argument("--port", help="serial port of the paired robot, e.g. COM5 on Windows (needs pyserial)")
    ap.add_argument("--baud", type=int, default=115200)
    ap.add_argument("--encoding", choices=["gbk", "utf-8"], default="gbk",
                    help="robot path/name encoding; GBK for Alpha 1S/1P, UTF-8 for Alpha 1E (default gbk)")
    ap.add_argument("--no-keepalive", action="store_true", help="do not send 0x08 every 2 s")
    ap.add_argument("-v", "--verbose", action="store_true", help="print every sent/received packet")
    ap.add_argument("--self-test", action="store_true", help="run offline packet/HTS tests and exit")
    sub = ap.add_subparsers(dest="cmd")

    sub.add_parser("info", help="handshake and read name/versions/battery/status")

    p = sub.add_parser("list", help="list files on the robot SD card")
    p.add_argument("path", nargs="?", default="action", help="SD directory (default action)")

    p = sub.add_parser("play", help="play an .hts file already on the SD card")
    p.add_argument("path", help="path/name, e.g. Celebrate or action/Celebrate.hts")
    p.add_argument("--no-wait", action="store_true", help="do not wait for the finish event")

    sub.add_parser("stop", help="stop playback (0x05)")
    p = sub.add_parser("pause", help="pause playback (0x07 {0})")
    p = sub.add_parser("resume", help="resume playback (0x07 {1})")

    p = sub.add_parser("stream", help="stream a local .hts in real time with command 0x23")
    p.add_argument("file")
    p.add_argument("--loop", action="store_true")

    p = sub.add_parser("upload", help="upload a local file to the robot SD card (0x14-0x16)")
    p.add_argument("file")
    p.add_argument("--dest", help="remote path (default action/<basename>)")
    p.add_argument("--delete-first", action="store_true", help="send 0x12 delete for --dest before uploading")

    p = sub.add_parser("delete", help="delete a remote file (0x12)")
    p.add_argument("path", help="remote path, e.g. action/Celebrate.hts")

    sub.add_parser("battery", help="read battery (0x18 {04})")
    sub.add_parser("status", help="read voice/volume/light/SD status (0x0A {00})")

    p = sub.add_parser("volume", help="set volume 0-100%% (0x0B, raw 0-255)")
    p.add_argument("level", type=int)

    p = sub.add_parser("voice", help="set voice on/off (0x06 {0|1})")
    p.add_argument("state", choices=["on", "off"])

    p = sub.add_parser("light", help="set head light on/off (0x0D {0|1})")
    p.add_argument("state", choices=["on", "off"])

    p = sub.add_parser("led", help="set eye LED (0x61); mode normal/fast/slow/off")
    p.add_argument("mode", choices=list(LED_MODES))
    p.add_argument("color", nargs="?", default="white", choices=list(LED_COLORS))
    p.add_argument("--time", type=int, default=0, help="raw duration byte (default 0)")

    p = sub.add_parser("servo", help="servo tools: read / off / off-one")
    p.add_argument("action", choices=["read", "off", "off-one"])
    p.add_argument("id", nargs="?", type=int, help="servo id 1-16 for off-one")

    p = sub.add_parser("raw", help="send a raw command (hex)")
    p.add_argument("cmd", help="hex command byte, e.g. 0x18 or 18 (both mean 0x18)")
    p.add_argument("param", nargs="?", default="", help="hex parameter bytes, e.g. '04'")

    args = ap.parse_args(argv)
    if args.self_test:
        return self_test()
    if not args.cmd:
        ap.print_help()
        return 2

    link = open_link(args)
    link.start()
    robot = Robot(link, encoding=args.encoding)
    try:
        try:
            robot.connect()
        except Exception as exc:
            raise SystemExit("handshake failed: %s" % exc)
        if not args.no_keepalive:
            robot.start_keepalive()

        if args.cmd == "info":
            cmd_info(robot)
        elif args.cmd == "list":
            items = robot.list_actions(args.path)
            print("\n".join(items) if items else "(empty / no reply)")
        elif args.cmd == "play":
            path = args.path
            if "/" not in path and "\\" not in path:
                path = "action/" + path + ("" if path.lower().endswith(".hts") else ".hts")
            robot.play(path, wait=not args.no_wait)
        elif args.cmd == "stop":
            robot.stop()
        elif args.cmd == "pause":
            robot.pause(False)
        elif args.cmd == "resume":
            robot.pause(True)
        elif args.cmd == "stream":
            data = open(args.file, "rb").read()
            frames = parse_hts(data)
            if not frames:
                raise SystemExit("no valid HTS frames in " + args.file)
            print("streaming %d frames (%d ms)" % (len(frames), sum(frame_timing_ms(f)[0] for f in frames)))
            robot.stream(frames, loop=args.loop)
        elif args.cmd == "upload":
            data = open(args.file, "rb").read()
            dest = args.dest or ("action/" + os.path.basename(args.file))
            if args.delete_first:
                code = robot.delete(dest)
                print("delete %s -> %s" % (dest, code))
            result, chunks = robot.upload(data, dest)
            print("upload %s -> %s: %s (%d chunks)" % (args.file, dest, result, chunks))
        elif args.cmd == "delete":
            print("delete", args.path, "->", robot.delete(args.path))
        elif args.cmd == "battery":
            bat = robot.battery()
            if not bat:
                print("no reply")
            else:
                charging, percent, raw = bat
                print("battery: %s%%, charging=%s (raw %s)" % (percent, charging, raw.hex(" ")))
        elif args.cmd == "status":
            st = robot.status()
            if not st:
                print("no reply")
            else:
                print("voice_raw=%s volume=%s/255 light=%s sdcard=%s" % (
                    st.get(0), st.get(2), st.get(3), st.get(4)))
        elif args.cmd == "volume":
            level = max(0, min(100, args.level))
            raw = int(level * 255 / 100 + 0.5)
            link.send(DV_VOLUME, bytes([raw & 0xFF]))
            print("volume sent: %d%% (raw %d)" % (level, raw))
        elif args.cmd == "voice":
            link.send(DV_VOICE, bytes([1 if args.state == "on" else 0]))
            print("voice command sent:", args.state)
        elif args.cmd == "light":
            link.send(DV_LIGHT, bytes([1 if args.state == "on" else 0]))
            print("light command sent:", args.state)
        elif args.cmd == "led":
            r, g, b = LED_COLORS[args.color]
            robot.request(DV_SET_LED_LIGHT, bytes([LED_MODES[args.mode], r, g, b, args.time & 0xFF]), 1.0)
            print("LED command sent:", args.mode, args.color)
        elif args.cmd == "servo":
            if args.action == "read":
                resp = robot.request(READ_ALL_ENGINE, b"", 3.0)
                if resp is None:
                    print("no reply")
                else:
                    print("raw:", resp.hex(" "), "values:", list(resp))
            elif args.action == "off":
                robot.link.send(DV_DIAODIAN)
                print("all servos powered off (hold the robot!)")
            else:
                if not args.id or not 1 <= args.id <= 16:
                    raise SystemExit("off-one needs servo id 1-16")
                resp = robot.request(CTRL_ONE_ENGINE, bytes([args.id]), 3.0)
                print("servo off-one replied:", resp.hex(" ") if resp else "no reply")
        elif args.cmd == "raw":
            cmd = int(args.cmd, 16)
            if not 0 <= cmd <= 0xFF:
                raise SystemExit("raw command byte must be 00-FF (hex)")
            param = bytes.fromhex(args.param)
            link.send(cmd, param)
            print("sent:", encode_packet(cmd, param).hex(" "))
        return 0
    finally:
        robot.stop_keepalive()
        link.close()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
    except Exception as exc:  # noqa: BLE001
        sys.exit("error: %s" % exc)
