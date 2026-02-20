# 커밋 메시지 규칙

## Conventional Commits

### 형식

```
<type>(<scope>): <subject>

<body>

<footer>
```

### 필수 요소

```
<type>: <subject>
```

---

## Type 목록

| Type | 설명 | Emoji |
|------|------|-------|
| `feat` | 새 기능 | ✨ |
| `fix` | 버그 수정 | 🐛 |
| `docs` | 문서 | 📝 |
| `style` | 포맷팅 (코드 변경 없음) | 💄 |
| `refactor` | 리팩토링 | ♻️ |
| `perf` | 성능 개선 | ⚡ |
| `test` | 테스트 | ✅ |
| `build` | 빌드 시스템 | 📦 |
| `ci` | CI 설정 | 👷 |
| `chore` | 기타 변경 | 🔧 |
| `revert` | 커밋 되돌리기 | ⏪ |

---

## Scope (선택)

변경 범위를 나타냄:

```
feat(auth): Google 로그인 추가
fix(android): 딥링크 처리 오류 수정
docs(readme): 설치 가이드 업데이트
refactor(api): 호출 로직 분리
```

### 프로젝트 Scope 예시

| Scope | 설명 |
|-------|------|
| `auth` | 인증 관련 |
| `android` | Android 플랫폼 |
| `ios` | iOS 플랫폼 |
| `api` | API 호출 |
| `ui` | UI 컴포넌트 |
| `lambda` | Lambda 백엔드 |
| `docs` | 문서 |

---

## Subject 작성 규칙

1. **명령형 사용**: "추가", "수정", "삭제" (O) / "추가함", "수정했음" (X)
2. **첫 글자 소문자** (영어 사용 시)
3. **마침표 없음**
4. **50자 이내**

### 좋은 예

```
feat: 퀴즈 저장 시스템 추가
fix: OAuth 콜백 리다이렉트 오류 수정
docs: Play Store 출시 가이드 추가
chore: versionCode 14로 업데이트
refactor: frontend/backend 폴더 분리
```

### 나쁜 예

```
update.                          ← 무엇을 업데이트?
fixed bug                        ← 어떤 버그?
WIP                              ← 미완성 커밋
많은 것을 수정함                  ← 구체적이지 않음
```

---

## Body (선택)

- 변경 이유 설명
- 빈 줄로 subject와 구분
- 72자 줄바꿈 권장

```
feat: 퀴즈 저장 시스템 추가

퀴즈 결과를 DynamoDB에 저장하여 사용자가
이전 퀴즈 기록을 확인할 수 있도록 함.

- 퀴즈 완료 시 자동 저장
- 날짜별 조회 기능
- 90일 TTL 적용
```

---

## Footer (선택)

### Breaking Changes

```
feat: API 응답 구조 변경

BREAKING CHANGE: chat API 응답에서
`response` 필드가 `message`로 변경됨
```

### Issue 참조

```
fix: 로그인 오류 수정

Closes #123
Fixes #456
```

---

## Claude Code 커밋 서명

Claude Code로 작업 시 자동 추가:

```
🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>
```

---

## 실제 예시

### 기능 추가

```bash
git commit -m "feat(auth): Google OAuth 로그인 추가

- @capacitor/browser 플러그인 사용
- 딥링크 콜백 처리 구현
- Cognito 토큰 저장

🤖 Generated with [Claude Code](https://claude.com/claude-code)"
```

### 버그 수정

```bash
git commit -m "fix(android): OAuth 딥링크 리다이렉트 오류 수정

AndroidManifest.xml에 intent-filter 추가하여
com.aienglish.call:// 스킴 처리"
```

### 문서 업데이트

```bash
git commit -m "docs: PHASE-20 프로젝트 구조 리팩토링 문서 추가"
```
