# 08-git: Git/GitHub 워크플로우 가이드

이 폴더는 프로젝트의 Git 버전 관리 및 GitHub 협업 규칙을 정의합니다.

---

## 문서 목록

| 파일 | 설명 |
|------|------|
| [BRANCH_STRATEGY.md](./BRANCH_STRATEGY.md) | 브랜치 전략 |
| [COMMIT_CONVENTION.md](./COMMIT_CONVENTION.md) | 커밋 메시지 규칙 |
| [RELEASE_WORKFLOW.md](./RELEASE_WORKFLOW.md) | 릴리즈 절차 |

---

## 브랜치 전략 (Git Flow 간소화)

```
main              ← 프로덕션 (스토어 출시 버전)
  │
  └── develop     ← 개발 통합 브랜치 (앞으로 여기서 개발)
        │
        ├── feature/기능명    ← 새 기능 개발
        ├── fix/버그명        ← 버그 수정
        └── hotfix/긴급수정   ← 프로덕션 긴급 패치 (main에서 분기)
```

### 브랜치 역할

| 브랜치 | 용도 | 머지 대상 |
|--------|------|----------|
| `main` | 프로덕션 (Play Store 출시 버전) | - |
| `develop` | 개발 통합 | → main (릴리즈 시) |
| `feature/*` | 새 기능 개발 | → develop |
| `fix/*` | 버그 수정 | → develop |
| `hotfix/*` | 긴급 수정 | → main, develop |
| `release/*` | 릴리즈 준비 | → main, develop |

---

## 브랜치 네이밍 규칙

```bash
# 새 기능
feature/google-login
feature/voice-cloning
feature/quiz-system

# 버그 수정
fix/oauth-redirect-error
fix/crash-on-launch
fix/audio-playback

# 긴급 수정 (프로덕션)
hotfix/critical-crash
hotfix/security-patch

# 릴리즈 준비
release/v1.2.0
release/v2.0.0
```

---

## 커밋 메시지 규칙 (Conventional Commits)

### 형식

```
<type>: <description>

[optional body]

[optional footer]
```

### 타입

| 타입 | 설명 | 예시 |
|------|------|------|
| `feat` | 새 기능 추가 | feat: Google OAuth 로그인 추가 |
| `fix` | 버그 수정 | fix: Android 딥링크 리다이렉트 오류 수정 |
| `docs` | 문서 수정 | docs: README 업데이트 |
| `style` | 코드 포맷팅 (기능 변경 없음) | style: ESLint 규칙 적용 |
| `refactor` | 리팩토링 | refactor: API 호출 로직 분리 |
| `test` | 테스트 추가 | test: 로그인 테스트 케이스 추가 |
| `chore` | 빌드, 설정 변경 | chore: versionCode 14로 업데이트 |
| `perf` | 성능 개선 | perf: 이미지 로딩 최적화 |

### 예시

```bash
# 좋은 예
feat: AI 튜터 성격 태그 기능 추가
fix: OAuth 콜백 딥링크 처리 오류 수정
docs: Play Store 출시 가이드 추가
chore: frontend/backend 폴더 분리

# 나쁜 예
update code
fixed bug
WIP
```

---

## 버전 태그

### 태그 생성

```bash
# 태그 생성 (annotated)
git tag -a v1.1.4 -m "Release v1.1.4 - OAuth 딥링크 수정"

# 태그 푸시
git push origin v1.1.4

# 모든 태그 푸시
git push origin --tags
```

### 태그 확인

```bash
# 태그 목록
git tag -l

# 특정 태그 정보
git show v1.1.4
```

### 버전 규칙 (Semantic Versioning)

```
v{MAJOR}.{MINOR}.{PATCH}

- MAJOR: 호환성 깨지는 변경 (예: v2.0.0)
- MINOR: 새 기능 추가 (예: v1.2.0)
- PATCH: 버그 수정 (예: v1.1.4)
```

---

## 릴리즈 워크플로우

### 새 버전 출시 절차

1. **develop에서 작업 완료 확인**
   ```bash
   git checkout develop
   git pull origin develop
   ```

2. **릴리즈 브랜치 생성**
   ```bash
   git checkout -b release/v1.2.0
   ```

3. **버전 번호 업데이트**
   ```bash
   # android/app/build.gradle
   versionCode 15
   versionName "1.2.0"

   # package.json (root & frontend)
   "version": "1.2.0"
   ```

4. **빌드 & 테스트**
   ```bash
   cd frontend && npm run build && cd ..
   npx cap sync android
   # Android Studio에서 테스트
   ```

5. **main에 머지**
   ```bash
   git checkout main
   git merge release/v1.2.0
   ```

6. **태그 생성 & 푸시**
   ```bash
   git tag -a v1.2.0 -m "Release v1.2.0"
   git push origin main --tags
   ```

7. **develop에 동기화**
   ```bash
   git checkout develop
   git merge main
   git push origin develop
   ```

8. **릴리즈 브랜치 삭제**
   ```bash
   git branch -d release/v1.2.0
   ```

---

## 현재 프로젝트 상태

### 태그 현황

```bash
# 확인 명령어
git tag -l
git log --oneline -10
```

### 최근 커밋

| 커밋 | 메시지 |
|------|--------|
| `5c3bd99` | docs: Add app release documentation |
| `d0370a0` | docs: Update README and add PHASE-20 |
| `38fae63` | refactor: Separate frontend and backend folder structure |
| `a20f27b` | chore: Reorganize project structure |
| `f4960a2` | fix: Android Google OAuth 로그인 딥링크 설정 |

---

## 즉시 해야 할 것

### 1. 현재 main에 v1.1.4 태그 생성

```bash
git tag -a v1.1.4 -m "Release v1.1.4 - OAuth 딥링크, 프로젝트 구조 개선"
git push origin v1.1.4
```

### 2. develop 브랜치 생성

```bash
git checkout -b develop
git push -u origin develop
```

### 3. 앞으로 개발 시

```bash
# develop에서 feature 브랜치 생성
git checkout develop
git checkout -b feature/new-feature

# 작업 완료 후
git checkout develop
git merge feature/new-feature
git push origin develop

# 릴리즈 시 main에 머지
```

---

## GitHub Release 생성 (선택)

1. GitHub → Releases → "Draft a new release"
2. 태그 선택: `v1.2.0`
3. 제목: `v1.2.0 - 기능 요약`
4. 릴리즈 노트 작성
5. AAB 파일 첨부 (선택)
6. "Publish release"

---

## 참고 링크

- [Conventional Commits](https://www.conventionalcommits.org/)
- [Semantic Versioning](https://semver.org/)
- [Git Flow](https://nvie.com/posts/a-successful-git-branching-model/)
