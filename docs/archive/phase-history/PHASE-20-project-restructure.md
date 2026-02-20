# Phase 20: 프로젝트 구조 리팩토링

**기간**: 2026-02-13
**상태**: ✅ 완료

---

## 목표

1. Frontend/Backend 폴더 분리
2. 문서 구조 재정리
3. Android OAuth 딥링크 설정
4. 불필요한 파일 정리

---

## 변경 사항

### 1. 프로젝트 구조 분리

**Before:**
```
ringgle-v2/
├── src/              # 프론트엔드 소스
├── public/
├── dist/
├── backend/          # 백엔드 (Lambda)
├── android/
├── ios/
├── docs/
├── lambda/           # 예약 푸시 핸들러
├── package.json      # 모든 의존성
└── ...
```

**After:**
```
ringgle-v2/
├── frontend/              # 프론트엔드 전용
│   ├── src/
│   ├── public/
│   ├── dist/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json       # React/Vite 의존성
│   └── .env
├── backend/               # 백엔드 전용
│   ├── lambda_function.py
│   ├── handlers/
│   ├── utils/
│   ├── prompts/
│   └── scheduled-push/    # (lambda/ 에서 이동)
├── android/               # Capacitor Android
├── ios/                   # Capacitor iOS
├── docs/                  # 문서 (재정리됨)
├── scripts/               # 배포 스크립트
├── capacitor.config.json  # Capacitor 설정
├── package.json           # Capacitor 의존성만
└── README.md
```

### 2. 문서 구조 재정리

```
docs/
├── 00-project/            # 프로젝트 개요
│   ├── PROJECT_SUMMARY.md
│   ├── TEAM_OVERVIEW.md
│   ├── TIMELINE.md
│   ├── DIAGRAMS.md
│   ├── LOGIC_DIAGRAMS.md
│   └── STRUCTURE.md
├── 01-technical/          # 기술 문서
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── BACKEND-API.md
│   ├── DATABASE_ERD.md
│   ├── AI_PIPELINE.md
│   └── ...
├── 02-features/           # 기능 명세
│   ├── FEATURE_LIST.md
│   ├── FEATURE_SPECS.md
│   ├── UI_UX_SPECIFICATION.md
│   └── ...
├── 03-infrastructure/     # 인프라
│   ├── AWS_INFRASTRUCTURE.md
│   ├── API_REFERENCE.md
│   └── INFRASTRUCTURE_COST.md
├── 04-qa/                 # QA
│   ├── QA-CHECKLIST.md
│   ├── EDUTECH_CHECKLIST.md
│   └── ...
├── 05-prompts/            # AI 프롬프트
│   ├── 00-INDEX.md
│   ├── 01-SYSTEM.md
│   └── ...
└── archive/               # 히스토리
    ├── phase-history/
    ├── DEVELOPMENT_LOG.md
    └── VERSION_HISTORY.md
```

### 3. Android OAuth 딥링크 설정

**AndroidManifest.xml 추가:**
```xml
<!-- OAuth Deep Link Handler -->
<intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="com.aienglish.call" />
</intent-filter>
```

**AuthContext.jsx 수정:**
- Browser 플러그인을 사용한 외부 브라우저 OAuth
- Deep link 콜백 처리 추가

**capacitor.js 추가:**
- `setupDeepLinkListener()` 함수 추가
- OAuth 콜백 URL 파싱 및 처리

### 4. 삭제된 파일

- `backend/*.zip` - 오래된 Lambda 배포 패키지
- `backend/lambda_function_backup.py` - 백업 파일
- `ringle-ui-reference/` - UI 참고 이미지 (30개)
- `screenshots/` - HTML 스크린샷 템플릿
- `feature-graphic.html` - 플레이스토어 그래픽 HTML
- `.DS_Store` - macOS 시스템 파일

---

## 수정된 파일

| 파일 | 변경 내용 |
|------|----------|
| `capacitor.config.json` | webDir: "dist" → "frontend/dist" |
| `package.json` | Root에 Capacitor 전용 package.json 생성 |
| `frontend/package.json` | React/Vite 의존성 분리 |
| `scripts/deploy-frontend.sh` | 경로 업데이트 |
| `.gitignore` | frontend/ 경로 추가 |
| `android/app/build.gradle` | versionCode 14, versionName 1.1.4 |
| `android/app/src/main/AndroidManifest.xml` | OAuth 딥링크 추가 |
| `frontend/src/auth/AuthContext.jsx` | Browser 플러그인 OAuth |
| `frontend/src/utils/capacitor.js` | 딥링크 리스너 추가 |

---

## 새 명령어

| 작업 | 명령어 |
|------|--------|
| 개발 서버 | `npm run dev` (root) 또는 `cd frontend && npm run dev` |
| 빌드 | `npm run build` (root) 또는 `cd frontend && npm run build` |
| Capacitor Sync | `npx cap sync android` (root) |
| Android 열기 | `npx cap open android` (root) |

---

## 커밋 로그

```
38fae63 refactor: Separate frontend and backend folder structure
a20f27b chore: Reorganize project structure (pre-frontend-backend split)
f4960a2 fix: Android Google OAuth 로그인 딥링크 설정
```

---

## 참고사항

### AWS Cognito 설정 확인 필요
OAuth 딥링크가 작동하려면 AWS Cognito에서 다음 Redirect URI가 등록되어 있어야 함:
- `com.aienglish.call://auth/callback`

### 롤백 방법
문제 발생 시 `a20f27b` 커밋으로 롤백 가능:
```bash
git reset --hard a20f27b
```

---

## 다음 단계

- [ ] AWS Cognito Redirect URI 등록 확인
- [ ] Android 앱 테스트 (OAuth 로그인)
- [ ] iOS 프로젝트 동일하게 설정
- [ ] Play Store 제출 (versionCode 14)
