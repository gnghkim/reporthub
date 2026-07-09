# ReportHub

HTML/PDF 리포트를 업로드해서 링크로 배포하는 시스템.

- **공개 리포트**: 누구나 링크로 열람
- **비공개 리포트**: 리포트별 비밀번호 입력 후 열람
- **관리자**: 로그인 후 업로드 / 수정 / 삭제 / 공개 설정
- **검색**: 좌측 사이드바 즉시 필터(제목·태그·분류) + 홈 화면 전체 검색(본문 텍스트 포함)
- **자동 태깅**: 업로드 시 본문 텍스트를 추출해 Gemini API로 카테고리·태그 자동 생성 (`GEMINI_API_KEY` 필요, 없으면 수동 입력)

## 기술 스택

Next.js (App Router) · SQLite (better-sqlite3) · Tailwind CSS · Docker

파일은 `data/files/`, 메타데이터는 `data/db.sqlite`에 저장됩니다.

## 개발 환경 실행

```bash
npm install

# 관리자 비밀번호 해시 생성 (이스케이프된 복사용 값까지 출력됨)
node scripts/hash-password.mjs 내비밀번호

# .env.local 생성 (.env.example 참고)
#   SESSION_SECRET=아무 긴 랜덤 문자열
#   ADMIN_PASSWORD_HASH=위에서 생성한 해시
# ⚠️ Next.js가 .env 값의 $를 변수로 확장하므로 해시의 $는 \$로 이스케이프 필요
#    (스크립트가 출력하는 ".env용" 값을 그대로 복사하면 됨)

npm run dev
```

- 공개 목록: http://localhost:3000
- 관리자: http://localhost:3000/admin

## 배포 (Docker)

```bash
# .env 파일 생성 (.env.example 참고)
docker compose up -d --build
```

- 업로드 파일과 DB는 `./data` 볼륨에 저장되므로 컨테이너를 재생성해도 유지됩니다.
- 프로덕션에서는 세션 쿠키에 `Secure` 플래그가 붙으므로 **HTTPS(리버스 프록시) 뒤에서 운영해야 로그인이 유지됩니다** (Caddy, nginx + certbot 등).
- bcrypt 해시의 `$` 문자가 compose 변수 치환으로 해석되면 `.env`에서 `$`를 `$$`로 이스케이프하세요.

## 주요 경로

| 경로 | 설명 |
|---|---|
| `/` | 공개 리포트 목록 |
| `/r/[slug]` | 리포트 뷰어 (비공개는 비밀번호 입력) |
| `/admin` | 관리자 대시보드 (업로드·수정·삭제) |
| `/api/files/[slug]` | 접근 검사 후 파일 스트리밍 |

## 보안 메모

- 모든 파일 접근은 `/api/files/[slug]` 라우트를 거쳐 권한 검사 후 스트리밍됩니다 (정적 공개 폴더 미사용).
- 비공개 리포트 비밀번호와 관리자 비밀번호는 bcrypt 해시로 저장됩니다.
- 열람 허가는 리포트별 서명 JWT 쿠키(24시간)로 유지됩니다.
- 업로드된 HTML은 `sandbox` iframe(same-origin 미허용)으로 렌더링되어 쿠키 접근이 차단됩니다.
