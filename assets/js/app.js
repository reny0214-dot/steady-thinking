import { store, BOARDS, DEMO } from './store.js?v=3';

/* ---------------- 도구 ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => {
  u = String(u || '').trim();
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
  if (/^https?:\/\//i.test(u) || /^(assets\/|\.\/)/.test(u)) return u;
  return '';
};
const fmtDate = d => { const t = new Date(d); return `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, '0')}.${String(t.getDate()).padStart(2, '0')}`; };
const fmtNum = n => Number(n || 0).toLocaleString('ko-KR');
// 큰 숫자용: 이 글꼴은 숫자 폭이 모두 같아 '1' 양옆이 벌어져 보인다. '1'만 감싸 두고 CSS(.d1)로 좁힌다.
const bigNum = n => fmtNum(n).replace(/1/g, '<span class="d1">1</span>');
const main = $('#main');
const chev = '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ext = '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 10.5 10.5 5.5M6.5 5.5h4v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// 게시판 선 아이콘 (선 굵기 1.5)
const ICONS = {
  about: '<circle cx="16" cy="11" r="5"/><path d="M6 27c1.5-5 5.4-8 10-8s8.5 3 10 8"/>',
  column: '<path d="M8 4h12l5 5v19H8z"/><path d="M20 4v5h5M12 15h9M12 20h9M12 25h5"/>',
  picks: '<path d="M9 4h14v24l-7-5-7 5z"/>',
  moments: '<rect x="4" y="8" width="24" height="18" rx="3"/><circle cx="16" cy="17" r="5"/><path d="M11 8l2-3h6l2 3"/>',
};
const icon = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${ICONS[k]}</svg>`;

function toast(msg) {
  const t = $('.toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200);
}

// 아주 작은 마크다운: 먼저 전부 이스케이프한 뒤, 허용한 형식만 되살린다.
function md(src) {
  const inline = s => esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => { const url = safeUrl(u.replace(/&amp;/g, '&')); return url ? `<img src="${esc(url)}" alt="${alt}" loading="lazy">` : ''; })
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, u) => { const url = safeUrl(u.replace(/&amp;/g, '&')); return url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${txt}</a>` : txt; })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  const out = []; let list = null, para = [];
  const flushP = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
  for (const raw of String(src || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd(); let m;
    if (!line.trim()) { flushP(); flushL(); continue; }
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flushP(); flushL(); const n = m[1].length + 1; out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { flushP(); flushL(); out.push('<hr>'); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushL(); para.push(line);
  }
  flushP(); flushL();
  return out.join('\n');
}
const empty = msg => `<p class="empty">${msg}</p>`;
const tag = (text) => `<span class="tag">${text}</span>`;

/* ---------------- 방문자 수 ---------------- */
let visits = { today: 0, total: 0 };
const paintVisits = () => $$('[data-visit]').forEach(el => (el.innerHTML = bigNum(visits[el.dataset.visit])));
store.visit().then(v => { visits = v || visits; paintVisits(); }).catch(() => {});

