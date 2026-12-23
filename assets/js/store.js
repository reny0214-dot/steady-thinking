// 데이터 계층: Supabase(운영) 또는 localStorage(데모) 중 하나를 같은 모양으로 제공한다.
const cfg = window.ST_CONFIG || {};
export const DEMO = !(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

export const BOARDS = {
  about:   { no: '01', key: 'about',   en: 'About',   name: '자기소개',     desc: '어떤 생각으로 일하고, 무엇을 꾸준히 해 왔는지 적어 둡니다.' },
  column:  { no: '02', key: 'column',  en: 'Column',  name: 'HRD칼럼',      desc: '사람과 조직의 성장에 대해 천천히 오래 생각한 기록입니다.' },
  picks:   { no: '03', key: 'picks',   en: 'Picks',   name: '추천 콘텐츠',  desc: '읽고, 보고, 들으며 오래 남은 것들을 골라 나눕니다.' },
  moments: { no: '04', key: 'moments', en: 'Moments', name: '찰나의 순간',  desc: '지나가는 장면 가운데 붙잡아 두고 싶었던 한 컷.' },
};

// 이미지를 올리기 전에 긴 변 1600px, JPEG 0.82로 줄인다.
export async function resizeImage(file, max = 1600, q = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => {
      const i = new Image(); i.onload = () => ok(i);
      i.onerror = () => no(new Error('이 사진 형식은 열 수 없습니다. JPG나 PNG 파일로 올려 주세요.')); i.src = url;
    });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // 투명한 PNG가 검게 바뀌지 않게 흰 바탕을 깐다
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
    if (!blob) throw new Error('사진을 줄이지 못했습니다. 다른 사진으로 시도해 주세요.');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const VISIT_KEY = 'st-visited-day';

/* ------------------------------------------------------------------ */
/* 데모 저장소                                                         */
/* ------------------------------------------------------------------ */
function demoStore() {
  const KEY = 'st-demo-v2';
  const iso = d => new Date(d).toISOString();
  const seed = () => ({
    posts: [
      { id: 'p1', board: 'about', title: '꾸준함을 믿는 HRD 담당자입니다', summary: '사람이 자라는 속도를 존중하는 일, 그 일을 오래 하고 싶습니다.',
        body: '안녕하세요.\n\n이곳은 **꾸준히 생각하는 사람**의 기록장입니다. 이 글은 데모용 예시이니, 관리자 화면에서 수정하거나 지우고 직접 소개를 적어 주세요.\n\n## 하는 일\n\n- 구성원 성장 프로그램 기획과 운영\n- 리더십·조직문화 진단\n- 배움이 일로 이어지게 만드는 작은 장치들\n\n## 이곳에 남길 것\n\n> 빠르게 결론 내리기보다, 오래 붙들고 생각한 것을 적습니다.',
        cover_url: '', link_url: '', published: true, created_at: iso('2026-12-01T09:00:00+09:00') },
      { id: 'p2', board: 'column', title: '성장은 이벤트가 아니라 리듬이다', summary: '한 번의 교육보다 매주 반복되는 30분이 사람을 바꿉니다.',
        body: '교육을 마치고 일주일이 지나면 대부분의 내용은 잊힙니다. 그래서 HRD의 질문은 "무엇을 가르칠까"에서 **"어떻게 계속하게 할까"**로 옮겨 가야 합니다.\n\n## 리듬을 만드는 세 가지\n\n1. 짧게: 한 번에 30분을 넘기지 않는다\n2. 자주: 같은 요일, 같은 시간에 반복한다\n3. 함께: 혼자가 아니라 동료와 돌아본다\n\n(데모용 예시 글입니다.)',
        cover_url: 'assets/img/sample-2.jpg', link_url: '', published: true, created_at: iso('2026-12-15T09:00:00+09:00') },
      { id: 'p3', board: 'column', title: '피드백은 평가가 아니라 관찰에서 시작한다', summary: '판단을 미루고 본 것을 먼저 말할 때 대화가 열립니다.',
        body: '좋은 피드백의 첫 문장은 "당신은 ~하다"가 아니라 "나는 ~을 보았다"입니다.\n\n(데모용 예시 글입니다.)',
        cover_url: '', link_url: '', published: true, created_at: iso('2026-12-08T09:00:00+09:00') },
      { id: 'p4', board: 'picks', title: '『아주 작은 습관의 힘』', summary: '변화는 목표가 아니라 시스템에서 나온다는 것을 다시 확인한 책.',
        body: '1%의 개선이 쌓이는 방식에 대한 책입니다. 교육 설계에 그대로 옮겨 쓸 수 있는 문장이 많았습니다.\n\n(데모용 예시 글입니다.)',
        cover_url: '', link_url: 'https://jamesclear.com/atomic-habits', published: true, created_at: iso('2026-12-10T09:00:00+09:00') },
      { id: 'p7', board: 'picks', title: '팟캐스트 「일하는 사람의 배움」', summary: '출퇴근길 30분, 다른 회사의 HRD 담당자들이 무엇을 고민하는지 듣습니다.', body: '(데모용 예시 글입니다.)', cover_url: '', link_url: 'https://example.com', published: true, created_at: iso('2026-12-05T09:00:00+09:00') },
      { id: 'p8', board: 'picks', title: '『피드백 이야기』', summary: '피드백을 주는 법보다 받는 법을 먼저 다룬 드문 책.', body: '(데모용 예시 글입니다.)', cover_url: '', link_url: 'https://example.com', published: true, created_at: iso('2026-11-28T09:00:00+09:00') },
      { id: 'p5', board: 'moments', title: '해 뜨기 직전의 능선', summary: '빛이 오기 전, 가장 조용한 몇 분.', body: '', cover_url: 'assets/img/sample-1.jpg', link_url: '', published: true, created_at: iso('2026-12-20T07:10:00+09:00') },
      { id: 'p6', board: 'moments', title: '안개가 걷히는 쪽', summary: '', body: '', cover_url: 'assets/img/sample-3.jpg', link_url: '', published: true, created_at: iso('2026-12-12T07:40:00+09:00') },
    ],
    inquiries: [
      { id: 'q1', name: '방문자', contact: '', message: '데모용 문의 예시입니다. 실제 문의는 관리자 화면에서만 볼 수 있습니다.', is_read: false, created_at: iso('2026-12-21T14:00:00+09:00') },
    ],
    visits: {},
  });
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } };
  const save = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { throw new Error('브라우저 저장 공간이 부족합니다. 사진 크기를 줄여 주세요.'); } };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
  const stats = db => ({ today: db.visits[todayKST()] || 0, total: Object.values(db.visits).reduce((a, b) => a + b, 0) });
  let admin = sessionStorage.getItem('st-demo-admin') === '1';

  return {
    async listPosts({ board, limit, drafts = false } = {}) {
      let r = load().posts.filter(p => (!board || p.board === board) && (drafts || p.published));
      r.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return limit ? r.slice(0, limit) : r;
    },
    async getPost(id) { const p = load().posts.find(p => p.id === id); return p && (p.published || admin) ? p : null; },
    async savePost(p) {
      if (!admin) throw new Error('관리자만 작성할 수 있습니다.');
      const db = load(); const now = new Date().toISOString();
      if (p.id) { const i = db.posts.findIndex(x => x.id === p.id); db.posts[i] = { ...db.posts[i], ...p, updated_at: now }; }
      else { p = { ...p, id: uid(), created_at: now, updated_at: now }; db.posts.push(p); }
      save(db); return db.posts.find(x => x.id === p.id);
    },
    async deletePost(id) { if (!admin) throw new Error('권한 없음'); const db = load(); db.posts = db.posts.filter(p => p.id !== id); save(db); },
    async uploadImage(file) {
      const blob = await resizeImage(file, 1400, 0.78);
      return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    },
    async sendInquiry(q) { const db = load(); db.inquiries.push({ ...q, id: uid(), is_read: false, created_at: new Date().toISOString() }); save(db); },
    async listInquiries() { return load().inquiries.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async setInquiryRead(id, v) { const db = load(); const q = db.inquiries.find(x => x.id === id); if (q) q.is_read = v; save(db); },
    async deleteInquiry(id) { const db = load(); db.inquiries = db.inquiries.filter(x => x.id !== id); save(db); },
    async visit() {
      const db = load();
      if (!admin && localStorage.getItem(VISIT_KEY) !== todayKST()) {
        db.visits[todayKST()] = (db.visits[todayKST()] || 0) + 1; save(db); localStorage.setItem(VISIT_KEY, todayKST());
      }
      return stats(db);
    },
    async visitDays() { return Object.entries(load().visits).map(([day, count]) => ({ day, count })).sort((a, b) => b.day.localeCompare(a.day)); },
    async isAdmin() { return admin; },
    async signIn(email, pw) { if (pw !== 'demo') throw new Error('데모 모드의 비밀번호는 demo 입니다.'); admin = true; sessionStorage.setItem('st-demo-admin', '1'); },
    async signOut() { admin = false; sessionStorage.removeItem('st-demo-admin'); },
    async resetDemo() { localStorage.removeItem(KEY); },
  };
}

