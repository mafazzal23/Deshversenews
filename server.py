#!/usr/bin/env python3
"""DeshVerse News - ছোট সার্ভার (শুধু Python লাগে, আলাদা কিছু install করতে হয় না)।
চালাতে:  python server.py   তারপর browser-এ http://localhost:8000
অ্যাডমিন:  http://localhost:8000/admin.html
"""
import os, re, json, time, base64, sqlite3, secrets, mimetypes
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, unquote

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, 'news.db')
PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')   # <-- পাসওয়ার্ড বদলান
PORT = int(os.environ.get('PORT', '8000'))
CATS = {'bd', 'politics', 'world', 'economy', 'sports', 'tech', 'ent', 'opinion', 'video', 'weather'}
SESSIONS = {}
MAX_VIDEO = int(os.environ.get('MAX_VIDEO_MB', '500')) * 1024 * 1024
VEXT = {'video/mp4': 'mp4', 'video/webm': 'webm', 'video/ogg': 'ogv'}
YT = re.compile(r'https?://(www\.|m\.)?(youtube\.com/(watch\?v=|embed/|shorts/)|youtu\.be/)([\w-]{11})')
LIST_COLS = 'id,cat,title,summary,image,video,created_at,views,featured,breaking'


def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c


def init():
    c = db()
    c.execute('''CREATE TABLE IF NOT EXISTS stories(
        id INTEGER PRIMARY KEY AUTOINCREMENT, cat TEXT NOT NULL, title TEXT NOT NULL,
        summary TEXT DEFAULT '', body TEXT DEFAULT '', image TEXT DEFAULT '', video TEXT DEFAULT '',
        created_at INTEGER NOT NULL, views INTEGER DEFAULT 0,
        featured INTEGER DEFAULT 0, breaking INTEGER DEFAULT 0)''')
    if 'video' not in [r[1] for r in c.execute('PRAGMA table_info(stories)')]:
        c.execute("ALTER TABLE stories ADD COLUMN video TEXT DEFAULT ''")
    if c.execute('SELECT COUNT(*) FROM stories').fetchone()[0] == 0:
        p = os.path.join(BASE, 'seed.json')
        if os.path.exists(p):
            now = int(time.time())
            for s in json.load(open(p, encoding='utf-8')):
                c.execute('INSERT INTO stories(cat,title,summary,body,image,created_at,featured,breaking) VALUES(?,?,?,?,?,?,?,?)',
                          (s['cat'], s['title'], s['summary'], s.get('body', ''), s.get('image', ''),
                           now - s['age_min'] * 60, s.get('featured', 0), s.get('breaking', 0)))
    c.commit(); c.close()


def save_image(data_url):
    m = re.fullmatch(r'data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)', data_url or '')
    if not m:
        raise ValueError('ছবির ফরম্যাট ঠিক নয়')
    raw = base64.b64decode(m.group(2))
    if len(raw) > 6 * 1024 * 1024:
        raise ValueError('ছবি অনেক বড় (সর্বোচ্চ ৬ MB)')
    ext = 'jpg' if m.group(1) == 'jpeg' else m.group(1)
    name = 'up-%d-%s.%s' % (int(time.time()), secrets.token_hex(3), ext)
    os.makedirs(os.path.join(BASE, 'images'), exist_ok=True)
    open(os.path.join(BASE, 'images', name), 'wb').write(raw)
    return 'images/' + name


def remove_image(path):
    if path and re.fullmatch(r'images/up-[\w.-]+', path):   # শুধু আপলোড করা ছবি মোছা হয়
        try: os.remove(os.path.join(BASE, path))
        except OSError: pass


def valid_video(v):
    if not v: return ''
    if re.fullmatch(r'videos/up-[\w.-]+', v) and os.path.exists(os.path.join(BASE, v)): return v
    m = YT.match(v)
    if m: return 'https://www.youtube.com/embed/' + m.group(4)
    raise ValueError('ভিডিও ফাইল বা YouTube লিংক ঠিক নয়')


def remove_video(path):
    if path and re.fullmatch(r'videos/up-[\w.-]+', path):
        try: os.remove(os.path.join(BASE, path))
        except OSError: pass