/* ---------------- 첫 화면 ---------------- */
async function viewHome() {
  const all = await store.listPosts(); // 한 번에 받아 게시판별로 나눈다
  const L = Object.fromEntries(Object.keys(BOARDS).map(k => [k, all.filter(p => p.board === k)]));
  const col = L.column[0];
  const stat = (label, value, unit) => `<div><dt>${label}</dt><dd>${value}<small>${unit}</small></dd></div>`;
  return `
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-art" aria-hidden="true"></div>
    <div class="wrap hero-in">
      ${col ? `<a class="hero-badge" href="#/post/${esc(col.id)}"><b>새 칼럼</b><span>${esc(col.title)}</span>${chev}</a>` : ''}
      <h1 class="hero-title" id="hero-title">Steady Thinking</h1>
      <p class="hero-sub">꾸준히, 흔들림 없이.<br>사람과 조직의 성장을 천천히 생각합니다.</p>
      <div class="hero-cta">
        <a class="pill dark" href="#/board/column">칼럼 읽기</a>
        <a class="pill ghost" href="#/board/about">소개 보기</a>
      </div>
    </div>
  </section>

  <section class="sec" aria-labelledby="intro-title">
    <div class="wrap">
      <h2 class="h2" id="intro-title">빠르게 결론 내기보다,<br>오래 붙들고 생각합니다.</h2>
      <dl class="stats">
        ${L.column.length ? stat('HRD칼럼', bigNum(L.column.length), '편') : ''}
        ${L.moments.length ? stat('찰나의 순간', bigNum(L.moments.length), '컷') : ''}
        ${stat('오늘 방문', `<span data-visit="today">${bigNum(visits.today)}</span>`, '명')}
        ${stat('누적 방문', `<span data-visit="total">${bigNum(visits.total)}</span>`, '명')}
      </dl>
      <div class="features">
        ${Object.values(BOARDS).map(b => `
        <article class="feature">
          ${icon(b.key)}
          <h3>${b.name}</h3>
          <p>${b.desc}</p>
          ${L[b.key][0] ? `<p class="latest"><span>최근</span>${esc(L[b.key][0].title)}</p>` : ''}
          <div class="ulink-wrap"><a class="ulink" href="#/board/${b.key}">둘러보기 ${chev}</a></div>
        </article>`).join('')}
      </div>
    </div>
  </section>

  <section class="sec" aria-labelledby="col-title">
    <div class="wrap">
      <header class="sec-head center">
        ${tag('HRD칼럼')}
        <h2 class="h2" id="col-title">사람이 자라는 속도를 존중합니다</h2>
        <p class="lead">한 번의 교육보다 오래 남는 리듬에 대해 씁니다.</p>
      </header>
      ${col ? `
      <a class="split-card" href="#/post/${esc(col.id)}">
        <div class="split-text">
          <time class="meta num">${fmtDate(col.created_at)}</time>
          <h3>${esc(col.title)}</h3>
          ${col.summary ? `<p>${esc(col.summary)}</p>` : ''}
          <span class="ulink">글 읽기 ${chev}</span>
        </div>
        <div class="split-img"><img src="${esc(safeUrl(col.cover_url) || 'assets/img/sample-3.jpg')}" alt="" loading="lazy"></div>
      </a>
      ${L.column.length > 1 ? `<ol class="rows more-rows">${L.column.slice(1, 4).map(rowItem).join('')}</ol>` : ''}` : empty('첫 칼럼을 준비하고 있습니다.')}
    </div>
  </section>

  <section class="sec" aria-labelledby="pick-title">
    <div class="wrap picks">
      <div>
        ${tag('추천 콘텐츠')}
        <h2 class="h2" id="pick-title" style="margin-top:24px">오래 남은 것들을<br>골라 나눕니다</h2>
        <p class="lead">읽고, 보고, 들은 것 가운데 다시 꺼내 보게 되는 것들.</p>
        <a class="pill ghost" href="#/board/picks">모두 보기 ${chev}</a>
      </div>
      ${L.picks.length ? `<ul class="pick-list">${L.picks.slice(0, 4).map(p => `
        <li><a class="pick" href="#/post/${esc(p.id)}">${icon('picks')}<span><strong>${esc(p.title)}</strong>${p.summary ? `<span>${esc(p.summary)}</span>` : ''}</span></a></li>`).join('')}</ul>`
        : empty('곧 첫 추천을 올립니다.')}
    </div>
  </section>

  <section class="sec" aria-labelledby="mo-title">
    <div class="wrap">
      <header class="sec-head">
        <div>${tag('찰나의 순간')}<h2 class="h2" id="mo-title" style="margin-top:24px">지나가는 장면 가운데<br>붙잡아 둔 한 컷</h2></div>
        <a class="pill ghost" href="#/board/moments">모두 보기 ${chev}</a>
      </header>
      ${L.moments.length ? gallery(L.moments.slice(0, 3)) : empty('첫 사진을 고르고 있습니다.')}
    </div>
  </section>

  ${contactBand()}`;
}

