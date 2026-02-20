# Phase 26: 온보딩 및 안정화

## 작업 일자
2026-02-14

## 개요
앱 첫 실행 시 온보딩 화면 추가 및 로그아웃/푸시알림 관련 버그 수정

---

## 주요 변경사항

### 1. 온보딩 화면 추가

**파일:**
- `frontend/src/pages/Onboarding.jsx`
- `frontend/src/pages/Onboarding.css`
- `frontend/src/auth/ProtectedRoute.jsx` (수정)
- `frontend/src/App.jsx` (수정)

**구현 내용:**
- 3장 슬라이드 온보딩 (토스/텔레그램 스타일)
  1. "AI 튜터가 직접 전화해요" - 전화 아이콘
  2. "실시간 피드백" - 체크마크 아이콘
  3. "지금 바로 시작하세요" - 플레이 아이콘
- 점(dot) 인디케이터로 현재 위치 표시
- "건너뛰기" 버튼 제공
- 다크모드 지원
- 아이콘 플로팅 애니메이션

**동작 방식:**
```
첫 실행 → hasSeenOnboarding 체크 → 없으면 /onboarding으로 리다이렉트
온보딩 완료 → localStorage에 hasSeenOnboarding=true 저장 → 홈으로 이동
```

---

### 2. 로그아웃 버그 수정

**문제:**
- 로그아웃 버튼 클릭 시 반응 없음
- `GlobalSignOutCommand`가 네트워크 오류 시 무한 대기

**해결:**
- `cognitoService.js`: 토큰을 먼저 삭제 후 서버 로그아웃 시도
- 3초 타임아웃 추가로 무한 대기 방지
- `Settings.jsx`: finally 블록에서 항상 로그인 페이지로 이동

**수정 전:**
```javascript
async signOut() {
  try {
    await client.send(command)  // 여기서 멈춤 가능
  } finally {
    this.clearTokens()
  }
}
```

**수정 후:**
```javascript
async signOut() {
  const accessToken = localStorage.getItem(...)
  this.clearTokens()  // 먼저 삭제

  if (accessToken) {
    try {
      await Promise.race([
        client.send(command),
        timeout(3000)  // 3초 타임아웃
      ])
    } catch { /* 무시 */ }
  }
}
```

---

### 3. 푸시 알림 개선

**Android 알림 아이콘 추가:**
- `android/app/src/main/res/drawable/ic_stat_notification.xml`
- `android/app/src/main/res/drawable/ic_notification_small.xml`
- 벡터 드로어블 (자동 스케일링)
- 흰색 전화 아이콘 디자인

**이모지 제거:**
- `notificationService.js`: 알림 타이틀에서 이모지 제거
- `webPushService.js`: 웹 푸시 메시지에서 이모지 제거
- `firebase-messaging-sw.js`: 백그라운드 알림에서 이모지 제거
- `googleCalendar.js`: 캘린더 이벤트 타이틀에서 이모지 제거

**변경 예시:**
```
Before: "📞 AI 영어 전화"
After:  "AI English Call"
```

---

## 파일 변경 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| Onboarding.jsx | 신규 | 온보딩 페이지 |
| Onboarding.css | 신규 | 온보딩 스타일 |
| ProtectedRoute.jsx | 수정 | 온보딩 체크 로직 추가 |
| App.jsx | 수정 | 온보딩 라우트 추가 |
| cognitoService.js | 수정 | 로그아웃 안정화 |
| Settings.jsx | 수정 | 로그아웃 핸들러 수정 |
| ic_stat_notification.xml | 신규 | 상태바 알림 아이콘 |
| ic_notification_small.xml | 신규 | 소형 알림 아이콘 |
| notificationService.js | 수정 | 이모지 제거 |
| webPushService.js | 수정 | 이모지 제거 |
| firebase-messaging-sw.js | 수정 | 이모지 제거 |
| googleCalendar.js | 수정 | 이모지 제거 |

---

## 테스트 방법

### 온보딩 테스트
```javascript
// 브라우저 콘솔에서 실행
localStorage.removeItem('hasSeenOnboarding')
location.reload()
```

### 로그아웃 테스트
1. 설정 → 로그아웃 클릭
2. 즉시 로그인 페이지로 이동 확인

---

## 배포 정보
- **CloudFront**: https://d3pw62uy753kuv.cloudfront.net
- **S3 Bucket**: eng-call
- **Git Branch**: develop
- **Commit**: 559957f
