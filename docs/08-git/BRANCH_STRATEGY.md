# 브랜치 전략

## Git Flow (간소화)

```
main ─────●─────────●─────────●───────── 프로덕션
          │         │         │
          │    ┌────┴────┐    │
          │    │ release │    │
          │    └────┬────┘    │
          │         │         │
develop ──●─────────●─────────●───────── 개발 통합
          │         │         │
     ┌────┴────┐   ┌┴┐       ┌┴┐
     │ feature │   │f│       │f│
     └─────────┘   └─┘       └─┘
```

---

## 브랜치 설명

### main (프로덕션)
- Play Store/App Store에 배포되는 버전
- 직접 커밋 금지
- release 또는 hotfix에서만 머지

### develop (개발)
- 개발 통합 브랜치
- 모든 feature/fix가 여기로 머지
- 릴리즈 시 release 브랜치 생성

### feature/* (기능)
- 새 기능 개발
- develop에서 분기
- 완료 후 develop으로 머지

### fix/* (수정)
- 버그 수정
- develop에서 분기
- 완료 후 develop으로 머지

### hotfix/* (긴급)
- 프로덕션 긴급 수정
- main에서 분기
- 완료 후 main, develop 둘 다 머지

### release/* (릴리즈)
- 릴리즈 준비
- develop에서 분기
- 테스트 완료 후 main, develop 둘 다 머지

---

## 브랜치 명령어

### Feature 브랜치

```bash
# 생성
git checkout develop
git checkout -b feature/new-feature

# 작업 & 커밋
git add .
git commit -m "feat: 새 기능 추가"

# develop에 머지
git checkout develop
git merge feature/new-feature
git push origin develop

# 삭제
git branch -d feature/new-feature
```

### Hotfix 브랜치

```bash
# 생성 (main에서)
git checkout main
git checkout -b hotfix/critical-bug

# 수정 & 커밋
git commit -m "fix: 긴급 버그 수정"

# main에 머지
git checkout main
git merge hotfix/critical-bug
git tag -a v1.1.5 -m "Hotfix v1.1.5"
git push origin main --tags

# develop에도 머지
git checkout develop
git merge hotfix/critical-bug
git push origin develop

# 삭제
git branch -d hotfix/critical-bug
```

---

## 보호 규칙 (권장)

### main 브랜치
- Direct push 금지
- Pull Request 필수
- 최소 1명 리뷰 (팀 작업 시)
- CI 통과 필수

### develop 브랜치
- Direct push 가능 (간소화)
- 또는 PR 사용