function gallery(posts) {
  return `<ul class="gallery">${posts.map(p => `
    <li><a href="#/post/${esc(p.id)}">
      <figure><div class="ph"><img src="${esc(safeUrl(p.cover_url))}" alt="${esc(p.title)}" loading="lazy"></div>
      <figcaption><strong>${esc(p.title)}</strong><time class="num">${fmtDate(p.created_at)}</time></figcaption></figure>
      ${p.published ? '' : '<span class="draft">비공개</span>'}
    </a></li>`).join('')}</ul>`;
}

function rowItem(p) {
  return `<li><a class="row" href="#/post/${esc(p.id)}">
    <time class="num" datetime="${esc(p.created_at)}">${fmtDate(p.created_at)}</time>
    <span class="row-main"><strong>${esc(p.title)}${p.published ? '' : '<em class="draft">비공개</em>'}</strong>${p.summary ? `<span>${esc(p.summary)}</span>` : ''}</span>
    ${chev}
  </a></li>`;
}

/* ---------------- 게시판 ---------------- */
async function viewBoard(key) {
  const b = BOARDS[key]; if (!b) return viewNotFound();
  const admin = await store.isAdmin();
  const posts = await store.listPosts({ board: key, drafts: admin });
  let body;
  if (!posts.length) body = empty('아직 올라온 글이 없습니다.');
  else if (key === 'moments') body = gallery(posts);
  else if (key === 'about') {
    const first = await store.getPost(posts[0].id);
    body = `${articleBody(first, true)}${posts.length > 1 ? `<h2 class="sub-head">이전 소개 글</h2><ol class="rows">${posts.slice(1).map(rowItem).join('')}</ol>` : ''}`;
  } else body = `<ol class="rows">${posts.map(rowItem).join('')}</ol>`;
  return `
  <section class="page-head wrap">
    ${tag(`${b.no} · ${b.en}`)}
    <h1 class="page-title">${b.name}</h1>
    <p class="page-desc">${b.desc}</p>
    ${admin ? `<a class="pill dark sm" href="#/admin/write?board=${key}">새 글 쓰기 ${chev}</a>` : ''}
  </section>
  <section class="wrap page-body board-${key}">${body}</section>`;
}

function articleBody(p, inlineCover = false) {
  const cover = safeUrl(p.cover_url);
  return `
  <div class="prose">
    ${inlineCover && cover ? `<figure class="post-cover"><img src="${esc(cover)}" alt=""></figure>` : ''}
    ${p.board !== 'about' && p.summary ? `<p class="lede">${esc(p.summary)}</p>` : ''}
    ${md(p.body)}
    ${/^https?:\/\//.test(p.link_url || '') ? `<p class="source"><a class="pill ghost" href="${esc(p.link_url)}" target="_blank" rel="noopener">원문 보기 ${ext}</a></p>` : ''}
  </div>`;
}

async function viewPost(id) {
  const p = await store.getPost(id); if (!p) return viewNotFound();
  const b = BOARDS[p.board];
  const admin = await store.isAdmin();
  const list = await store.listPosts({ board: p.board, drafts: admin });
  const i = list.findIndex(x => x.id === p.id);
  const newer = list[i - 1], older = list[i + 1];
  const cover = safeUrl(p.cover_url);
  document.title = `${p.title} · Steady Thinking`;
  return `
  <article class="post">
    <header class="page-head wrap post-head">
      <a href="#/board/${b.key}">${tag(b.name)}</a>
      <h1 class="post-title">${esc(p.title)}</h1>
      <p class="post-meta num"><time datetime="${esc(p.created_at)}">${fmtDate(p.created_at)}</time>${p.published ? '' : '<em class="draft">비공개</em>'}
        ${admin ? `<a href="#/admin/write/${esc(p.id)}">수정</a>` : ''}</p>
    </header>
    ${cover ? `<figure class="post-cover"><img src="${esc(cover)}" alt=""></figure>` : ''}
    <div class="wrap post-body page-body" style="padding-bottom:96px">${articleBody(p)}</div>
    <nav class="wrap post-nav" aria-label="이전·다음 글">
      ${older ? `<a href="#/post/${esc(older.id)}"><span>이전 글</span>${esc(older.title)}</a>` : '<span></span>'}
      <a class="pill ghost sm to-list" href="#/board/${b.key}">목록</a>
      ${newer ? `<a href="#/post/${esc(newer.id)}" class="next"><span>다음 글</span>${esc(newer.title)}</a>` : '<span></span>'}
    </nav>
  </article>`;
}

