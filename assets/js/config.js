// ------------------------------------------------------------
// Steady Thinking 설정
// Supabase 프로젝트를 만든 뒤 아래 두 값을 채우면 실제 운영 모드로 바뀝니다.
// (Supabase 대시보드 > Project Settings > API 에서 Project URL, anon public key 복사)
// anon key는 공개되어도 되는 키입니다. 권한은 supabase/schema.sql 의 RLS 정책이 지킵니다.
// 두 값이 비어 있으면 '데모 모드'로 동작합니다 (이 브라우저에만 저장, 관리자 비밀번호: demo).
// ------------------------------------------------------------
window.ST_CONFIG = {
  SUPABASE_URL: 'https://rssftxrdqtezfqlxkgts.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_Ue-nzQ0h3F_gokKGlWcIQw_dv_S5jmo',  // 공개용(publishable) 키
};
// 운영 모드에서는 DB 서버와의 연결을 미리 열어 첫 화면이 빨리 뜨게 한다.
(function (c) {
  if (!c.SUPABASE_URL) return;
  ['preconnect', 'modulepreload'].forEach(function (rel, i) {
    var l = document.createElement('link'); l.rel = rel;
    l.href = i ? 'assets/js/vendor/supabase-2.121.0.js' : c.SUPABASE_URL;
    if (!i) l.crossOrigin = 'anonymous';
    document.head.appendChild(l);
  });
})(window.ST_CONFIG);
