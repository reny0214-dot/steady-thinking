# Steady Thinking

정적 홈페이지(HTML·CSS·JS)와 Supabase 무료 DB로 만든 개인 사이트입니다. 서버 비용 없이 운영할 수 있습니다.

- 공개 주소: https://reny0214-dot.github.io/steady-thinking/
- 관리자 화면: 홈페이지 맨 아래 `관리자 로그인` 또는 주소 뒤에 `#/admin`

| 기능 | 구현 |
|---|---|
| 게시판 4개 (자기소개 · HRD칼럼 · 추천 콘텐츠 · 찰나의 순간) | `posts` 테이블. 읽기는 누구나, **쓰기·수정·삭제는 관리자만** (DB 보안 정책 RLS로 막음) |
| 방문자 수 (오늘 · 누적) | `track_visit()` 함수. 같은 브라우저는 하루 한 번, 관리자 방문은 세지 않음. 한국 시간 기준 |
| 문의 남기기 | 로그인 없이 작성. **관리자만 읽기**. 같은 내용 반복·도배 차단 (1분 10건, 하루 300건 상한) |
| 관리자 화면 | 바닥글의 `관리자 로그인` 링크 → 글 관리 / 문의함 / 방문 통계 |
| 사진 | 올릴 때 긴 변 1600px로 자동 축소 → Supabase Storage |

## 폴더

```
index.html              페이지 뼈대
assets/css/style.css    디자인
assets/js/config.js     ← Supabase 주소와 키를 넣는 곳
assets/js/store.js      데이터 (Supabase / 데모)
assets/js/app.js        화면과 관리자 기능
assets/js/vendor/       Supabase 연결 라이브러리 (버전을 고정해 함께 올려 둔 파일, 라이선스 포함)
assets/img/             엠블럼(emblem*.svg), 파비콘·홈 화면 아이콘, 히어로 사진
assets/fonts/           Paperlogy (SIL OFL 1.1)
supabase/schema.sql     DB 테이블과 보안 정책
_src/                   엠블럼·히어로·글꼴을 만든 스크립트 (배포에는 필요 없음)
```

## 엠블럼: 북극성과 수평선

밤새 자리를 지키는 북극성은 흔들리지 않는 기준이고, 그 별을 보며 꾸준히 걸어간다는 뜻을 담았습니다. 아래 줄들은 수평선과 물에 비친 빛입니다.

| 파일 | 쓰는 곳 |
|---|---|
| `emblem.svg` | 마크만 (별 + 수평선) |
| `emblem-lockup.svg` | 마크 + `Steady Thinking` 글자. 머리말·바닥글. 글자가 수평선 위에 놓이도록 밑선을 맞춤 |
| `emblem-badge.svg` | 마크 + 이름 + `꾸준히, 흔들림 없이`. 명함·프로필용 |
| `favicon.svg`, `favicon-48.png`, `apple-touch-icon.png` | 브라우저 탭, 휴대폰 홈 화면 아이콘 |

모양을 바꾸려면 `_src/make_emblem_final.py`의 숫자를 고친 뒤 `python _src/make_emblem_final.py <Paperlogy-5Medium.ttf 경로>`를 실행합니다.

## 지금 바로 미리 보기 (데모 모드)

`config.js`가 비어 있으면 데모 모드로 돌아갑니다. 글과 문의는 이 브라우저에만 저장되고, 관리자 비밀번호는 `demo`입니다.
ES 모듈을 쓰므로 파일을 더블클릭하지 말고 간단한 서버로 엽니다.

```bash
cd steady-thinking
python -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 실제 운영: 무료로 띄우기 (약 20분)

### 1단계. Supabase (DB + 관리자 로그인 + 사진 저장, 무료)

1. https://supabase.com 가입 → **New project** (Region: Northeast Asia (Seoul))
2. 왼쪽 **SQL Editor** → `supabase/schema.sql` 내용을 통째로 붙여 넣고 **Run**
3. **Authentication → Users → Add user → Create new user**: 내 이메일과 비밀번호 입력 (Auto Confirm 체크)
4. 다시 SQL Editor에서 내 이메일로 관리자 등록:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = '내이메일@example.com'
   on conflict do nothing;
   ```
5. **Authentication → Sign In / Providers → Email**에서 **Allow new users to sign up 끄기**.
   (켜져 있어도 관리자 목록에 없는 계정은 글을 못 쓰지만, 불필요한 가입을 막기 위해 끕니다.)
6. **Project Settings → API**에서 `Project URL`과 `anon public` 키를 복사해 `assets/js/config.js`에 붙여 넣기.
   anon 키는 공개되어도 괜찮습니다. `service_role` 키는 **절대 넣지 마세요.**

