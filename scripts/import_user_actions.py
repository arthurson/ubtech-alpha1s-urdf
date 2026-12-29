#!/usr/bin/env python3
"""Import third-party / user-uploaded actions (actionResource=1) into the web player.

usage: python scripts/import_user_actions.py <metadata.json> <folder-with-zips>

<metadata.json> is the list returned by the Action Library API for actionResource=1.
ZIP files are expected as u<firstActionId>.zip in <folder-with-zips> (duplicate
actionPath rows reuse the same download).  Outputs:
  web/user_actions/<md5>.hts|.tpl
  web/user_music/<md5>.mp3
  web/user_actions.json
Only ZIPs that contain a valid .hts/.tpl with at least one frame are kept.
"""
import collections, hashlib, json, os, re, shutil, struct, sys, tempfile, zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = os.path.join(ROOT, 'web')
CAT_BY_SON = {1: 'dance', 2: 'story', 3: 'sport', 4: 'chant', 5: 'education'}

def frames(d, is_tpl):
    out = []
    if not is_tpl:
        last = [90] * 16
        for i in range(0, len(d) - 32, 33):
            k = d[i:i + 33]
            if k[:3] != b'\xfb\xbf\x01':
                continue
            last = [a if a <= 180 else b for a, b in zip(k[8:24], last)]
            out.append(last)
    else:
        for m in re.finditer(re.escape('Action'.encode('utf-16le')), d):
            j = d.find(struct.pack('<II', 132, 132), m.end())
            if j < 0:
                continue
            p = struct.unpack_from('<32I', d, j + 8)
            a = dict(zip(p[::2], p[1::2]))
            if sorted(a) == list(range(1, 17)) and max(a.values()) <= 180:
                out.append([a[i] for i in range(1, 17)])
    return out

def norm_url(u):
    u = (u or '').strip()
    if u.lower().startswith('https://'):
        return 'http://' + u[8:]
    return u

def clean_name(s):
    s = re.sub(r'[\x00-\x1f\x7f]+', ' ', s or '')
    return re.sub(r'\s+', ' ', s).strip()

def main():
    meta_path, zipdir = sys.argv[1], sys.argv[2]
    rows = json.load(open(meta_path, encoding='utf-8'))
    first_by_url = {}
    for x in rows:
        u = (x.get('actionPath') or '').strip()
        if not u.lower().endswith('.zip'):
            continue
        nu = norm_url(u)
        if nu.lower().startswith('http://') and nu not in first_by_url:
            first_by_url[nu] = x.get('actionId')

    staging = tempfile.mkdtemp(prefix='user_import_', dir=W)
    out_actions = os.path.join(staging, 'actions')
    out_music = os.path.join(staging, 'music')
    os.makedirs(out_actions)
    os.makedirs(out_music)
    written_actions = {}
    written_music = {}
    seen_file = {}   # url -> result info (for duplicate actionPath rows)
    entries = []
    reasons = collections.Counter()
    multiple = collections.Counter()
    n_with_music = 0
    seen_entry_keys = set()

    def save_blob(folder, written, data, ext):
        name = hashlib.md5(data).hexdigest() + ext
        if name not in written:
            with open(os.path.join(folder, name), 'wb') as f:
                f.write(data)
            written[name] = name
        return name

    for x in rows:
        aid = x.get('actionId')
        raw = (x.get('actionPath') or '').strip()
        if not raw.lower().endswith('.zip'):
            reasons['not_zip_path'] += 1
            continue
        nu = norm_url(raw)
        if not nu.lower().startswith('http://'):
            reasons['not_http'] += 1
            continue
        key = nu
        if key not in seen_file:
            zpath = os.path.join(zipdir, 'u%s.zip' % first_by_url.get(nu, aid))
            if not os.path.exists(zpath):
                seen_file[key] = (None, 'missing_zip')
            else:
                try:
                    z = zipfile.ZipFile(zpath)
                    infos = z.infolist()
                    acts = []
                    mp3s = []
                    for info in infos:
                        nm = info.filename.replace('\\', '/')
                        if nm.endswith('/') or nm.startswith('__MACOSX/') or '/__MACOSX/' in nm:
                            continue
                        base = nm.rsplit('/', 1)[-1]
                        low = base.lower()
                        if low.endswith(('.hts', '.tpl')):
                            is_tpl = low.endswith('.tpl')
                            try:
                                data = z.read(info)
                            except Exception:
                                continue
                            if frames(data, is_tpl):
                                acts.append((base, data, is_tpl))
                        elif low.endswith('.mp3'):
                            try:
                                data = z.read(info)
                            except Exception:
                                continue
                            if data:
                                mp3s.append((base, data))
                    if not acts:
                        seen_file[key] = (None, 'no_valid_frames')
                    else:
                        if len(acts) > 1:
                            multiple['zip_with_multiple_valid_actions'] += 1
                        acts.sort(key=lambda a: (a[2], -len(a[1]), a[0]))  # .hts first
                        base, adata, is_tpl = acts[0]
                        stem = os.path.splitext(base)[0].lower()
                        chosen_mp3 = None
                        for mbase, mdata in mp3s:
                            if os.path.splitext(mbase)[0].lower() == stem:
                                chosen_mp3 = mdata
                                break
                        if chosen_mp3 is None and len(mp3s) == 1:
                            chosen_mp3 = mp3s[0][1]
                        if chosen_mp3 is None and mp3s:
                            chosen_mp3 = mp3s[0][1]
                        seen_file[key] = ({'act': adata, 'ext': '.tpl' if is_tpl else '.hts',
                                           'mp3': chosen_mp3, 'extra_actions': len(acts) - 1,
                                           'stem': os.path.splitext(base)[0]}, 'ok')
                except Exception:
                    seen_file[key] = (None, 'bad_zip')

        info, why = seen_file[key]
        if info is None:
            reasons[why] += 1
            continue
        aname = clean_name(x.get('actionName') or '')
        if not aname:
            aname = clean_name(info['stem']) or ('未命名 #%s' % aid)
        file_name = save_blob(out_actions, written_actions, info['act'], info['ext'])
        music_name = None
        if info['mp3'] is not None:
            music_name = save_blob(out_music, written_music, info['mp3'], '.mp3')
        entry = {
            'id': aid,
            'name': aname,
            'file': file_name,
            'category': CAT_BY_SON.get(x.get('actionSonType'), 'other'),
        }
        if music_name:
            entry['music'] = music_name
            n_with_music += 1
        author = clean_name(x.get('userName') or '')
        if author:
            entry['user'] = author
        desc = clean_name(x.get('actionDesciber') or '')
        if desc:
            entry['desc'] = desc
        entries.append(entry)
        reasons['ok'] += 1

    entries.sort(key=lambda a: (a['name'].lower(), a['id']))
    for d in ('user_actions', 'user_music'):
        p = os.path.join(W, d)
        if os.path.isdir(p):
            shutil.rmtree(p)
    shutil.move(out_actions, os.path.join(W, 'user_actions'))
    shutil.move(out_music, os.path.join(W, 'user_music'))
    shutil.rmtree(staging, ignore_errors=True)
    json.dump(entries, open(os.path.join(W, 'user_actions.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    print('rows', len(rows), 'entries', len(entries), 'with music', n_with_music,
          'files', len(written_actions), 'music files', len(written_music))
    print('reasons', dict(reasons))
    if multiple:
        print('multiple', dict(multiple))

if __name__ == '__main__':
    main()