/* ---------------- 문의 ---------------- */
function contactBand(page = false) {
  const floats = [['강의 문의', 9, 18], ['협업 제안', 16, 34], ['칼럼 피드백', 6, 66], ['응원 한마디', 80, 16], ['추천하고 싶은 책', 74, 34], ['HRD 고민 상담', 82, 70]];
  return `
  <section class="contact-band${page ? ' page' : ''}" id="contact" aria-labelledby="contact-title">
    <div class="floaters" aria-hidden="true">${floats.map(([t, x, y]) => `<span class="tag" style="left:${x}%;top:${y}%">${t}</span>`).join('')}</div>
    <div class="wrap contact">
      ${tag('문의')}
      <h2 class="h2" id="contact-title">편하게 남겨 주세요</h2>
      <p class="lead">로그인 없이 바로 남길 수 있습니다. 남긴 내용은 관리자만 봅니다.<br>답장이 필요하면 연락처를 함께 적어 주세요.</p>
      <div class="contact-card">
        <form class="form contact-form" novalidate>
          <div class="field half"><label for="q-name">이름 <small>선택</small></label><input id="q-name" name="name" maxlength="40" autocomplete="name"></div>
          <div class="field half"><label for="q-contact">연락처 <small>선택</small></label><input id="q-contact" name="contact" maxlength="120" autocomplete="email" placeholder="이메일 또는 전화"></div>
          <div class="field"><label for="q-msg">내용</label><textarea id="q-msg" name="message" rows="5" maxlength="3000" required placeholder="문의, 강의·협업 제안, 응원 한마디 모두 좋습니다."></textarea></div>
          <div class="hp" aria-hidden="true"><label>웹사이트<input name="website" tabindex="-1" autocomplete="off"></label></div>
          <div class="form-foot">
            <p class="form-note" aria-live="polite"></p>
            <button class="pill dark" type="submit">보내기 ${chev}</button>
          </div>
        </form>
      </div>
    </div>
  </section>`;
}
function bindContact() {
  const f = $('.contact-form'); if (!f) return;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)); const note = $('.form-note', f);
    if (d.website) return; // 봇
    const message = d.message.trim();
    if (message.length < 2) { note.textContent = '내용을 두 글자 이상 적어 주세요.'; $('#q-msg').focus(); return; }
    const btn = $('button', f); btn.disabled = true; note.textContent = '보내는 중…';
    try {
      await store.sendInquiry({ name: d.name.trim() || null, contact: d.contact.trim() || null, message });
      f.reset(); note.textContent = '잘 받았습니다. 고맙습니다.';
    } catch (err) { note.textContent = `보내지 못했습니다: ${err.message}`; }
    finally { btn.disabled = false; }
  });
}

function viewNotFound() {
  return `<section class="page-head wrap">${tag('404')}<h1 class="page-title">찾는 글이 없습니다</h1><p class="page-desc">주소가 바뀌었거나 비공개로 돌린 글입니다.</p><a class="pill dark" href="#/">처음으로 ${chev}</a></section>`;
}