### 2단계. GitHub Pages로 공개 (무료)

빌드 과정이 없는 정적 사이트라 폴더를 그대로 올리면 됩니다. GitHub Pages 무료 플랜은 **공개(Public) 저장소**에서 동작합니다.
(저장소가 공개여도 안전합니다. anon 키는 원래 공개용이고, 글쓰기·문의 읽기 권한은 Supabase가 막습니다.)

```bash
cd steady-thinking
git init -b main
git add .
git commit -m "Steady Thinking 홈페이지"
gh repo create steady-thinking --public --source . --push      # GitHub CLI가 있으면
# 없으면 github.com에서 빈 저장소를 만든 뒤:
# git remote add origin https://github.com/<아이디>/steady-thinking.git && git push -u origin main
```

그다음 저장소 **Settings → Pages → Build and deployment**
- Source: **Deploy from a branch**
- Branch: **main** / **/(root)** → Save

1~2분 뒤 `https://<아이디>.github.io/steady-thinking/` 주소로 열립니다. 이후에는 파일을 고쳐 `git push`만 하면 자동으로 다시 게시됩니다.
(`.nojekyll` 파일이 들어 있어 GitHub의 Jekyll 변환을 건너뜁니다. 지우지 마세요.)

배포 후 Supabase **Authentication → URL Configuration → Site URL**에 위 주소를 넣어 두세요.

> 글과 사진은 Supabase에 저장되므로, 글을 쓸 때마다 GitHub에 올릴 필요는 없습니다. GitHub에는 디자인·코드가 바뀔 때만 push 합니다.

### 3단계. (선택) 내 도메인

도메인(연 1~2만 원)을 산 뒤 저장소 **Settings → Pages → Custom domain**에 입력하고, 도메인 업체 DNS에 `CNAME <아이디>.github.io`를 추가하면 됩니다. HTTPS는 자동으로 붙습니다. 도메인 없이도 운영에는 문제없습니다.

## 알아 둘 점

- **Supabase 무료 플랜은 7일 동안 요청이 전혀 없으면 프로젝트가 일시 정지**됩니다. 방문자가 있으면 문제없고, 멈추면 대시보드에서 Restore를 누르면 됩니다. 무료 한도: DB 500MB, 파일 1GB.
- 방문자 수는 "같은 브라우저 하루 1회" 기준이라 정확한 순방문자와는 조금 다를 수 있습니다. 더 자세한 통계가 필요하면 Cloudflare Web Analytics(무료, 쿠키 없음)를 함께 쓰면 됩니다.
- 주소가 `#/post/...` 형식이라 검색엔진 노출은 약한 편입니다. 개인 기록 사이트로는 충분합니다.
- 본문은 간단한 마크다운을 지원합니다: `## 소제목`, `**굵게**`, `- 목록`, `> 인용`, `[글](링크)`, `![설명](사진주소)`. HTML은 모두 글자로 처리되어 스크립트가 실행되지 않습니다.
- 데모 글(예시 8개)은 데모 모드에만 있습니다. 실제 운영 DB는 비어서 시작합니다.
- **비밀번호를 잊었을 때**: Supabase 대시보드 **Authentication → Users**에서 내 계정을 지우고 같은 이메일로 다시 만든 뒤(Auto Confirm 체크), `supabase/schema.sql` 맨 아래의 관리자 등록 줄을 SQL Editor에서 한 번 실행합니다. 글과 사진은 그대로 남습니다.
- **글을 지워도 올렸던 사진 파일은 저장소에 남습니다.** 사진 한 장은 올릴 때 0.2~0.5MB로 줄어들어 무료 1GB에 2,000장 이상 들어갑니다. 정리가 필요하면 대시보드 **Storage → media**에서 지웁니다.
- **코드를 고쳤을 때**: `index.html`의 `?v=3` 숫자들과 `assets/js/app.js` 첫 줄의 `store.js?v=3`을 함께 올립니다. 방문자 브라우저가 예전 파일을 쓰지 않게 하는 표시입니다.
- **주소가 바뀌면**(내 도메인 연결 등) `index.html` 위쪽의 `og:url`, `og:image`, `canonical` 주소도 새 주소로 바꿉니다. 카카오톡 등에 링크를 붙였을 때 나오는 미리보기에 쓰입니다.
- Supabase 연결 라이브러리는 외부 서버(CDN)에서 받지 않고 `assets/js/vendor/`에 넣어 둔 파일을 씁니다. 새 버전으로 바꾸는 방법은 그 폴더의 `LICENSES.txt` 끝에 있습니다.
