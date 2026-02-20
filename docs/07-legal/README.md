# 07-legal: 법적 문서 버전 관리

이 폴더는 앱의 법적 문서(개인정보처리방침, 이용약관 등)를 버전 관리합니다.

---

## 폴더 구조

```
docs/07-legal/
├── README.md                         ← 이 파일 (가이드)
│
├── privacy-policy/                   ← 개인정보처리방침
│   ├── CURRENT.md                    ← 현재 적용 버전
│   ├── v1.0.0_2026-02-13.md          ← 최초 버전
│   └── CHANGELOG.md                  ← 변경 이력
│
├── terms-of-service/                 ← 서비스 이용약관
│   ├── CURRENT.md
│   ├── v1.0.0_2026-02-13.md
│   └── CHANGELOG.md
│
└── data-collection/                  ← 수집 데이터 명세
    ├── CURRENT.md
    ├── v1.0.0_2026-02-13.md
    └── CHANGELOG.md
```

---

## 파일 규칙

| 파일 | 설명 |
|------|------|
| `CURRENT.md` | **항상 최신 버전** - 이 파일이 현재 적용 중인 문서 |
| `v{X}.{Y}.{Z}_{YYYY-MM-DD}.md` | 아카이브된 이전 버전 |
| `CHANGELOG.md` | 모든 변경 이력 기록 |

---

## 버전 번호 규칙 (Semantic Versioning)

| 변경 유형 | 버전 | 예시 |
|----------|------|------|
| **Major** | X.0.0 | 수집 데이터 종류 변경, 제3자 제공 추가/삭제 |
| **Minor** | 0.X.0 | 문구 수정, 연락처 변경, 섹션 추가 |
| **Patch** | 0.0.X | 오타 수정, 포맷팅 변경 |

---

## 새 버전 추가 가이드

### 1. 기존 버전 아카이브
```bash
# 예: 개인정보처리방침 v1.0.0 → v1.1.0 업데이트 시
cp privacy-policy/CURRENT.md privacy-policy/v1.0.0_2026-02-13.md
```

### 2. CURRENT.md 수정
- 내용 수정
- 상단의 버전 번호 및 시행일 업데이트

### 3. CHANGELOG.md 업데이트
```markdown
## [1.1.0] - 2026-03-01
### Changed
- 연락처 이메일 변경
### Added
- Google 로그인 관련 수집 정보 추가
```

### 4. HTML 파일 동기화
```bash
# Markdown → HTML 변환 또는 직접 수정
# frontend/public/privacy-policy.html
# frontend/public/terms-of-service.html
```

### 5. 빌드 & 배포
```bash
cd frontend && npm run build && cd ..
npx cap sync android
./scripts/deploy-frontend.sh
```

### 6. 커밋
```bash
git add docs/07-legal/
git commit -m "docs: update privacy-policy to v1.1.0"
```

---

## 법적 문서 수정 체크리스트

변경 시 반드시 확인:

- [ ] `CURRENT.md` 수정 완료
- [ ] 이전 버전 파일 생성 (`v{버전}_{날짜}.md`)
- [ ] `CHANGELOG.md` 업데이트
- [ ] `frontend/public/*.html` 동기화
- [ ] Play Console 개인정보처리방침 URL 정상 작동 확인
- [ ] Major 변경 시 앱 업데이트 + 사용자 재동의 필요 여부 검토

---

## 연결된 파일 목록

| 위치 | 용도 |
|------|------|
| `frontend/public/privacy-policy.html` | 웹 배포 (CloudFront) |
| `frontend/public/terms-of-service.html` | 웹 배포 (CloudFront) |
| `docs/PRIVACY_POLICY.md` | (레거시) 기존 파일 - 07-legal로 이관됨 |

### 외부 링크
- **Play Store 개인정보처리방침**: https://d3pw62uy753kuv.cloudfront.net/privacy-policy.html
- **앱 내 설정**: 설정 > 개인정보처리방침 (WebView로 연결)

---

## 현재 버전 현황

| 문서 | 버전 | 시행일 |
|------|------|--------|
| 개인정보처리방침 | v1.0.0 | 2026-02-13 |
| 서비스 이용약관 | v1.0.0 | 2026-02-13 |
| 수집 데이터 명세 | v1.0.0 | 2026-02-13 |

---

## 수집 데이터 요약 (AI English Call)

| 데이터 유형 | 수집 방법 | 저장 위치 | 보관 기간 |
|------------|----------|----------|----------|
| 기기 식별자 (UUID) | 자동 | DynamoDB | 앱 삭제 시 |
| 음성 데이터 | 마이크 | 실시간 처리 | 즉시 삭제 |
| 대화 내용 | AI 대화 | DynamoDB | 90일 TTL |
| 학습 기록 | 자동 | DynamoDB | 앱 삭제 시 |
| Google 계정 (선택) | OAuth | Cognito | 탈퇴 시 |

### 제3자 제공

| 수탁업체 | 위탁 업무 | 데이터 | 보관 |
|---------|----------|--------|------|
| AWS (Transcribe) | 음성 인식 | 음성 | 즉시 삭제 |
| AWS (Polly) | 음성 합성 | 텍스트 | 즉시 삭제 |
| Anthropic (Claude) | AI 대화 | 텍스트 | 30일 |
| ElevenLabs | 음성 클로닝 | 음성 샘플 | 사용자 삭제 시 |
| Google (OAuth) | 인증 | 이메일, 이름 | 탈퇴 시 |