/* ------------------------------------------------------------------ */
/* Supabase 저장소                                                     */
/* ------------------------------------------------------------------ */
async function supaStore() {
  // 라이브러리는 사이트 안에 함께 올려 둔 파일을 쓴다 (외부 CDN이 멈춰도 사이트가 열리도록, 버전 고정)
  const { createClient } = await import('./vendor/supabase-2.121.0.js');
  const sb = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const friendly = m => {
    m = String(m || '');
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(m)) return '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.';
    if (/jwt expired|invalid jwt|refresh token/i.test(m)) return '로그인이 만료되었습니다. 다시 로그인해 주세요.';
    if (/row-level security|permission denied|not authorized|unauthorized/i.test(m)) return '권한이 없습니다. 로그인이 풀렸다면 다시 로그인해 주세요.';
    if (/payload too large|maximum allowed size/i.test(m)) return '파일이 너무 큽니다.';
    return m;
  };
  const ok = ({ data, error }) => { if (error) throw new Error(friendly(error.message)); return data; };
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let adminCache = null;
  sb.auth.onAuthStateChange(() => { adminCache = null; });
  const isAdmin = async () => {
    if (adminCache !== null) return adminCache;
    const { data: { session } } = await sb.auth.getSession();
    adminCache = session ? !!ok(await sb.rpc('is_admin')) : false;
    return adminCache;
  };
  const COLS = 'id,board,title,summary,cover_url,link_url,published,created_at';

  return {
    async listPosts({ board, limit, drafts = false } = {}) {
      let q = sb.from('posts').select(COLS).order('created_at', { ascending: false });
      if (board) q = q.eq('board', board);
      if (!drafts) q = q.eq('published', true);
      if (limit) q = q.limit(limit);
      return ok(await q);
    },
    async getPost(id) {
      if (!UUID.test(id || '')) return null; // 주소가 잘못된 경우: DB 오류 대신 '찾는 글이 없습니다'로
      return ok(await sb.from('posts').select('*').eq('id', id).maybeSingle());
    },
    async savePost(p) {
      const row = { board: p.board, title: p.title, summary: p.summary, body: p.body, cover_url: p.cover_url, link_url: p.link_url, published: p.published };
      if (p.id) return ok(await sb.from('posts').update({ ...row, updated_at: new Date().toISOString() }).eq('id', p.id).select().single());
      return ok(await sb.from('posts').insert(row).select().single());
    },
    async deletePost(id) { ok(await sb.from('posts').delete().eq('id', id)); },
    async uploadImage(file) {
      const blob = await resizeImage(file);
      const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.jpg`;
      ok(await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
      return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
    },
    async sendInquiry(q) { ok(await sb.from('inquiries').insert(q)); },
    async listInquiries() { return ok(await sb.from('inquiries').select('*').order('created_at', { ascending: false })); },
    async setInquiryRead(id, v) { ok(await sb.from('inquiries').update({ is_read: v }).eq('id', id)); },
    async deleteInquiry(id) { ok(await sb.from('inquiries').delete().eq('id', id)); },
    async visit() {
      const counted = localStorage.getItem(VISIT_KEY) === todayKST();
      if (counted || await isAdmin()) return ok(await sb.rpc('visit_stats'));
      const s = ok(await sb.rpc('track_visit'));
      localStorage.setItem(VISIT_KEY, todayKST());
      return s;
    },
    async visitDays() { return ok(await sb.from('visits').select('day,count').order('day', { ascending: false }).limit(60)); },
    isAdmin,
    async signIn(email, pw) {
      const { error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) {
        const m = error.message || '';
        throw new Error(/invalid login/i.test(m) ? '이메일 또는 비밀번호가 맞지 않습니다.'
          : /not confirmed/i.test(m) ? '이메일 인증이 아직 끝나지 않았습니다. 받은 메일의 링크를 눌러 주세요.'
          : /rate|too many/i.test(m) ? '잠시 후 다시 시도해 주세요.' : `로그인하지 못했습니다: ${m}`);
      }
      adminCache = null;
      if (!await isAdmin()) { await sb.auth.signOut(); throw new Error('관리자로 등록된 계정이 아닙니다.'); }
    },
    async signOut() { await sb.auth.signOut(); adminCache = false; },
  };
}

// 준비에 실패해도 화면이 '불러오는 중'에서 멈추지 않도록, 모든 요청이 안내 문구로 실패하는 저장소를 대신 내보낸다.
function offlineStore() {
  const fail = async () => { throw new Error('서버에 연결하지 못했습니다. 잠시 후 다시 열어 주세요.'); };
  return new Proxy({}, { get: (_, k) => (k === 'isAdmin' ? async () => false : fail) });
}
let ready;
try { ready = DEMO ? demoStore() : await supaStore(); }
catch (e) { console.error(e); ready = offlineStore(); }
export const store = ready;