/* ---------------- 관리자 ---------------- */
async function viewAdmin(sub, arg, params) {
  if (!(await store.isAdmin())) return viewLogin();
  if (sub === 'write') return viewEditor(arg, params);
  const tabs = [['', '글 관리'], ['inbox', '문의함'], ['stats', '방문 통계']];
  let body = '';
  if (!sub) {
    const posts = await store.listPosts({ drafts: true });
    body = `
      <div class="admin-actions">${Object.values(BOARDS).map(b => `<a class="pill ghost sm" href="#/admin/write?board=${b.key}">+ ${b.name}</a>`).join('')}</div>
      <div class="card-box"><table class="table posts-table">
        <thead><tr><th>게시판</th><th>제목</th><th>상태</th><th class="r">작성일</th><th class="r">관리</th></tr></thead>
        <tbody>${posts.map(p => `<tr>
          <td>${BOARDS[p.board].name}</td>
          <td><a href="#/post/${esc(p.id)}">${esc(p.title)}</a></td>
          <td>${p.published ? '공개' : '<em class="draft" style="margin:0">비공개</em>'}</td>
          <td class="r num">${fmtDate(p.created_at)}</td>
          <td class="r"><a class="text-btn" href="#/admin/write/${esc(p.id)}">수정</a><button class="text-btn" data-del="${esc(p.id)}">삭제</button></td>
        </tr>`).join('') || '<tr><td colspan="5">글이 없습니다.</td></tr>'}</tbody>
      </table></div>`;
  } else if (sub === 'inbox') {
    const qs = await store.listInquiries();
    body = qs.length ? `<ul class="inbox">${qs.map(q => `
      <li class="${q.is_read ? 'read' : 'unread'}">
        <div class="inbox-meta num"><time>${fmtDate(q.created_at)} ${new Date(q.created_at).toTimeString().slice(0, 5)}</time>
          <strong>${esc(q.name || '이름 없음')}</strong>${q.contact ? `<span>${esc(q.contact)}</span>` : ''}${q.is_read ? '' : '<em>새 문의</em>'}</div>
        <p>${esc(q.message).replace(/\n/g, '<br>')}</p>
        <div class="inbox-act"><button class="text-btn" data-read="${esc(q.id)}" data-v="${q.is_read ? 0 : 1}">${q.is_read ? '안 읽음으로' : '읽음으로'}</button>
        <button class="text-btn" data-qdel="${esc(q.id)}">삭제</button></div>
      </li>`).join('')}</ul>` : empty('아직 받은 문의가 없습니다.');
  } else if (sub === 'stats') {
    const days = await store.visitDays();
    const max = Math.max(1, ...days.map(d => d.count));
    body = `
      <dl class="stat-row">
        <div><dt>오늘</dt><dd><span data-visit="today">${bigNum(visits.today)}</span><small>명</small></dd></div>
        <div><dt>누적</dt><dd><span data-visit="total">${bigNum(visits.total)}</span><small>명</small></dd></div>
        <div><dt>최근 30일</dt><dd>${bigNum(days.slice(0, 30).reduce((a, d) => a + d.count, 0))}<small>명</small></dd></div>
      </dl>
      <p class="note-block">같은 브라우저는 하루 한 번만 셉니다. 관리자로 로그인한 상태의 방문은 세지 않습니다. 날짜는 한국 시간 기준입니다.</p>
      <div class="card-box"><table class="table">
        <thead><tr><th>날짜</th><th class="r">방문</th><th class="bar-col" aria-hidden="true"></th></tr></thead>
        <tbody>${days.slice(0, 30).map(d => `<tr><td class="num">${esc(d.day).replace(/-/g, '.')}</td><td class="r num">${fmtNum(d.count)}</td>
          <td class="bar-col" aria-hidden="true"><span class="bar" style="width:${(d.count / max) * 100}%"></span></td></tr>`).join('') || '<tr><td colspan="3">아직 기록이 없습니다.</td></tr>'}</tbody>
      </table></div>`;
  }
  return `
  <section class="page-head wrap">
    ${tag('Admin')}
    <h1 class="page-title">관리</h1>
    <nav class="tabs" aria-label="관리 메뉴">${tabs.map(([k, n]) => `<a href="#/admin${k ? '/' + k : ''}" ${k === (sub || '') ? 'aria-current="page"' : ''}>${n}</a>`).join('')}
      <button class="text-btn" data-logout>로그아웃</button></nav>
  </section>
  <section class="wrap page-body admin">${body}</section>`;
}

