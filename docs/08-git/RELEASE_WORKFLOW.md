# 릴리즈 워크플로우

## 버전 규칙

### Semantic Versioning (SemVer)

```
v{MAJOR}.{MINOR}.{PATCH}

예: v1.2.3
```

| 버전 | 변경 시점 | 예시 |
|------|----------|------|
| MAJOR | 호환성 깨지는 변경 | v1.0.0 → v2.0.0 |
| MINOR | 새 기능 추가 | v1.1.0 → v1.2.0 |
| PATCH | 버그 수정 | v1.1.3 → v1.1.4 |

### Android versionCode

- 매 릴리즈마다 +1 증가 (필수)
- Play Store는 이 숫자로 버전 구분

```gradle
// android/app/build.gradle
versionCode 14       // 정수, 항상 증가
versionName "1.1.4"  // 표시용 문자열
```

---

## 릴리즈 체크리스트

### 1. 코드 준비

- [ ] 모든 기능 develop에 머지 완료
- [ ] 테스트 통과
- [ ] 린트 에러 없음

### 2. 버전 업데이트

- [ ] `android/app/build.gradle` - versionCode, versionName
- [ ] `package.json` (root) - version
- [ ] `frontend/package.json` - version

### 3. 빌드 & 테스트

- [ ] `npm run build` 성공
- [ ] `npx cap sync android` 성공
- [ ] Android 에뮬레이터/실기기 테스트
- [ ] AAB 빌드 성공

### 4. Git 작업

- [ ] main에 머지
- [ ] 태그 생성 & 푸시
- [ ] develop 동기화

### 5. 배포

- [ ] Play Console에 AAB 업로드
- [ ] 웹 배포 (`./scripts/deploy-frontend.sh`)
- [ ] Lambda 배포 (필요시)

---

## 릴리즈 절차

### Step 1: 릴리즈 브랜치 생성

```bash
git checkout develop
git pull origin develop
git checkout -b release/v1.2.0
```

### Step 2: 버전 업데이트

```bash
# android/app/build.gradle
versionCode 15
versionName "1.2.0"

# package.json
"version": "1.2.0"

# frontend/package.json
"version": "1.2.0"
```

### Step 3: 빌드

```bash
# 프론트엔드 빌드
cd frontend && npm run build && cd ..

# Capacitor 동기화
npx cap sync android

# Android Studio에서 AAB 빌드
npx cap open android
# Build → Generate Signed Bundle/APK → Android App Bundle
```

### Step 4: 테스트

```bash
# 에뮬레이터에서 테스트
# 실기기에서 테스트
# 주요 기능 동작 확인
```

### Step 5: main에 머지

```bash
git checkout main
git pull origin main
git merge release/v1.2.0
```

### Step 6: 태그 생성

```bash
git tag -a v1.2.0 -m "Release v1.2.0 - 기능 요약"
git push origin main --tags
```

### Step 7: develop 동기화

```bash
git checkout develop
git merge main
git push origin develop
```

### Step 8: 브랜치 정리

```bash
git branch -d release/v1.2.0
```

### Step 9: 배포

```bash
# 웹 배포
./scripts/deploy-frontend.sh

# Play Console에 AAB 업로드
# android/app/release/app-release.aab
```

---

## Hotfix 릴리즈

프로덕션 긴급 수정 시:

```bash
# 1. main에서 hotfix 브랜치
git checkout main
git checkout -b hotfix/v1.2.1

# 2. 수정 & 버전 업데이트
# versionCode +1, versionName 패치 버전 +1

# 3. 커밋
git commit -m "fix: 긴급 버그 수정"

# 4. main에 머지 & 태그
git checkout main
git merge hotfix/v1.2.1
git tag -a v1.2.1 -m "Hotfix v1.2.1"
git push origin main --tags

# 5. develop에도 머지
git checkout develop
git merge main
git push origin develop

# 6. 브랜치 삭제
git branch -d hotfix/v1.2.1
```

---

## 릴리즈 노트 템플릿

```markdown
# v1.2.0 Release Notes

**릴리즈 날짜**: 2026-02-20

## 새로운 기능
- 퀴즈 저장 시스템 추가
- AI 튜터 성격 태그 기능

## 개선사항
- 음성 인식 정확도 향상
- UI 애니메이션 개선

## 버그 수정
- OAuth 로그인 오류 수정
- 대화 기록 로딩 문제 해결

## 기술적 변경
- frontend/backend 폴더 분리
- 문서 구조 재정리

---
Build: versionCode 15
```

---

## GitHub Release

### 생성 방법

1. GitHub → Releases → "Draft a new release"
2. **Tag**: `v1.2.0` 선택 (또는 새로 생성)
3. **Title**: `v1.2.0 - 기능 요약`
4. **Description**: 릴리즈 노트 붙여넣기
5. **Assets**: AAB 파일 첨부 (선택)
6. **Publish release**

### 자동화 (선택)

GitHub Actions로 태그 푸시 시 자동 릴리즈 생성 가능

---

## 버전 히스토리

| 버전 | versionCode | 날짜 | 주요 변경 |
|------|-------------|------|----------|
| v1.1.4 | 14 | 2026-02-13 | OAuth 딥링크, 구조 개선 |
| v1.1.3 | 13 | 2026-02-12 | 재업로드 |
| v1.1.2 | 12 | 2026-02-12 | 최초 업로드 (거부) |