def clean(d):
    cat = d.get('cat'); title = (d.get('title') or '').strip()
    if cat not in CATS: raise ValueError('বিভাগ ঠিক নয়')
    if not title or len(title) > 300: raise ValueError('শিরোনাম দিন (সর্বোচ্চ ৩০০ অক্ষর)')
    return (cat, title, (d.get('summary') or '').strip()[:600], (d.get('body') or '').strip()[:60000],
            1 if d.get('featured') else 0, 1 if d.get('breaking') else 0)


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=BASE, **k)

    def log_message(self, *a): pass

    def send_json(self, obj, code=200, extra=None):
        b = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        for k, v in (extra or {}).items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)

    def read_json(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 12 * 1024 * 1024: raise ValueError('অনেক বড় অনুরোধ')
        return json.loads(self.rfile.read(n) or b'{}')

    def token(self):
        m = re.search(r'sid=([\w-]+)', self.headers.get('Cookie', ''))
        return m.group(1) if m else None

    def is_admin(self):
        t = self.token()
        return bool(t and SESSIONS.get(t, 0) > time.time())

    def do_GET(self):
        p = urlparse(self.path).path
        if p.startswith('/api/'): return self.api('GET', p)
        n = os.path.basename(p)
        if n in ('server.py', 'seed.json') or n.endswith('.db') or n.startswith('.'):
            return self.send_error(404)
        if p.startswith('/videos/'): return self.serve_range(p)
        super().do_GET()

    def serve_range(self, p):
        root = os.path.join(BASE, 'videos')
        fp = os.path.normpath(os.path.join(BASE, unquote(p).lstrip('/')))
        if not fp.startswith(root + os.sep) or not os.path.isfile(fp): return self.send_error(404)
        size = os.path.getsize(fp); start, end, code = 0, size - 1, 200
        m = re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers.get('Range', ''))
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                start = int(m.group(1)); end = int(m.group(2)) if m.group(2) else size - 1
            else:
                start = max(0, size - int(m.group(2)))
            end = min(end, size - 1)
            if start > end or start >= size:
                self.send_response(416); self.send_header('Content-Range', 'bytes */%d' % size); self.end_headers(); return
            code = 206
        self.send_response(code)
        self.send_header('Content-Type', mimetypes.guess_type(fp)[0] or 'video/mp4')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(end - start + 1))
        if code == 206: self.send_header('Content-Range', 'bytes %d-%d/%d' % (start, end, size))
        self.end_headers()
        try:
            with open(fp, 'rb') as f:
                f.seek(start); left = end - start + 1
                while left > 0:
                    chunk = f.read(min(65536, left))
                    if not chunk: break
                    self.wfile.write(chunk); left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_POST(self): self.api('POST', urlparse(self.path).path)
    def do_PUT(self): self.api('PUT', urlparse(self.path).path)
    def do_DELETE(self): self.api('DELETE', urlparse(self.path).path)

    def api(self, method, p):
        try:
            self.route(method, p)
        except ValueError as e:
            self.send_json({'error': str(e)}, 400)
        except Exception as e:
            self.send_json({'error': 'সার্ভারে সমস্যা হয়েছে'}, 500); print('ERR', e)

    def route(self, method, p):
        c = db()
        try:
            if p == '/api/me' and method == 'GET':
                return self.send_json({'admin': self.is_admin()})
            if p == '/api/login' and method == 'POST':
                ok = secrets.compare_digest(str(self.read_json().get('password', '')), PASSWORD)
                if not ok:
                    time.sleep(0.6); return self.send_json({'error': 'পাসওয়ার্ড ভুল'}, 401)
                t = secrets.token_urlsafe(24); SESSIONS[t] = time.time() + 7 * 86400
                return self.send_json({'ok': True}, extra={'Set-Cookie': 'sid=%s; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800' % t})
            if p == '/api/logout' and method == 'POST':
                SESSIONS.pop(self.token(), None)
                return self.send_json({'ok': True}, extra={'Set-Cookie': 'sid=; Path=/; Max-Age=0'})
            if p == '/api/upload-video' and method == 'POST':
                if not self.is_admin(): return self.send_json({'error': 'লগইন করুন'}, 401)
                ext = VEXT.get((self.headers.get('Content-Type') or '').split(';')[0].strip().lower())
                if not ext: raise ValueError('শুধু MP4, WebM বা OGG ভিডিও দেওয়া যাবে')
                n = int(self.headers.get('Content-Length') or 0)
                if n <= 0 or n > MAX_VIDEO: raise ValueError('ভিডিও অনেক বড় (সর্বোচ্চ %d MB)' % (MAX_VIDEO // 1048576))
                os.makedirs(os.path.join(BASE, 'videos'), exist_ok=True)
                name = 'up-%d-%s.%s' % (int(time.time()), secrets.token_hex(3), ext)
                final = os.path.join(BASE, 'videos', name); tmp = final + '.part'; left = n
                with open(tmp, 'wb') as f:
                    while left > 0:
                        chunk = self.rfile.read(min(1048576, left))
                        if not chunk: break
                        f.write(chunk); left -= len(chunk)
                if left > 0:
                    os.remove(tmp); raise ValueError('আপলোড অসম্পূর্ণ থেকে গেছে')
                os.replace(tmp, final)
                return self.send_json({'path': 'videos/' + name})
            if p == '/api/stories' and method == 'GET':
                rows = c.execute('SELECT %s FROM stories ORDER BY created_at DESC, id DESC' % LIST_COLS).fetchall()
                return self.send_json([dict(r) for r in rows])
            if p == '/api/stories' and method == 'POST':
                if not self.is_admin(): return self.send_json({'error': 'লগইন করুন'}, 401)
                d = self.read_json(); v = clean(d)
                img = save_image(d['image_data']) if d.get('image_data') else ''
                vid = valid_video((d.get('video') or '').strip())
                cur = c.execute('INSERT INTO stories(cat,title,summary,body,featured,breaking,image,video,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
                                v + (img, vid, int(time.time())))
                c.commit(); return self.send_json({'id': cur.lastrowid}, 201)
            m = re.fullmatch(r'/api/stories/(\d+)(/view)?', p)
            if m:
                sid = int(m.group(1))
                row = c.execute('SELECT * FROM stories WHERE id=?', (sid,)).fetchone()
                if not row: return self.send_json({'error': 'খবর পাওয়া যায়নি'}, 404)
                if m.group(2) and method == 'POST':
                    c.execute('UPDATE stories SET views=views+1 WHERE id=?', (sid,)); c.commit()
                    return self.send_json({'ok': True})
                if method == 'GET':
                    return self.send_json(dict(row))
                if not self.is_admin(): return self.send_json({'error': 'লগইন করুন'}, 401)
                if method == 'PUT':
                    d = self.read_json(); v = clean(d); img = row['image']
                    if d.get('image_data'):
                        new = save_image(d['image_data']); remove_image(img); img = new
                    elif d.get('remove_image'):
                        remove_image(img); img = ''
                    vid = valid_video(str(d.get('video', row['video']) or '').strip())
                    if vid != row['video']: remove_video(row['video'])
                    c.execute('UPDATE stories SET cat=?,title=?,summary=?,body=?,featured=?,breaking=?,image=?,video=? WHERE id=?', v + (img, vid, sid))
                    c.commit(); return self.send_json({'ok': True})
                if method == 'DELETE':
                    remove_image(row['image']); remove_video(row['video'])
                    c.execute('DELETE FROM stories WHERE id=?', (sid,)); c.commit()
                    return self.send_json({'ok': True})
            self.send_json({'error': 'পাওয়া যায়নি'}, 404)
        finally:
            c.close()


if __name__ == '__main__':
    init()
    if PASSWORD == 'admin123':
        print('সতর্কতা: ডিফল্ট পাসওয়ার্ড (admin123) চলছে। server.py-তে PASSWORD বদলে নিন।')
    print('সাইট চালু: http://localhost:%d   |   অ্যাডমিন: http://localhost:%d/admin.html' % (PORT, PORT))
    ThreadingHTTPServer(('0.0.0.0', PORT), H).serve_forever()