function viewLogin() {
  return `
  <section class="page-head wrap narrow">
    ${tag('Admin')}
    <h1 class="page-title">관리자 로그인</h1>
    ${DEMO ? '<p class="page-desc">지금은 데모 모드입니다. 비밀번호 <b>demo</b>로 들어갈 수 있습니다.</p>' : '<p class="page-desc">글은 관리자만 쓸 수 있습니다.</p>'}
    <form class="form login-form" style="margin-top:48px">
      <div class="field"><label for="l-email">이메일</label><input id="l-email" name="email" type="email" autocomplete="username" ${DEMO ? 'value="admin@demo"' : 'required'}></div>
      <div class="field"><label for="l-pw">비밀번호</label><input id="l-pw" name="pw" type="password" autocomplete="current-password" required></div>
      <div class="form-foot"><p class="form-note" aria-live="polite"></p><button class="pill dark" type="submit">로그인 ${chev}</button></div>
    </form>
  </section>`;
}

async function viewEditor(id, params) {
  const p = id ? await store.getPost(id) : { board: params.get('board') || 'column', title: '', summary: '', body: '', cover_url: '', link_url: '', published: true };
  if (!p) return viewNotFound();
  return `
  <section class="page-head wrap">
    <a href="#/admin">${tag(id ? '글 수정' : '새 글')}</a>
    <h1 class="page-title">${id ? '글 수정' : '새 글 쓰기'}</h1>
  </section>
  <section class="wrap page-body">
    <form class="form editor" data-id="${esc(id || '')}" style="max-width:960px">
      <div class="field third"><label for="e-board">게시판</label>
        <select id="e-board" name="board">${Object.values(BOARDS).map(b => `<option value="${b.key}" ${b.key === p.board ? 'selected' : ''}>${b.name}</option>`).join('')}</select></div>
      <div class="field third"><label for="e-pub">공개 여부</label>
        <select id="e-pub" name="published"><option value="1" ${p.published ? 'selected' : ''}>공개</option><option value="0" ${p.published ? '' : 'selected'}>비공개(초안)</option></select></div>
      <div class="field"><label for="e-title">제목</label><input id="e-title" name="title" maxlength="200" required value="${esc(p.title)}"></div>
      <div class="field"><label for="e-summary">한 줄 요약 <small>목록과 첫 화면에 보입니다</small></label><input id="e-summary" name="summary" maxlength="400" value="${esc(p.summary)}"></div>
      <div class="field" data-for="picks"><label for="e-link">원문 링크 <small>추천 콘텐츠용 · https://</small></label><input id="e-link" name="link_url" type="url" value="${esc(p.link_url)}"></div>
      <div class="field"><label for="e-cover">대표 사진 <small>찰나의 순간은 필수 · 긴 변 1600px로 줄여 올립니다</small></label>
        <div class="cover-pick">
          <img class="cover-preview" src="${esc(safeUrl(p.cover_url))}" alt="" ${p.cover_url ? '' : 'hidden'}>
          <input id="e-cover" type="file" accept="image/*">
          <input type="hidden" name="cover_url" value="${esc(p.cover_url)}">
          <button type="button" class="text-btn" data-cover-clear ${p.cover_url ? '' : 'hidden'}>사진 빼기</button>
        </div></div>
      <div class="field"><label for="e-body">본문 <small># 제목 · **굵게** · - 목록 · &gt; 인용 · [글](링크) · ![설명](사진주소)</small></label>
        <div class="md-tools"><button type="button" class="pill ghost sm" data-insert-img>본문에 사진 넣기</button><input type="file" accept="image/*" hidden data-body-img>
        <button type="button" class="pill ghost sm" data-preview>미리 보기</button></div>
        <textarea id="e-body" name="body" rows="18">${esc(p.body)}</textarea>
        <div class="prose md-preview" hidden></div></div>
      <div class="form-foot">
        <p class="form-note" aria-live="polite"></p>
        ${id ? `<button type="button" class="text-btn danger" data-del="${esc(id)}">삭제</button>` : ''}
        <button class="pill dark" type="submit">${id ? '저장' : '올리기'} ${chev}</button>
      </div>
    </form>
  </section>`;
}

function bindAdmin() {
  // 처리하다 실패하면 이유를 알려 준다 (예: 로그인이 풀린 경우)
  const act = fn => async e => { try { await fn(e.currentTarget); } catch (err) { toast(err.message); } };
  $('[data-logout]')?.addEventListener('click', act(async () => { await store.signOut(); toast('로그아웃했습니다.'); route(); }));
  $$('[data-del]').forEach(b => b.addEventListener('click', act(async () => {
    if (!confirm('이 글을 지울까요? 되돌릴 수 없습니다.')) return;
    await store.deletePost(b.dataset.del); toast('지웠습니다.'); dirty = false;
    location.hash.startsWith('#/admin/write') ? (location.hash = '#/admin') : route(true);
  })));
  $$('[data-read]').forEach(b => b.addEventListener('click', act(async () => { await store.setInquiryRead(b.dataset.read, b.dataset.v === '1'); route(true); })));
  $$('[data-qdel]').forEach(b => b.addEventListener('click', act(async () => { if (confirm('이 문의를 지울까요?')) { await store.deleteInquiry(b.dataset.qdel); route(true); } })));

  const login = $('.login-form');
  login?.addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(login)); const note = $('.form-note', login);
    const btn = $('button[type=submit]', login); btn.disabled = true; note.textContent = '확인 중…';
    try { await store.signIn(d.email.trim(), d.pw); toast('어서 오세요.'); route(); } catch (err) { note.textContent = err.message; btn.disabled = false; }
  });

  const ed = $('.editor'); if (!ed) return;
  const boardSel = $('#e-board', ed), linkField = $('[data-for="picks"]', ed);
  const syncBoard = () => (linkField.hidden = boardSel.value !== 'picks');
  boardSel.addEventListener('change', syncBoard); syncBoard();
  const note = $('.form-note', ed), coverIn = $('[name="cover_url"]', ed), prev = $('.cover-preview', ed), clear = $('[data-cover-clear]', ed);
  const saveBtn = $('button[type=submit]', ed);
  let uploading = 0; // 사진이 올라가는 동안에는 저장을 잠시 막는다
  ed.addEventListener('input', () => { dirty = true; });
  $('#e-cover', ed).addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    note.textContent = '사진 올리는 중…'; uploading++;
    try { const url = await store.uploadImage(f); coverIn.value = url; prev.src = url; prev.hidden = false; clear.hidden = false; dirty = true; note.textContent = '사진을 올렸습니다.'; }
    catch (err) { note.textContent = `사진을 올리지 못했습니다: ${err.message}`; e.target.value = ''; }
    finally { uploading--; }
  });
  clear.addEventListener('click', () => { coverIn.value = ''; prev.hidden = true; clear.hidden = true; $('#e-cover', ed).value = ''; dirty = true; });
  const bodyEl = $('#e-body', ed), bodyImg = $('[data-body-img]', ed);
  $('[data-insert-img]', ed).addEventListener('click', () => bodyImg.click());
  bodyImg.addEventListener('change', async () => {
    const f = bodyImg.files[0]; if (!f) return; note.textContent = '사진 올리는 중…'; uploading++;
    try {
      const url = await store.uploadImage(f); const pos = bodyEl.selectionStart ?? bodyEl.value.length;
      bodyEl.setRangeText(`\n![사진](${url})\n`, pos, pos, 'end'); dirty = true; note.textContent = '본문에 사진을 넣었습니다.';
    } catch (err) { note.textContent = `사진을 올리지 못했습니다: ${err.message}`; }
    finally { uploading--; }
    bodyImg.value = '';
  });
  const pv = $('.md-preview', ed);
  $('[data-preview]', ed).addEventListener('click', e => {
    const on = pv.hidden; pv.hidden = !on; bodyEl.hidden = on;
    if (on) pv.innerHTML = md(bodyEl.value);
    e.currentTarget.textContent = on ? '다시 쓰기' : '미리 보기';
  });
  ed.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(ed));
    const post = { id: ed.dataset.id || undefined, board: d.board, title: d.title.trim(), summary: d.summary.trim(), body: d.body,
      cover_url: d.cover_url, link_url: d.board === 'picks' ? d.link_url.trim() : '', published: d.published === '1' };
    if (!post.title) { note.textContent = '제목을 적어 주세요.'; $('#e-title').focus(); return; }
    if (post.board === 'moments' && !post.cover_url) { note.textContent = '찰나의 순간에는 사진이 필요합니다.'; return; }
    if (post.link_url && !/^https?:\/\//.test(post.link_url)) { note.textContent = '링크는 https:// 로 시작해야 합니다.'; return; }
    if (uploading) { note.textContent = '사진을 올리는 중입니다. 끝난 뒤 다시 눌러 주세요.'; return; }
    note.textContent = '저장 중…'; saveBtn.disabled = true; // 두 번 눌러 같은 글이 두 개 생기지 않게
    try { const saved = await store.savePost(post); dirty = false; toast('저장했습니다.'); location.hash = `#/post/${saved.id}`; }
    catch (err) { note.textContent = `저장하지 못했습니다: ${err.message}`; saveBtn.disabled = false; }
  });
}

/* ---------------- 라우터 ---------------- */
const TITLES = { '': 'Steady Thinking', contact: '문의 · Steady Thinking', admin: '관리 · Steady Thinking' };
let dirty = false;            // 글쓰기 화면에 저장하지 않은 내용이 있는지
let lastHash = location.hash; // 지금 그려진 화면의 주소
async function route(keepScroll) {
  const my = (route.seq = (route.seq || 0) + 1); // 빠르게 여러 번 이동해도 마지막 화면만 그린다
  const y = window.scrollY;
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [a = '', b, c] = path.split('/');
  const params = new URLSearchParams(query);
  document.body.classList.toggle('has-hero', a === '');
  document.title = a === 'board' && BOARDS[b] ? `${BOARDS[b].name} · Steady Thinking` : (TITLES[a] || 'Steady Thinking');
  $$('.nav a, .mobile-menu a').forEach(l => l.toggleAttribute('aria-current', l.getAttribute('href') === `#/${path}`));
  closeMenu();
  let html;
  try {
    html = a === '' ? await viewHome()
      : a === 'board' ? await viewBoard(b)
      : a === 'post' ? await viewPost(b)
      : a === 'contact' ? contactBand(true)
      : a === 'admin' ? await viewAdmin(b, c, params)
      : viewNotFound();
  } catch (err) {
    console.error(err);
    html = `<section class="page-head wrap">${tag('Error')}<h1 class="page-title">잠시 문제가 생겼습니다</h1><p class="page-desc">${esc(err.message)}</p><button class="pill dark" type="button" data-retry>다시 시도 ${chev}</button></section>`;
  }
  if (my !== route.seq) return; // 그 사이 다른 화면으로 이동했다
  dirty = false; lastHash = location.hash;
  main.innerHTML = (DEMO && a === 'admin' ? '<p class="demo-flag"><span>데모 모드 · 이 브라우저에만 저장됩니다. 운영하려면 assets/js/config.js에 Supabase 값을 넣으세요.</span></p>' : '') + html;
  bindContact(); bindAdmin(); paintVisits(); onScroll();
  $('[data-retry]')?.addEventListener('click', () => route());
  store.isAdmin().then(ad => { $('.footer-bottom a').textContent = ad ? '관리 화면' : '관리자 로그인'; }).catch(() => {});
  if (keepScroll === true) window.scrollTo(0, y); // 읽음 처리·삭제처럼 같은 화면을 다시 그릴 때는 보던 위치 그대로
  else if (route.done) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  route.done = true;
}

/* ---------------- 머리말·메뉴 ---------------- */
const header = $('.site-header'), menuBtn = $('.menu-btn'), menu = $('#mobile-menu');
function onScroll() { header.classList.toggle('solid', window.scrollY > 24); }
function closeMenu() { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); }
menuBtn.addEventListener('click', () => {
  const open = menu.hidden; menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
});
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('hashchange', () => {
  // 글을 쓰다가 저장하지 않고 다른 화면으로 가려 하면 한 번 묻는다
  if (dirty && location.hash !== lastHash && !confirm('저장하지 않은 글이 있습니다. 이 화면을 나가면 사라집니다. 나갈까요?')) {
    history.replaceState(null, '', lastHash || '#/'); return;
  }
  route();
});
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
$('[data-year]').textContent = new Date().getFullYear();
$('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
route();
