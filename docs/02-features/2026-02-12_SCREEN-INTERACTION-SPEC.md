# Ringgle MVP 화면별 인터랙션 명세서

> 각 화면의 UI 요소, 클릭 시 동작, 모달/팝업, 상태 변화를 상세히 정리

---

## 문서 구조

각 화면은 다음 형식으로 정리됩니다:

```
## 화면명 (`경로`)

### 기본 정보
- 파일 위치
- 주요 상태값

### UI 요소
| 요소 | 타입 | 클릭 시 동작 |

### 모달/팝업
(해당 화면에서 열리는 모달 상세)

### 상태 흐름
(사용자 액션에 따른 상태 변화)
```

---

# 1. 인증 화면 (5개)

## 1-1. 로그인 (`/auth/login`)

### 기본 정보
- **파일**: `src/pages/auth/Login.jsx`
- **상태**: `email`, `password`, `loading`, `error`

### UI 요소

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 이메일 입력 | `<input type="email">` | `email` 상태 업데이트 |
| 비밀번호 입력 | `<input type="password">` | `password` 상태 업데이트 |
| 로그인 버튼 | `<button type="submit">` | `signIn()` API 호출 |
| Google로 계속하기 | `<button>` | `signInWithGoogle()` → OAuth 팝업 |
| 비밀번호 찾기 링크 | `<Link>` | `/auth/forgot-password` 이동 |
| 회원가입 링크 | `<Link>` | `/auth/signup` 이동 |

### 에러 메시지

| 에러 타입 | 메시지 |
|----------|--------|
| `NotAuthorizedException` | "이메일 또는 비밀번호가 올바르지 않습니다." |
| `UserNotFoundException` | "등록되지 않은 이메일입니다." |
| `UserNotConfirmedException` | → `/auth/verify-email`로 자동 이동 |

### 모달/팝업
- 없음

### 상태 흐름
```
[초기] email='', password='', loading=false
  ↓
[폼 입력] email/password 업데이트
  ↓
[로그인 클릭] loading=true
  ↓
[성공] → from 페이지 또는 홈(/)으로 리다이렉트
[NEW_PASSWORD_REQUIRED] → /auth/new-password 이동
[UserNotConfirmedException] → /auth/verify-email 이동
[실패] → error 메시지 표시, loading=false
```

---

## 1-2. 회원가입 (`/auth/signup`)

### 기본 정보
- **파일**: `src/pages/auth/Signup.jsx`
- **상태**: `email`, `password`, `confirmPassword`, `loading`, `error`

### UI 요소

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 이메일 입력 | `<input type="email">` | `email` 상태 업데이트 |
| 비밀번호 입력 | `<input type="password">` | `password` 상태 업데이트 |
| 비밀번호 확인 | `<input type="password">` | `confirmPassword` 상태 업데이트 |
| 회원가입 버튼 | `<button type="submit">` | `signUp()` API 호출 |
| Google로 계속하기 | `<button>` | `signInWithGoogle()` → OAuth 팝업 |
| 로그인 링크 | `<Link>` | `/auth/login` 이동 |

### 클라이언트 검증

| 검증 항목 | 조건 | 에러 메시지 |
|----------|------|------------|
| 비밀번호 일치 | `password !== confirmPassword` | "비밀번호가 일치하지 않습니다." |
| 비밀번호 길이 | `password.length < 8` | "비밀번호는 8자 이상이어야 합니다." |

### 에러 메시지 (서버)

| 에러 타입 | 메시지 |
|----------|--------|
| `UsernameExistsException` | "이미 등록된 이메일입니다." |
| `InvalidPasswordException` | "비밀번호는 대문자, 소문자, 숫자, 특수문자를 포함해야 합니다." |
| `InvalidParameterException` | "올바른 이메일 형식을 입력해주세요." |

### 모달/팝업
- 없음

### 상태 흐름
```
[초기] → 폼 입력
  ↓
[회원가입 클릭] → 클라이언트 검증
  ↓
[검증 실패] → error 표시
[검증 성공] → loading=true → signUp() 호출
  ↓
[성공] → /auth/verify-email 이동 (email 전달)
[실패] → error 메시지 표시
```

---

## 1-3. 이메일 인증 (`/auth/verify-email`)

### 기본 정보
- **파일**: `src/pages/auth/VerifyEmail.jsx`
- **상태**: `code`, `loading`, `resending`, `error`, `message`
- **전달받는 데이터**: `location.state.email`

### UI 요소

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 인증 코드 입력 | `<input maxLength={6}>` | `code` 상태 업데이트 |
| 인증하기 버튼 | `<button type="submit">` | `confirmSignUp()` API 호출 |
| 인증 코드 재전송 | `<button class="btn-link">` | `resendCode()` API 호출 |
| 로그인으로 돌아가기 | `<Link>` | `/auth/login` 이동 |

### 조건부 UI

| 조건 | 표시 내용 |
|------|----------|
| `!email` (이메일 없음) | "이메일 정보가 없습니다." + 회원가입 링크 |
| `error` | 빨간색 에러 박스 |
| `message` | 초록색 성공 박스 ("인증 코드가 재전송되었습니다.") |

### 에러 메시지

| 에러 타입 | 메시지 |
|----------|--------|
| `CodeMismatchException` | "인증 코드가 일치하지 않습니다." |
| `ExpiredCodeException` | "인증 코드가 만료되었습니다. 새 코드를 요청해주세요." |

### 모달/팝업
- 없음

### 상태 흐름
```
[초기] code='', loading=false, resending=false
  ↓
[코드 입력] code 업데이트
  ↓
[인증하기 클릭] loading=true → confirmSignUp()
  ↓
[성공] → /auth/login 이동 (성공 메시지 전달)
[실패] → error 표시
  ↓
[재전송 클릭] resending=true → resendCode()
  ↓
[성공] → message="인증 코드가 재전송되었습니다."
```

---

## 1-4. 비밀번호 찾기 (`/auth/forgot-password`)

### 기본 정보
- **파일**: `src/pages/auth/ForgotPassword.jsx`
- **상태**: `step` ('request' | 'reset'), `email`, `code`, `newPassword`, `confirmPassword`, `loading`, `error`

### UI 요소 - Step 1 (request)

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 이메일 입력 | `<input type="email">` | `email` 상태 업데이트 |
| 인증 코드 전송 버튼 | `<button type="submit">` | `forgotPassword()` → step='reset' |
| 로그인으로 돌아가기 | `<Link>` | `/auth/login` 이동 |

### UI 요소 - Step 2 (reset)

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 인증 코드 입력 | `<input maxLength={6}>` | `code` 상태 업데이트 |
| 새 비밀번호 입력 | `<input type="password">` | `newPassword` 상태 업데이트 |
| 비밀번호 확인 입력 | `<input type="password">` | `confirmPassword` 상태 업데이트 |
| 비밀번호 변경 버튼 | `<button type="submit">` | `resetPassword()` → 로그인 이동 |
| 로그인으로 돌아가기 | `<Link>` | `/auth/login` 이동 |

### 에러 메시지

| 에러 타입 | 메시지 |
|----------|--------|
| `UserNotFoundException` | "등록되지 않은 이메일입니다." |
| `CodeMismatchException` | "인증 코드가 일치하지 않습니다." |
| `ExpiredCodeException` | "인증 코드가 만료되었습니다." |
| `InvalidPasswordException` | "비밀번호는 대문자, 소문자, 숫자, 특수문자를 포함해야 합니다." |

### 모달/팝업
- 없음

### 상태 흐름
```
[Step 1: request]
  이메일 입력 → 인증 코드 전송 클릭
    ↓
  forgotPassword() 호출 → step='reset'
    ↓
[Step 2: reset]
  코드 + 새 비밀번호 + 확인 입력
    ↓
  비밀번호 변경 클릭 → 클라이언트 검증
    ↓
  resetPassword() 호출
    ↓
  [성공] → /auth/login 이동 (성공 메시지)
```

---

## 1-5. OAuth 콜백 (`/auth/callback`)

### 기본 정보
- **파일**: `src/pages/auth/AuthCallback.jsx`
- **상태**: `error`
- **URL 파라미터**: `code`, `error`, `error_description`

### UI 요소

| 조건 | 표시 내용 |
|------|----------|
| 처리 중 | 로딩 스피너 + "로그인 처리 중..." |
| 에러 발생 | 에러 메시지 + "로그인 페이지로 돌아가기" 버튼 |

### 상태 흐름
```
[URL에서 code 추출]
  ↓
[code 있음] → handleOAuthCallback(code) → 홈(/) 이동
[error 있음] → error 표시
[code 없음] → "인증 코드가 없습니다." 표시
```

---

# 2. 메인 화면

## 2-1. 홈 (`/`)

### 기본 정보
- **파일**: `src/pages/Home.jsx`
- **주요 상태**:
  - `activeTab`: 'call' | 'settings' | 'schedule' | 'history'
  - `currentMonth`: Date (내역 탭 월 네비게이션)
  - `filterAnalysisOnly`: boolean (AI 분석 필터)
  - `showProfileMenu`: boolean
  - `streak`: number (연속 학습일)
  - `weeklyProgress`: { completed: number, goal: number }
  - `showAutoPopup`: boolean
  - `autoPopupType`: string ('morningQuiz' | 'reviewCall')
  - `showCustomTutorModal`: boolean
  - `customTutor`: object | null
  - `petData`: { image: string, name: string } | null
  - `usePetAsProfile`: boolean
  - `scheduleSettings`: { morningQuizEnabled, morningQuizTime, reviewCallEnabled, reviewCallTime }
  - `selectedCalendarDate`: Date | null
  - `selectedDateData`: { quiz: boolean, call: boolean, review: boolean } | null
  - `googleEvents`: GoogleEvent[]
  - `isGoogleConnected`: boolean
  - `isLoadingGoogle`: boolean

### UI 요소 - 헤더

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 타이틀 "AI 전화" | `<h1>` | (표시만) |
| 스트릭 배지 (불꽃 아이콘) | `<button>` | `/stats` 이동 |
| 프로필 버튼 | `<button>` | **프로필 드롭다운** 토글 |

### UI 요소 - 탭 네비게이션

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 전화 탭 | `<button>` | `activeTab='call'` |
| 맞춤설정 탭 | `<button>` | `/settings` 페이지로 이동 |
| 스케줄 탭 | `<button>` | `activeTab='schedule'` |
| 내역 탭 | `<button>` | `activeTab='history'` |

### UI 요소 - [전화] 탭

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| **TodayProgress** 컴포넌트 | `<div>` | 오늘의 학습 진행률 표시 |
| 튜터 카드 | `<div>` | `/settings/tutor` 이동 |
| ㄴ 튜터 아바타 | `<div>` | (튜터 이미지 또는 이니셜) |
| ㄴ 성격 태그들 | `<span>` | (표시만) |
| ㄴ 튜터 이름 | `<h2>` | (표시만) |
| ㄴ 악센트/성별 태그 | `<span>` | (표시만) |
| 바로 전화하기 | `<button class="call-btn">` | `/call` 또는 `/call-preview` 이동 (예습 설정에 따라) |
| 내 맞춤 대화 입력하기 | `<button>` | `/custom-scenario` 이동 |
| 나만의 튜터 만들기 | `<button>` | **CustomTutorModal** 열림 |

### UI 요소 - [스케줄] 탭

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| **구글 캘린더 오늘 일정** (연결 시) | `<div>` | 오늘 일정 목록 표시 |
| **GoogleCalendarSection** 컴포넌트 | `<div>` | 구글 캘린더 연동 UI |
| **LearningCalendar** 컴포넌트 | `<div>` | 월간 학습 캘린더 |
| ㄴ 날짜 클릭 | - | `selectedCalendarDate` 설정 |
| 선택된 날짜 카드 (날짜 선택 시) | `<div>` | 퀴즈/수업/복습 완료 상태 표시 |
| ㄴ 닫기 버튼 | `<button>` | `selectedCalendarDate=null` |
| **DailyScheduleInput** 컴포넌트 | `<div>` | 오늘의 일정 입력 |
| **알림 설정 섹션** | `<div>` | - |
| ㄴ 모닝 퀴즈 토글 | `<input type="checkbox">` | `scheduleSettings.morningQuizEnabled` 토글 |
| ㄴ 모닝 퀴즈 시간 (활성화 시) | `<input type="time">` | `scheduleSettings.morningQuizTime` 업데이트 |
| ㄴ 복습 전화 토글 | `<input type="checkbox">` | `scheduleSettings.reviewCallEnabled` 토글 |
| ㄴ 복습 전화 시간 (활성화 시) | `<input type="time">` | `scheduleSettings.reviewCallTime` 업데이트 |
| 모닝 퀴즈 시작 버튼 | `<button>` | `/morning-quiz` 이동 |
| 복습 전화 시작 버튼 | `<button>` | `/review-call` 이동 |

### UI 요소 - [내역] 탭

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| **주간 목표 카드** | `<div>` | - |
| ㄴ 진행률 바 | `<div>` | (completed/goal 비율) |
| ㄴ 달성 메시지 | `<span>` | "N회 더 하면 목표 달성" |
| **통계 요약 카드** | `<div>` | - |
| ㄴ 연속 학습 | `<div>` | (streak)일 |
| ㄴ 총 전화 | `<div>` | (sessions.length)회 |
| ㄴ 말한 단어 | `<div>` | (총 wordCount) |
| **월 네비게이터** | `<div>` | - |
| ㄴ 이전 월 버튼 | `<button>` | `currentMonth` -1 |
| ㄴ 다음 월 버튼 | `<button>` | `currentMonth` +1 |
| AI 분석 있는 대화만 보기 | `<label class="filter-checkbox">` | `filterAnalysisOnly` 토글 |
| **세션 카드 (각 세션)** | `<div class="call-card-v2">` | - |
| ㄴ 날짜/시간 | `<p>` | (표시만) |
| ㄴ 단어수/시간 | `<span>` | (표시만) |
| ㄴ 바로 복습 버튼 | `<button>` | `/practice` 이동 (sessionData 전달) |
| ㄴ 스크립트 버튼 | `<button>` | `/script` 이동 (sessionData 전달) |
| ㄴ AI 분석 버튼 (150단어 이상) | `<button>` | `/analysis` 이동 (sessionData 전달) |
| **빈 상태** (세션 없을 때) | `<div>` | "이 달에는 전화 내역이 없어요" |

---

### 모달: 프로필 드롭다운

**트리거**: 프로필 버튼 클릭
**상태**: `showProfileMenu`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 배경 오버레이 | `<div class="profile-backdrop">` | 드롭다운 닫힘 |
| 사용자 이메일 | `<span class="profile-email">` | (표시만) |
| 로그아웃 버튼 | `<button class="logout-menu-btn">` | `signOut()` → `/auth/login` 이동 |

### 프로필 이미지 우선순위

| 순서 | 조건 | 표시 |
|------|------|------|
| 1 | `usePetAsProfile && petData?.image` | 반려동물 이미지 |
| 2 | `user?.attributes?.picture` | 사용자 프로필 사진 |
| 3 | 기본 | User 아이콘 |

---

### 모달: CustomTutorModal

**트리거**: "나만의 튜터 만들기" 버튼 클릭
**상태**: `showCustomTutorModal`
**파일**: `src/components/CustomTutorModal.jsx`

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 닫기 (X) | `<button>` | 모달 닫힘 |
| 이미지 업로드 영역 | `<div>` | 파일 선택 다이얼로그 |
| 이미지 삭제 | `<button>` | 이미지 초기화 |
| 튜터 이름 입력 | `<input>` | `tutorName` 업데이트 |
| 대화 스타일 선택 | `<button>` x 3 | teacher / friend / mentor |
| 악센트 선택 | `<button>` x 4 | us / uk / au / in |
| 성별 선택 | `<button>` x 2 | female / male |
| 성격 태그 | `<button>` x N | 최대 2개 선택 |
| 저장 버튼 | `<button>` | API 저장 → 모달 닫힘 |
| 삭제 버튼 | `<button>` | 튜터 삭제 → 모달 닫힘 |

**내부 상태**:
- `tutorName`: string
- `tutorImage`: File | null
- `style`: 'teacher' | 'friend' | 'mentor'
- `accent`: 'us' | 'uk' | 'au' | 'in'
- `gender`: 'female' | 'male'
- `personalities`: string[] (max 2)

**저장 시 Context 업데이트**:
- `tutor`, `tutorId`, `tutorName`, `tutorImage`
- `accent`, `gender`, `conversationStyle`
- `isCustomTutor: true`

---

### 모달: 자동 팝업 (IncomingCallOverlay)

**트리거**: 예약된 시간 도달 (1분 간격 체크)
**상태**: `showAutoPopup`, `autoPopupType`
**파일**: `src/components/IncomingCallOverlay.jsx`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 수락 버튼 | `<button>` | `navigateToFeature()` → 해당 기능으로 이동 |
| 거절/닫기 버튼 | `<button>` | `saveLastExecutionTime()` → 팝업 닫힘 |

---

### 사용하는 외부 컴포넌트

| 컴포넌트 | 파일 | 설명 |
|----------|------|------|
| `TodayProgress` | `src/components/TodayProgress.jsx` | 오늘의 학습 진행률 |
| `LearningCalendar` | `src/components/LearningCalendar.jsx` | 월간 학습 캘린더 |
| `DailyScheduleInput` | `src/components/DailyScheduleInput.jsx` | 일정 입력 |
| `GoogleCalendarSection` | `src/components/GoogleCalendarSection.jsx` | 구글 캘린더 연동 |
| `CustomTutorModal` | `src/components/CustomTutorModal.jsx` | 나만의 튜터 모달 |
| `IncomingCallOverlay` | `src/components/IncomingCallOverlay.jsx` | 자동 알림 오버레이 |

---

# 3. 설정 화면

## 3-1. 설정 메인 (`/settings`)

### 기본 정보
- **파일**: `src/pages/Settings.jsx`
- **주요 상태**:
  - `showNameModal`: boolean
  - `showStyleModal`: boolean
  - `showPetModal`: boolean
  - `tempName`: string
  - `selectedStyle`: string
  - `usePetAsProfile`: boolean

### UI 요소 - 설정 항목들

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 일정 | `<div>` | `/settings/schedule` 이동 |
| 튜터 | `<div>` | `/settings/tutor` 이동 |
| 내 이름 | `<div>` | **이름 수정 모달** 열림 |
| 대화 스타일 | `<div>` | **스타일 선택 모달** 열림 |
| 맞춤형 대화 설정 | `<div>` | `/settings/conversation-profile` 이동 |
| 커리큘럼 | `<div>` | `/settings/curriculum` 이동 |
| 롤플레잉/디스커션 | `<div>` | `/settings/roleplay` 이동 |
| 알림 설정 | `<div>` | `/settings/notifications` 이동 |
| 반려동물 카드 | `<div>` | **PetUploadModal** 열림 |
| 프로필 사진 토글 | `<input type="checkbox">` | `usePetAsProfile` 토글 |
| 화상 수업 리뷰 토글 | `<input type="checkbox">` | 설정 저장 |
| 로그아웃 | `<button>` | 로그아웃 → `/auth/login` |

### UI 요소 - 나만의 음성 섹션

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 샘플 문장 선택 | `<select>` | 샘플 변경 |
| 녹음 시작 | `<button>` | 녹음 시작, 버튼 색상 변경 |
| 녹음 중지 | `<button>` | 녹음 중지, 재생 버튼 활성화 |
| 재생 | `<button>` | 녹음된 음성 재생 |
| 음성 생성 | `<button>` | AI 음성 클론 API 호출 |

---

### 모달: 이름 수정 모달

**트리거**: "내 이름" 항목 클릭
**상태**: `showNameModal`, `tempName`

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 닫기 (X) | `<button>` | 모달 닫힘 |
| 이름 입력 | `<input>` | `tempName` 업데이트 |
| 저장 버튼 | `<button>` | 이름 저장 → 모달 닫힘 |

---

### 모달: 스타일 선택 모달

**트리거**: "대화 스타일" 항목 클릭
**상태**: `showStyleModal`, `selectedStyle`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| Teacher 옵션 | `<div>` | `selectedStyle='teacher'` |
| Friend 옵션 | `<div>` | `selectedStyle='friend'` |
| Mentor 옵션 | `<div>` | `selectedStyle='mentor'` |
| 확인/닫기 | `<button>` | 스타일 저장 → 모달 닫힘 |

**선택 시**: 체크 아이콘 표시, 배경색 변경

---

### 모달: PetUploadModal

**트리거**: "반려동물 카드" 클릭
**상태**: `showPetModal`
**파일**: `src/components/PetUploadModal.jsx`

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 닫기 (X) | `<button>` | 모달 닫힘 |
| 이미지 업로드 영역 | `<div>` | 카메라/파일 선택 |
| 이미지 삭제 | `<button>` | 이미지 초기화 |
| 반려동물 이름 입력 | `<input>` | `petName` 업데이트 |
| 저장 버튼 | `<button>` | S3 업로드 → 저장 → 모달 닫힘 |
| 삭제 버튼 | `<button>` | 반려동물 삭제 → 모달 닫힘 |

**내부 상태**:
- `petImage`: File | null
- `petName`: string
- `isUploading`: boolean

---

## 3-2. 튜터 설정 (`/settings/tutor`)

### 기본 정보
- **파일**: `src/pages/TutorSettings.jsx`
- **주요 상태**:
  - `selectedTutor`: string (tutor id)
  - `difficulty`: 'easy' | 'medium' | 'hard'
  - `speed`: 'slow' | 'normal' | 'fast'
  - `duration`: '3' | '5' | '10' | '15' (분)
  - `currentPage`: number (캐러셀 페이지)
  - `selectedPreset`: string | null
  - `accentFilter`: 'all' | 'us' | 'uk' | 'au'
  - `showCustomTutorModal`: boolean
  - `customTutor`: object | null
  - `speechStructureGuide`: boolean (발화 구조 가이드)
  - `speechStructureType`: 'bpr' | 'star'
  - `correctionFocus`: string | null (교정 포인트)
  - `precallPreviewEnabled`: boolean (통화 전 예습)
  - `answerHintsEnabled`: boolean (다음 대답 힌트)

### UI 요소 - 튜터 캐러셀

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 튜터 카드 (캐러셀) | `<div>` | `selectedTutor` 변경 |
| 커스텀 튜터 삭제 | `<button>` | 튜터 삭제 확인 |
| 커스텀 튜터 수정 | `<button>` | CustomTutorModal 열림 |
| 좌우 스크롤 | 스와이프 | 캐러셀 이동 |

### UI 요소 - 프리셋

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| Beginner | `<button>` | 초급 설정 일괄 적용 |
| Intermediate | `<button>` | 중급 설정 일괄 적용 |
| Advanced | `<button>` | 고급 설정 일괄 적용 |
| Business | `<button>` | 비즈니스 설정 일괄 적용 |

### UI 요소 - 필터 & 설정

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 악센트 필터 (US) | `<button>` | 필터 토글 |
| 악센트 필터 (UK) | `<button>` | 필터 토글 |
| 악센트 필터 (AU) | `<button>` | 필터 토글 |
| 난이도 Easy | `<button>` | `difficulty='easy'` |
| 난이도 Medium | `<button>` | `difficulty='medium'` |
| 난이도 Hard | `<button>` | `difficulty='hard'` |
| 속도 Slow | `<button>` | `speed='slow'` |
| 속도 Normal | `<button>` | `speed='normal'` |
| 속도 Fast | `<button>` | `speed='fast'` |
| 통화 시간 3분 | `<button>` | `callDuration=3` |
| 통화 시간 5분 | `<button>` | `callDuration=5` |
| 통화 시간 10분 | `<button>` | `callDuration=10` |
| 통화 시간 15분 | `<button>` | `callDuration=15` |

### UI 요소 - 발화 구조 가이드

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 구조 가이드 사용 토글 | `<button class="toggle-btn">` | `speechStructureGuide` 토글 |
| BPR 카드 (토글 ON 시) | `<button class="structure-card">` | `speechStructureType='bpr'` |
| STAR 카드 (토글 ON 시) | `<button class="structure-card">` | `speechStructureType='star'` |

**BPR 구조**:
1. Background (배경 설명)
2. Point (핵심 포인트)
3. Reason (이유/근거)

**STAR 구조**:
1. Situation (상황)
2. Task (과제)
3. Action (행동)
4. Result (결과)

### UI 요소 - 오늘의 학습 목표 (맞춤 교정 포인트)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 문법 카드 | `<button class="focus-card">` | `correctionFocus='grammar'` (단일 선택, 재클릭 시 해제) |
| 어휘 카드 | `<button class="focus-card">` | `correctionFocus='vocabulary'` |
| 발음 카드 | `<button class="focus-card">` | `correctionFocus='pronunciation'` |
| 유창성 카드 | `<button class="focus-card">` | `correctionFocus='fluency'` |

**각 카드 표시 내용**: 아이콘, 한글 레이블, 영문 레이블, 설명, 예시 태그들

### UI 요소 - 학습 지원

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 통화 전 예습 토글 | `<button class="toggle-btn">` | `precallPreviewEnabled` 토글 |
| 대화 중 힌트 토글 | `<button class="toggle-btn">` | `answerHintsEnabled` 토글 |

### UI 요소 - 저장

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 저장 버튼 | `<button>` | 모든 설정 저장 → 이전 페이지 |

---

## 3-3. 커리큘럼 설정 (`/settings/curriculum`)

### 기본 정보
- **파일**: `src/pages/CurriculumSettings.jsx`
- **주요 상태**:
  - `selectedTopics`: string[]
  - `expandedTopics`: string[]

### UI 요소 - 토픽 리스트

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 토픽 카드 전체 | `<div>` | 토픽 선택/해제 |
| 토픽 확장 아이콘 (▼) | `<button>` | 세부 항목 표시/숨김 |
| 세부 항목 체크박스 | `<input type="checkbox">` | 세부 항목 선택/해제 |
| 저장 버튼 | `<button>` | 선택 저장 → 이전 페이지 |

### 토픽 목록 (10개)

| 토픽 | 아이콘 | 세부 항목 예시 |
|------|--------|---------------|
| YouTube | Play | 영상 리뷰, 크리에이터, 트렌드 |
| 여행 | Plane | 계획, 경험담, 추천 장소 |
| 일상/취미 | Heart | 주말 활동, 취미 소개 |
| 음식/요리 | Utensils | 레시피, 맛집, 식문화 |
| 직장/커리어 | Briefcase | 업무, 면접, 커리어 조언 |
| 기술/트렌드 | Cpu | AI, 스타트업, 신기술 |
| 교육/자기계발 | GraduationCap | 학습법, 자격증, 스킬 |
| 건강/운동 | Dumbbell | 운동루틴, 다이어트, 웰빙 |
| 문화/예술 | Palette | 영화, 음악, 전시 |
| 뉴스/시사 | Newspaper | 경제, 정치, 사회 이슈 |

### 상태 흐름
```
[초기] 저장된 토픽 로드
  ↓
[토픽 클릭] selectedTopics 배열 업데이트 (체크 토글)
  ↓
[확장 클릭] expandedTopics 배열 업데이트 (아코디언)
  ↓
[저장 클릭] API 저장 → 완료 토스트 → 이전 페이지
```

---

## 3-4. 일정 설정 (`/settings/schedule`)

### 기본 정보
- **파일**: `src/pages/ScheduleSettings.jsx`
- **주요 상태**:
  - `schedules`: { [dayId: string]: Schedule[] } (요일별 일정 객체)
  - `showModal`: boolean
  - `editingDay`: string | null (sunday, monday, ... saturday)
  - `editingIndex`: number | null
  - `selectedType`: 'normal' | 'roleplay'
  - `selectedTime`: string (기본값: '19:00')

### 상수

```javascript
const DAYS = [
  { id: 'sunday', label: '일요일', short: '일' },
  { id: 'monday', label: '월요일', short: '월' },
  // ...
]

const CALL_TYPES = [
  { id: 'normal', label: '일반 AI 전화', color: '#22c55e' },
  { id: 'roleplay', label: '롤플레잉', color: '#3b82f6' },
]
```

### UI 요소 - 메인 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 닫기 (X) | `<button>` | `navigate(-1)` |
| 요일 행 (일~토) | `<div>` | (표시만) |
| 일정 추가 (+) | `<button>` | `openAddModal(dayId)` → 모달 열림 |
| 일정 카드 | `<div>` | `openEditModal(dayId, index)` → 수정 모달 |
| ㄴ 유형 배지 | `<span>` | (표시만, 컬러로 구분) |
| ㄴ 시간 | `<span>` | (표시만) |

### 모달: 일정 추가/수정

**트리거**: + 버튼 또는 일정 카드 클릭
**상태**: `showModal`, `editingDay`, `editingIndex`

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 요일 헤더 (영문) | `<h3>` | (표시만, Monday 등) |
| 닫기 (X) | `<button>` | `showModal=false` |
| 일반 AI 전화 | `<button>` | `selectedType='normal'` |
| 롤플레잉 | `<button>` | `selectedType='roleplay'` |
| 시간 선택 | `<input type="time">` | `selectedTime` 업데이트 |
| 저장 버튼 | `<button>` | `handleSave()` → 네이티브 예약 동기화 |
| 일정 삭제하기 | `<button>` | `handleDelete()` (편집 모드에서만 표시) |

### 저장 시 동작

```
[저장 클릭]
  ↓
[Android 권한 확인] isAndroid() → ensurePermissions()
  ↓
[일정 저장] schedules 업데이트 → localStorage
  ↓
[네이티브 예약 동기화] syncNativeCallSchedules()
  ↓
[알림 리마인더 동기화] notificationService.syncReminders()
```

---

## 3-5. 롤플레이/디스커션 설정 (`/settings/roleplay`)

### 기본 정보
- **파일**: `src/pages/RoleplaySettings.jsx`
- **주요 상태**:
  - `scheduleCount`: number (롤플레잉 타입 일정 개수)
  - `selectedRoleplay`: { title, description, category } | null

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| **다음 주제 카드** | `<div>` | (표시만, 선택된 롤플레잉 주제) |
| ㄴ 보라색 좌측 바 | `<div>` | (시각적 강조) |
| ㄴ 주제 제목 | `<h3>` | (selectedRoleplay?.title) |
| ㄴ 주제 설명 | `<p>` | (selectedRoleplay?.description) |
| 일정 메뉴 | `<div>` | `/settings/schedule` 이동 |
| ㄴ 값 표시 | `<span>` | "주 N회" |
| 롤플레잉 메뉴 | `<div>` | `/settings/roleplay/category` 이동 |
| ㄴ 값 표시 | `<span class="purple">` | 선택된 카테고리명 |
| 디스커션 메뉴 | `<div class="disabled">` | (비활성화, "오픈 준비중") |

### 하단 설명 섹션

| 내용 |
|------|
| "롤플레잉/디스커션 알림이란?" |
| - AI 올인원 멤버십 사용 고객 한정 서비스 |
| - 설정 시간에 롤플레잉/디스커션 전화 |
| - 링글 앱이 열리며 대화 진행 |

---

## 3-6. 롤플레이 카테고리 (`/settings/roleplay/category`)

### 기본 정보
- **파일**: `src/pages/RoleplayCategory.jsx`
- **주요 상태**:
  - `activeCategory`: 'travel' | 'work'
  - `selectedScenario`: Scenario | null

### 상수

```javascript
const CATEGORIES = [
  { id: 'travel', label: '해외여행 필수영어' },
  { id: 'work', label: '직장에서의 일상대화' },
]

const SCENARIOS = {
  travel: [
    { id: 'immigration', title: '출입국 관리소에서', level: 'Basic' },
    { id: 'rental', title: '렌터카', level: 'Basic' },
    { id: 'local', title: '로컬처럼 여행하기!', level: 'Basic' },
    { id: 'hotel', title: '호텔에서', level: 'Basic' },
    { id: 'restaurant', title: '레스토랑에서', level: 'Basic' },
    { id: 'shopping', title: '쇼핑하기', level: 'Basic' },
  ],
  work: [
    { id: 'meeting', title: '미팅 참석하기', level: 'Basic' },
    { id: 'email', title: '이메일 작성하기', level: 'Basic' },
    { id: 'presentation', title: '프레젠테이션', level: 'Intermediate' },
    { id: 'negotiation', title: '협상하기', level: 'Advanced' },
  ],
}
```

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| 카테고리 탭 | `<button>` | `activeCategory` 변경 |
| 시나리오 카드 (2열 그리드) | `<div>` | `selectedScenario` 설정 |
| ㄴ 일러스트 이미지 | `<svg>` | (카테고리별 SVG) |
| ㄴ 레벨 배지 | `<span>` | Basic(초록) / Intermediate(주황) / Advanced(빨강) |
| ㄴ 제목 | `<h3>` | (표시만) |
| ㄴ 설명 | `<p>` | (2줄 말줄임) |
| 선택 완료 버튼 | `<button>` | `handleSelect()` → localStorage 저장 → 이전 페이지 |

### 선택 완료 버튼 상태

| 조건 | 버튼 상태 |
|------|----------|
| `!selectedScenario` | 비활성화 (회색) |
| `selectedScenario` 존재 | 활성화 (보라색) |

---

## 3-7. 알림 설정 (`/settings/notifications`)

### 기본 정보
- **파일**: `src/pages/NotificationSettings.jsx`
- **주요 상태**:
  - `speakingNotification`: boolean (기본값: true)
  - `reminderNotification`: boolean (기본값: true)
  - `analysisNotification`: boolean (기본값: true)
  - `showToast`: boolean
  - `toastMessage`: string

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| **AI 스피킹 파트너** | `<div>` | - |
| ㄴ 토글 스위치 | `<div>` | `handleSpeakingToggle()` |
| **리마인더** | `<div>` | - |
| ㄴ 설명 | `<span>` | "예약한 AI 스피킹 파트너 리마인더" |
| ㄴ 토글 스위치 | `<div>` | `handleReminderToggle()` → 리마인더 동기화 |
| **AI 분석 리포트** | `<div>` | - |
| ㄴ 토글 스위치 | `<div>` | `handleAnalysisToggle()` |
| 테스트 알림 보내기 | `<button>` | `sendTestNotification()` |

### 토글 핸들러 동작

```javascript
handleReminderToggle = async () => {
  // 값 토글 → localStorage 저장
  // notificationService.syncReminders() 호출
  // 토스트 표시
}
```

### 하단 안내 박스

| 내용 |
|------|
| "알림이 오지 않나요?" |
| 기기 설정 > 앱 > AI English Call > 알림에서 확인 |

### 토스트 메시지 예시

| 상황 | 메시지 |
|------|--------|
| 스피킹 알림 ON | "AI 스피킹 파트너 알림이 켜졌습니다" |
| 스피킹 알림 OFF | "AI 스피킹 파트너 알림이 꺼졌습니다" |
| 테스트 알림 | "테스트 알림을 전송했습니다" |

---

# 4. 통화 플로우

## 4-1. 커스텀 시나리오 (`/custom-scenario`)

### 기본 정보
- **파일**: `src/pages/CustomScenario.jsx`
- **CSS**: `src/pages/CustomScenario.css`
- **주요 상태**:
  - `title`: string (대화 제목)
  - `content`: string (대화 내용)
  - `savedScenarios`: Scenario[] (DynamoDB에서 로드)
  - `isLoadingScenarios`: boolean
  - `isSaving`: boolean
  - `showSavedList`: boolean (저장된 목록 접기/펼치기)

### 상수 - 추천 시나리오 템플릿

```javascript
const SCENARIO_TEMPLATES = [
  { id: 'business', label: '비즈니스 미팅', icon: Briefcase },
  { id: 'restaurant', label: '레스토랑 주문', icon: UtensilsCrossed },
  { id: 'interview', label: '영어 면접', icon: GraduationCap },
  { id: 'hotel', label: '호텔 체크인', icon: Building2 },
  { id: 'airport', label: '공항 상황', icon: Plane },
  { id: 'shopping', label: '쇼핑', icon: ShoppingBag },
]
```

### UI 요소

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| **저장된 시나리오 섹션** | `<div>` | - |
| ㄴ 헤더 (접기/펼치기) | `<button>` | `showSavedList` 토글 |
| ㄴ 시나리오 카드 | `<div>` | `handleSelectSaved()` → 폼에 채우기 |
| ㄴ 삭제 버튼 | `<button>` | `handleDeleteScenario()` → API 삭제 |
| 대화 제목 입력 | `<input>` | `title` 업데이트 (최대 50자) |
| 대화 내용 입력 | `<textarea>` | `content` 업데이트 (최대 1000자) |
| 추천 상황 칩 | `<button>` | `handleSelectTemplate()` → 폼에 채우기 |
| 저장하기 버튼 | `<button>` | `handleSaveOnly()` → API 저장 |
| 바로 대화 시작 버튼 | `<button>` | `handleStartConversation()` → `/call` 이동 |

### 저장 흐름

```
[저장하기 클릭]
  ↓
[isSaving=true]
  ↓
[saveCustomScenario() API 호출]
  ↓
[성공] → 목록 새로고침 + 폼 초기화 + 햅틱
[실패] → alert 표시
```

### 바로 대화 시작 흐름

```
[바로 대화 시작 클릭]
  ↓
[localStorage에 시나리오 저장]
  ↓
[navigate('/call', { state: { customScenario } })]
```

---

## 4-2. 통화 미리보기 (`/call-preview`)

### 기본 정보
- **파일**: `src/pages/CallPreview.jsx`
- **CSS**: `src/pages/CallPreview.css`
- **주요 상태**:
  - `playingIndex`: number | null (재생 중인 항목)
  - `expandedSection`: 'expressions' | 'vocabulary' | 'dialogue' | null

### 콘텐츠 결정 로직

```javascript
// 프리셋 → topic 설정 → 기본값 'daily'
const topic = getTopicFromSettings() // 'business' | 'daily' | 'travel' | 'interview'
const content = PRECALL_PREVIEW_TOPICS[topic]
```

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| **핵심 표현 섹션 (아코디언)** | `<section>` | - |
| ㄴ 헤더 | `<div>` | `toggleSection('expressions')` |
| ㄴ 표현 카드 TTS | `<button>` | `handlePlayPhrase()` |
| **어휘 섹션 (아코디언)** | `<section>` | - |
| ㄴ 헤더 | `<div>` | `toggleSection('vocabulary')` |
| ㄴ 단어 TTS | `<button>` | `handlePlayPhrase()` |
| **예시 대화 섹션 (아코디언)** | `<section>` | - |
| ㄴ 헤더 | `<div>` | `toggleSection('dialogue')` |
| 팁 섹션 | `<section>` | (표시만) |
| 나중에 할게요 | `<button>` | `navigate('/')` |
| 통화 시작하기 | `<button>` | `navigate('/call')` |

### 콘텐츠 구조

```typescript
interface PreviewContent {
  label: string
  expressions: { phrase: string, translation: string }[]
  vocabulary: { word: string, meaning: string, example?: string }[]
  sampleDialogue: { role: 'tutor' | 'user', text: string }[]
  tips?: string[]
}
```

---

## 4-3. 통화 중 (`/call`)

### 기본 정보
- **파일**: `src/pages/Call.jsx`
- **주요 상태**:
  - `callTime`: number (통화 시간, 초)
  - `isListening`: boolean (마이크 활성화)
  - `isSpeaking`: boolean (AI TTS 재생 중)
  - `isLoading`: boolean (AI 응답 대기)
  - `isProcessingSTT`: boolean (STT 처리 중)
  - `isMuted`: boolean (마이크 음소거)
  - `isSpeakerOn`: boolean (스피커 켜짐)
  - `subtitleMode`: 'all' | 'english' | 'translation' | 'off'
  - `showSubtitleModal`: boolean
  - `messages`: Message[]
  - `currentSubtitle`: string (현재 AI 자막)
  - `currentTranslation`: string (현재 번역)
  - `turnCount`: number (대화 턴 수)
  - `wordCount`: number (사용자 단어 수)
  - `answerHints`: Hint[] (다음 대답 힌트)
  - `hintsLoading`: boolean
  - `showHintPanel`: boolean
  - `showLearningGoal`: boolean (오늘의 학습 목표 표시)
  - `sttMode`: 'streaming' | 'transcribe'
  - `streamingText`: string (실시간 음성 인식 텍스트)
  - `sessionId`: string (DynamoDB 세션 ID)

### UI 요소 - 헤더

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 자막 아이콘 | `<button>` | **자막 옵션 모달** 열림 |
| 통화 종료 (X) | `<button>` | 통화 종료 확인 → `/result` 이동 |

### UI 요소 - 메인 콘텐츠

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 튜터 아바타 | `<img>` | (표시만) |
| 통화 시간 | `<span>` | (표시만, 자동 증가) |
| 메시지 버블 | `<div>` | (표시만) |
| AI 메시지 TTS | `<button>` | 해당 메시지 재생 |

### UI 요소 - 힌트 패널

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 패널 헤더 | `<div>` | `hintsMinimized` 토글 (확장/축소) |
| 힌트 스피커 아이콘 | `<button>` | 해당 힌트 TTS 재생 |

### UI 요소 - 하단 컨트롤

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 마이크 버튼 (중앙) | `<button>` | `isRecording` 토글 (녹음 시작/중지) |
| 음소거 버튼 | `<button>` | `isMuted` 토글 |
| 스피커 버튼 | `<button>` | `isSpeakerMuted` 토글 |

---

### 모달: 자막 옵션 모달

**트리거**: 자막 아이콘 클릭
**상태**: `showSubtitleModal`, `subtitleMode`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 모두 보기 | `<div>` | `subtitleMode='all'` → 모달 닫힘 |
| 영어만 보기 | `<div>` | `subtitleMode='english'` → 모달 닫힘 |
| 번역만 보기 | `<div>` | `subtitleMode='translation'` → 모달 닫힘 |
| 자막 끄기 | `<div>` | `subtitleMode='off'` → 모달 닫힘 |

---

### 상세 통화 프로세스

#### Phase 1: 초기화 (마운트 시)

```
1. resetAudioAbort() - 오디오 중단 플래그 초기화
2. initializeAudio() - 마이크 스트림 + VAD 설정
   ├── navigator.mediaDevices.getUserMedia()
   ├── AudioContext 생성
   └── Analyser 설정 (음성 감지용)
3. startConversation() 호출
```

#### Phase 2: 대화 시작 (startConversation)

```
1. 구글 캘린더 일정 로드 (AI 컨텍스트용)
2. DynamoDB 세션 시작 (startSession)
3. AI 첫 인사 요청 (sendMessage)
   └── 커스텀 시나리오 + 캘린더 일정 포함
4. 메시지 저장 → 자막 표시
5. 번역 비동기 로드 (fetchTranslation)
6. AI 메시지 DynamoDB 저장
7. TTS 재생 (speakText)
8. 학습 목표 배너 3초 후 숨김
```

#### Phase 3: 대화 루프

```
┌─────────────────────────────────────────────────────────┐
│                    TTS 재생 완료                         │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  startListening()                                       │
│  ├── Streaming 모드: startStreamingSTT()               │
│  │   └── TranscribeStreamingClient 시작                │
│  └── Batch 모드: MediaRecorder 시작 + VAD 모니터링     │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  VAD (Voice Activity Detection) - 100ms 간격           │
│  ├── 음량 > VAD_THRESHOLD(15): 음성 감지됨             │
│  │   └── isSpeakingUser = true, lastSpeechTime 갱신    │
│  └── 침묵 3초 경과 + 최소 발화 500ms 이상:             │
│      └── stopRecordingAndProcess() 호출                │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  STT 처리                                               │
│  ├── Streaming 모드: 실시간 결과 → processStreamingResult│
│  └── Batch 모드: processWithTranscribe (AWS Transcribe)│
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  handleUserSpeech(text)                                 │
│  1. turnCount++, wordCount 누적                         │
│  2. 사용자 메시지 추가 (messages)                       │
│  3. DynamoDB 저장 (saveMessage)                         │
│  4. AI API 호출 (sendMessage)                           │
│  5. AI 응답 메시지 추가                                 │
│  6. DynamoDB 저장                                       │
│  7. speakText(AI 응답) → TTS 재생                       │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
                    (Phase 3 반복)
```

#### Phase 4: 통화 종료 (handleEndCall)

```
1. 중복 호출 방지 (isEndingCallRef)
2. 모든 상태 플래그 초기화
3. 오디오 중지
   ├── stopAllAudio() (전역)
   ├── audioRef 정지
   ├── speechSynthesis.cancel()
   └── 모든 <audio> 태그 정지
4. cleanupAudio() (STT, VAD 정리)
5. DynamoDB 세션 종료 (endSession)
   └── 세션 요약 생성
6. 사용자 정보 추출 (비동기)
7. 학습 상태 저장 (짧은 대화 → 중단된 대화로)
8. AI 분석 (비동기)
   └── 문법 교정, 표현 저장
9. localStorage 저장
10. navigate('/result')
```

---

### 음성 인식 모드

| 모드 | 설명 | 폴백 |
|------|------|------|
| `streaming` | AWS Transcribe Streaming (실시간) | transcribe로 폴백 |
| `transcribe` | AWS Transcribe Batch (녹음 후 처리) | streaming으로 재시도 |

### VAD 설정값

| 상수 | 값 | 설명 |
|------|-----|------|
| `VAD_THRESHOLD` | 15 | 음성 감지 임계값 (0-255) |
| `SILENCE_DURATION` | 3000ms | 침묵 판단 시간 |
| `MIN_SPEECH_DURATION` | 500ms | 최소 발화 시간 |
| `MAX_RECORDING_TIME` | 60000ms | 최대 녹음 시간 |

---

### 상태 다이어그램

```
                    ┌──────────┐
                    │  대기중   │
                    └────┬─────┘
                         │ 마운트
                         ▼
┌─────────┐        ┌──────────┐
│ 에러    │◄───────│ 초기화   │
└─────────┘  실패   └────┬─────┘
                         │ 성공
                         ▼
                    ┌──────────┐
                    │ AI 첫인사│ isSpeaking=true
                    └────┬─────┘
                         │ TTS 완료
                         ▼
              ┌─────►┌──────────┐
              │      │ 청취 중  │ isListening=true
              │      └────┬─────┘
              │           │ 침묵 3초
              │           ▼
              │      ┌──────────┐
              │      │ STT 처리 │ isProcessingSTT=true
              │      └────┬─────┘
              │           │ 텍스트 추출
              │           ▼
              │      ┌──────────┐
              │      │ AI 응답  │ isLoading=true
              │      │ 대기     │
              │      └────┬─────┘
              │           │ 응답 수신
              │           ▼
              │      ┌──────────┐
              └──────│ TTS 재생 │ isSpeaking=true
                     └────┬─────┘
                          │ 종료 버튼
                          ▼
                     ┌──────────┐
                     │ 결과화면 │
                     └──────────┘
```

---

## 4-4. 결과 (`/result`)

### 기본 정보
- **파일**: `src/pages/Result.jsx`
- **주요 상태**:
  - `result`: CallResult (useLocalStorage로 관리)
  - `isAnalyzing`: boolean
  - `toast`: string | null
  - `streak`: number (연속 학습일)
  - `previousWordCount`: number (이전 단어 수, 성장 비교용)

### UI 요소 - 성공 섹션

| 요소 | 타입 | 동작 |
|------|------|------|
| 닫기 (X) | `<button>` | `navigate('/')` |
| 성공 아이콘 | `<div>` | (체크 아이콘 표시) |
| "오늘도 해냈어요!" | `<h1>` | (표시만) |
| 스트릭 배지 | `<div>` | "N일 연속 학습" 표시 |

### UI 요소 - 통계 섹션

| 요소 | 타입 | 내용 |
|------|------|------|
| 말한 단어 카드 | `<div>` | wordCount + 성장 지표 |
| 대화 시간 카드 | `<div>` | duration 표시 |

### UI 요소 - 퀵 액션

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 대화 스크립트 | `<button class="action-card">` | `/script` 이동 |
| AI 분석 리포트 | `<button class="action-card">` | `requestAnalysis()` → `/analysis` 이동 |
| 틀린 표현 바로 연습 | `<button class="action-card">` | `/practice` 이동 |

### UI 요소 - 하단 버튼

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 다음 전화 예약 | `<button class="secondary-btn">` | `/settings/schedule` 이동 |
| 완료 | `<button class="primary-btn">` | `/` 이동 |

### 조건부 UI

| 조건 | 동작 |
|------|------|
| `wordCount < 30` | AI 분석 요청 시 토스트 표시 |
| `isAnalyzing` | 로딩 스피너 표시 |
| `wordGrowth > 0` | 성장 지표 (+N, +N%) 표시 |

### 부가 동작

- **스트릭 업데이트**: 오늘 첫 학습이면 스트릭 증가
- **구글 캘린더 연동**: 학습 완료 이벤트 자동 추가

---

## 4-5. 스크립트 (`/script`)

### 기본 정보
- **파일**: `src/pages/Script.jsx`
- **전달 데이터**: `location.state` = { callId, callData, sessionId, isDbSession, sessionData }
- **주요 상태**:
  - `messages`: Message[]
  - `showTranslation`: { [id]: boolean }
  - `translations`: { [id]: string } (번역 캐시)
  - `loadingTranslation`: { [id]: boolean }
  - `showCorrection`: { [id]: 'loading' | 'done' | 'hidden' }
  - `playingId`: string | null
  - `tutorInfo`: { name: string, accent: string }
  - `isLoading`: boolean
  - `sessionMeta`: SessionMeta | null
  - `topic`: string

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `navigate(-1)` |
| **사용자 메시지 버블 (보라)** | `<div>` | - |
| ㄴ 턴/단어 카운트 | `<span>` | (표시만) |
| ㄴ 교정 받기 버튼 | `<button>` | `requestCorrection()` |
| ㄴ 교정 표시 (done 시) | `<div>` | 원문 취소선 + 교정문 |
| **AI 메시지 버블 (흰색)** | `<div>` | - |
| ㄴ 번역 보기 버튼 | `<button>` | `toggleTranslation()` |
| ㄴ TTS 재생 버튼 | `<button>` | 음성 재생 |

### 교정 표시 흐름

```
[교정 받기 클릭]
  ↓
[showCorrection[id] = 'loading'] → 스피너 표시
  ↓
[AI 교정 완료] → 'done' → 교정문 + 설명 표시
  ↓
[다시 클릭] → 'hidden' (숨기기)
  ↓
[다시 클릭] → 'done' (다시 보이기)
```

### 번역 요청 흐름

```
[번역 보기 클릭]
  ↓
[translations 캐시 확인]
  ↓
[캐시 없음] → translateText() API 호출
  ↓
[캐시에 저장] → 번역 표시
```

---

## 4-6. 분석 (`/analysis`)

### 기본 정보
- **파일**: `src/pages/Analysis.jsx`
- **전달 데이터**: `location.state` = { callId, callData }
- **주요 상태**:
  - `analysis`: 변환된 분석 데이터 (cafpScores, summary, fillers, grammarMistakes, etc.)
  - `activeDetail`: 'filler' | 'grammar' | 'repetition' | null (상세 모달)
  - `expandedItems`: { [index]: boolean } (아코디언 상태)
  - `playingIndex`: number | null (현재 재생 중인 인덱스)
  - `audioProgress`: { [index]: number } (각 인덱스별 재생 진행률)

### UI 요소 - CAFP 점수

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| Complexity 카드 | `<div class="cafp-card">` | (표시만) |
| Accuracy 카드 | `<div class="cafp-card">` | (표시만) |
| Fluency 카드 | `<div class="cafp-card">` | (표시만) |
| Pronunciation 카드 | `<div class="cafp-card">` | (표시만, Beta 태그) |

**CAFP 카드 구성**:
- 아이콘 (Target/Activity/Zap/Mic)
- 영어/한글 라벨
- 레벨 표시 (Lv X/9)
- 점수 바

### UI 요소 - 추천 학습 영역 카드

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 필러워드 카드 | `<div class="recommend-card">` | `activeDetail='filler'` → 모달 열림 |
| 문법 실수 카드 | `<div class="recommend-card">` | `activeDetail='grammar'` → 모달 열림 |
| 단어 반복 카드 | `<div class="recommend-card">` | `activeDetail='repetition'` → 모달 열림 |
| 전체 학습 영역보기 | `<button>` | (미구현) |
| 학습 영역 둘러보기 | `<button>` | (미구현) |
| FAQ 링크 | `<div class="faq-link">` | (미구현) |

---

### 모달: 필러워드 상세

**트리거**: 필러워드 카드 클릭
**상태**: `activeDetail='filler'`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로 가기 | `<button>` | `activeDetail=null` |
| Ringle's Tip | `<div class="tip-card">` | (미구현) |
| 아이템 헤더 | `<button>` | `toggleItem(idx)` → 확장/축소 |
| 재생 버튼 | `<button class="play-btn">` | `handlePlayAudio(text, idx)` |
| 진행바 | `<div class="progress-bar">` | (표시만) |

---

### 모달: 문법 실수 상세

**트리거**: 문법 실수 카드 클릭
**상태**: `activeDetail='grammar'`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로 가기 | `<button>` | `activeDetail=null` |
| 원문 (빨간 배경) | `<div class="grammar-original">` | (표시만) |
| 교정 (초록 배경) | `<div class="grammar-corrected">` | (표시만) |
| 설명 | `<div class="grammar-explanation">` | (표시만) |
| 핵심 표현 연습하기 | `<button class="practice-btn">` | `/practice` 이동 (corrections 전달) |

---

### 모달: 단어 반복 상세

**트리거**: 단어 반복 카드 클릭
**상태**: `activeDetail='repetition'`

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로 가기 | `<button>` | `activeDetail=null` |
| 단어 태그들 | `<span class="word-tag">` | (표시만) |
| AI 추천 대체 표현 | `<div class="ai-suggestion">` | (표시만, 데이터 있을 때) |

---

### 에러 화면

| 조건 | 메시지 | 버튼 |
|------|--------|------|
| `!callData` | "분석 데이터를 찾을 수 없습니다." | 홈으로 돌아가기 |
| `!analysis` | "이 대화는 AI 분석이 불가능합니다." + "30단어 이상 발화해야 분석이 가능합니다." | 돌아가기 |

---

## 4-7. 연습 (`/practice`)

### 기본 정보
- **파일**: `src/pages/Practice.jsx`
- **전달 데이터**: `location.state` = { corrections, callData }
- **주요 상태**:
  - `step`: 1 | 2 | 3 | 4 | 5 | 6 (설명→따라말하기→완료→대화하기→완료→마무리)
  - `currentIndex`: number (현재 표현 인덱스)
  - `isPlaying`: boolean (TTS 재생 중)
  - `isRecording`: boolean (녹음 중)
  - `userRecording`: Blob | null (녹음된 오디오)
  - `userRecordingUrl`: string | null (S3 URL 또는 local blob URL)
  - `userTranscript`: string (인식된 텍스트)
  - `translations`: { [index]: string } (번역 캐시)
  - `isUploading`: boolean (S3 업로드 중)
  - `practiceResults`: Result[] (연습 결과 저장)
  - `corrections`: Correction[] (연습할 표현 목록)

### 진행률
- Step 2-3 (따라말하기): 50%
- Step 4-5 (대화하기): 100%

---

### UI 요소 - Step 1 (설명)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 닫기 (X) | `<button>` | `navigate(-1)` |
| 교정 문장 카드 | `<div style="sentenceCard">` | (표시만) |
| 번역 텍스트 | `<p>` | (표시만, 자동 로드) |
| 설명 박스 | `<div style="explanationBox">` | (표시만) |
| 다음 버튼 | `<button>` | `step=2` |

---

### UI 요소 - Step 2 (따라 말하기)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로 가기 | `<button>` | `step=1` |
| 진행바 | `<div style="progressBar">` | (표시만, 50%) |
| 문장 듣기 버튼 | `<button>` | `handleListenSentence()` → TTS 재생 |
| 내 발음 듣기 버튼 | `<button>` | `handleListenMyVoice()` → 녹음 재생 |
| 인식된 텍스트 | `<div style="transcriptBox">` | (녹음 완료 시 표시) |
| 마이크 버튼 | `<button style="micButton">` | `handleMicToggle()` → 녹음 시작/중지 |
| 다음 버튼 | `<button>` | `step=3` (userTranscript 있을 때만 표시) |

**녹음 시**:
- Speech Recognition 시작
- MediaRecorder로 오디오 녹음
- 완료 시 S3 업로드 (백그라운드)

---

### UI 요소 - Step 3 (따라말하기 완료 바텀시트)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 체크 아이콘 | `<div style="bottomSheetIcon">` | (표시만) |
| "잘했어요!" 제목 | `<h2>` | (표시만) |
| "다음 학습 활동을 진행해보세요." | `<p>` | (표시만) |
| 다음 버튼 | `<button>` | 상태 리셋 → `step=4` |

---

### UI 요소 - Step 4 (대화하기 - 빈칸 채우기)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로 가기 | `<button>` | `step=3` |
| 진행바 | `<div style="progressBar">` | (표시만, 100%) |
| 질문 카드 (회색) | `<div style="questionCard">` | (표시만, 전체 문장) |
| 재생 버튼 | `<button>` | TTS 재생 |
| 빈칸 카드 (흰색) | `<div style="blankCard">` | (표시만, 일부 ______ 처리) |
| 눈 버튼 | `<button>` | (미구현) |
| 인식된 텍스트 | `<div style="transcriptBox">` | (녹음 완료 시 표시) |
| 마이크 버튼 | `<button style="micButton">` | 녹음 시작/중지 |
| 다음 버튼 | `<button>` | 결과 저장 → `step=5` |

**빈칸 생성 로직**:
- 문장 길이의 1/3 지점부터 2-3개 단어를 `______`로 대체

---

### UI 요소 - Step 5 (대화하기 완료 바텀시트)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 체크 아이콘 | `<div style="bottomSheetIcon">` | (표시만) |
| "잘했어요!" 제목 | `<h2>` | (표시만) |
| "전화 후 표현학습을 완료했어요!" | `<p>` | (표시만) |
| 다음 버튼 | `<button>` | 다음 표현 or `step=6` |

---

### UI 요소 - Step 6 (마무리)

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 체크 서클 아이콘 | `<CheckCircle>` | (표시만) |
| "마무리까지 완벽해요!" | `<h1>` | (표시만) |
| "모든 핵심 표현 연습을 완료했습니다." | `<p>` | (표시만) |
| 확인 버튼 | `<button>` | `savePracticeToHistory()` → `/` 이동 |

---

### 상태 흐름

```
Step 1 (설명)
  ↓ 다음
Step 2 (따라말하기)
  ↓ 녹음 완료 + 다음
Step 3 (바텀시트)
  ↓ 다음
Step 4 (빈칸채우기)
  ↓ 녹음 완료 + 다음
Step 5 (바텀시트)
  ↓ 다음
[다음 표현 있으면] → Step 1 (currentIndex++)
[마지막이면] → Step 6 (마무리)
  ↓ 확인
홈으로 이동
```

---

## 4-8. 수신 전화 (`/incoming-call`)

### 기본 정보
- **파일**: `src/pages/IncomingCall.jsx`
- **CSS**: `src/pages/IncomingCall.css`
- **주요 상태**:
  - `isRinging`: boolean (전화벨 울림 중)
  - `callDuration`: number
  - `petData`: { image, name } | null (반려동물 정보)

### 기능
- Web Audio API로 전화벨 소리 생성 (440Hz 듀얼톤)
- 진동 효과 (1초 간격, haptic.heavy())
- 30초 후 자동 종료 (부재중)
- 네이티브 브릿지 지원 (AndroidBridge)

### UI 요소

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 배경 펄스 애니메이션 | `<div class="incoming-call__pulse">` | (자동 애니메이션) |
| 아바타 | `<div class="incoming-call__avatar">` | (표시만) |
| 발신자 이름 | `<h1>` | (petData.name 또는 tutorName) |
| 상태 텍스트 | `<p>` | "전화가 왔어요..." 또는 "연결 중..." |
| 거절 버튼 | `<button class="incoming-call__button--decline">` | `handleDecline()` → 홈 이동 |
| 받기 버튼 | `<button class="incoming-call__button--answer">` | `handleAnswer()` → `/call` 이동 |

### 네이티브 브릿지

| 조건 | 동작 |
|------|------|
| `window.AndroidBridge` 존재 | `AndroidBridge.answerCall()` 또는 `AndroidBridge.declineCall()` 호출 |
| 브릿지 없음 | `navigate('/call')` 또는 `navigate('/')` |

---

# 5. 부가 기능

## 5-1. 아침 퀴즈 (`/morning-quiz`)

### 기본 정보
- **파일**: `src/pages/MorningQuiz.jsx`
- **CSS**: `src/pages/MorningQuiz.css`
- **주요 상태**:
  - `quizData`: 개인화된 퀴즈 데이터 (buildPersonalizedQuiz)
  - `currentQuestion`: number (현재 문제 인덱스)
  - `selectedAnswer`: number | null
  - `isAnswerChecked`: boolean (정답 확인 완료)
  - `answers`: boolean[] (정답 기록)
  - `showResult`: boolean (결과 화면 표시)
  - `responseTimes`: number[] (문제별 응답 시간)
  - `questionStartTime`: number (문제 시작 타임스탬프)
  - `isPlaying`: boolean (TTS 재생 중)
  - `isLoading`: boolean (TTS 로딩 중)
  - `playCount`: number (재생 횟수)

### UI 요소 - 퀴즈 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button class="mq-back-btn">` | `navigate(-1)` |
| 진행률 텍스트 | `<span>` | (X/Y 표시) |
| 진행률 바 | `<div class="mq-progress-bar">` | (표시만) |
| 오디오 재생 버튼 | `<button class="mq-play-btn">` | `handlePlayAudio()` TTS 재생 |
| 다시 듣기 버튼 | `<button class="mq-replay-btn">` | `handlePlayAudio()` |
| 보기 버튼 (4개) | `<button class="mq-option-btn">` | `handleSelectAnswer(index)` |
| 정답 확인 | `<button class="mq-check-btn">` | `handleCheckAnswer()` → 정답 체크 |
| 다음 문제 | `<button class="mq-next-btn">` | `handleNextQuestion()` |

**보기 버튼 상태**:
- `selected`: 선택됨 (파란 테두리)
- `correct`: 정답 (초록 배경)
- `wrong`: 오답 (빨간 배경)

### UI 요소 - 결과 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 점수 이모지 | `<div class="mq-result-emoji">` | (80%↑🎉, 60%↑👍, 나머지💪) |
| 결과 바 | `<div class="mq-result-bar">` | (표시만, 퍼센트 표시) |
| 오답 복습 카드 | `<div class="mq-wrong-card">` | (표시만) |
| 본 수업 시작하기 | `<button class="mq-start-btn">` | `handleStartLesson()` → `/call` 이동 |
| 다시 풀기 | `<button class="mq-retry-btn">` | `handleRetry()` → 상태 리셋 |

### 학습 사이클 연동
- `buildPersonalizedQuiz()`: 이전 세션 기반 개인화 퀴즈 생성
- `saveQuizResult()`: 퀴즈 결과 저장
- `generateCallSettingsFromQuiz()`: 퀴즈 결과 기반 통화 설정 생성

---

## 5-2. 복습 통화 (`/review-call`)

### 기본 정보
- **파일**: `src/pages/ReviewCall.jsx`
- **CSS**: `src/pages/ReviewCall.css`
- **주요 상태**:
  - `selectedMode`: Mode | null (grammar/expression/free)
  - `isSessionActive`: boolean
  - `messages`: Message[]
  - `currentPrompt`: string
  - `isLoading`: boolean
  - `isPlaying`: boolean (TTS 재생 중)
  - `isRecording`: boolean (녹음 중)
  - `transcript`: string (음성 인식 결과)
  - `practiceCount`: number
  - `correctCount`: number

### 3가지 복습 모드

| 모드 | 아이콘 | 설명 |
|------|--------|------|
| `grammar` | 📝 | 문법 교정 연습 - 오류 찾아 교정 |
| `expression` | 🔄 | 표현 바꿔 말하기 - 같은 의미 다른 표현 |
| `free` | 💬 | 자유 대화 - AI와 자유롭게 대화 |

---

### UI 요소 - 모드 선택 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button class="rc-back-btn">` | `navigate(-1)` |
| 모드 카드 (3개) | `<button class="rc-mode-card">` | `handleSelectMode(mode)` |

---

### UI 요소 - 세션 시작 전 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `setSelectedMode(null)` → 모드 선택으로 |
| 모드 아이콘/설명 | `<div class="rc-ready">` | (표시만) |
| 복습 시작하기 | `<button class="rc-start-btn">` | `handleStartSession()` |

---

### UI 요소 - 세션 진행 중 화면

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button>` | `handleEndSession()` |
| 진행 배지 | `<div class="rc-progress-badge">` | (정답/전체 표시) |
| 대화 메시지들 | `<div class="rc-message">` | (표시만) |
| 로딩 인디케이터 | `<div class="rc-typing">` | (타이핑 애니메이션) |
| 인식된 텍스트 | `<div class="rc-transcript">` | (표시만) |
| 제출 버튼 | `<button class="rc-submit-btn">` | `handleSubmitAnswer()` |
| 마이크 버튼 | `<button class="rc-mic-btn">` | `toggleRecording()` |
| 복습 종료 | `<button class="rc-end-btn">` | `handleEndSession()` |

---

### 상태 흐름

```
모드 선택 → 시작 전 화면 → 세션 진행
     ↓
 grammar/expression: AI 문제 출제 → 사용자 답변 → AI 피드백 (반복)
 free: 자유 대화 (양방향)
     ↓
 세션 종료 → saveReviewResult() → 홈으로
```

### 학습 사이클 연동
- `generateReviewSettingsFromCall()`: 이전 통화 기반 복습 설정
- `saveReviewResult()`: 복습 결과 저장 (모드, 정답률)

---

## 5-3. 전화 예약 (`/schedule-call`)

### 기본 정보
- **파일**: `src/pages/ScheduleCall.jsx`
- **CSS**: `src/pages/ScheduleCall.css`
- **주요 상태**:
  - `selectedDate`: string (YYYY-MM-DD)
  - `selectedTime`: string (HH:mm)
  - `scheduledCalls`: Schedule[]
  - `isLoading`: boolean
  - `isSaving`: boolean
  - `pushPermission`: 'granted' | 'denied' | 'default'
  - `isRequestingPush`: boolean

### UI 요소 - 웹 푸시 알림 설정 (웹에서만)

| 조건 | 표시 내용 | 버튼 |
|------|----------|------|
| `pushPermission === 'granted'` | "푸시 알림 활성화됨" ✓ | 테스트 알림 |
| `pushPermission === 'denied'` | "알림이 차단됨" ⚠ | (없음, 브라우저 설정 안내) |
| `pushPermission === 'default'` | "예약 시간에 알림을 받으려면 활성화하세요" | 알림 활성화 |

### UI 요소 - 예약 설정

| 요소 | 타입 | 클릭/입력 시 동작 |
|------|------|------------------|
| 뒤로가기 | `<button class="back-btn">` | `navigate(-1)` |
| 안내 배너 | `<div class="info-banner">` | (표시만) |
| 날짜 입력 | `<input type="date">` | `selectedDate` 업데이트 |
| 시간 칩 (30분 단위) | `<button class="time-chip">` | `selectedTime` 업데이트 |
| 전화 예약하기 | `<button class="schedule-btn">` | `handleSchedule()` |

**시간 옵션**: 06:00 ~ 23:30 (30분 단위)

### UI 요소 - 예약된 전화 목록

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 예약 카드 | `<div class="scheduled-item">` | (표시만) |
| 취소 버튼 | `<button class="cancel-btn">` | `handleCancel(schedule)` → 확인 → 삭제 |

### API 연동
- `scheduleCall(scheduledAt)`: DB 저장
- `getScheduledCalls()`: 예약 목록 조회
- `cancelScheduledCall(scheduleId, scheduledAt)`: 예약 취소
- `saveLocalSchedule()`: 로컬 스토리지 저장 (탭 체크용)
- `webPushService.requestPermissionAndRegister()`: 웹 푸시 등록

---

## 5-4. 스트릭 통계 (`/stats`)

### 기본 정보
- **파일**: `src/pages/StreakStats.jsx`
- **CSS**: `src/pages/StreakStats.css`
- **주요 상태**:
  - `sessions`: Session[] (최근 100개 세션)
  - `currentDate`: Date (캘린더 현재 월)
  - `isLoading`: boolean

### 계산된 값 (useMemo)

| 값 | 설명 |
|----|------|
| `dailyWordCounts` | 날짜별 단어 수 { [YYYY-MM-DD]: number } |
| `streakWeeks` | 연속 학습 주 수 (최대 52주) |
| `totalWords` | 총 단어 수 |
| `weekComparison` | 지난 주 대비 단어 수 차이 (+/-) |
| `calendarData` | 캘린더 셀 데이터 배열 |

### UI 요소 - 통계 요약

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 뒤로가기 | `<button class="back-btn">` | `navigate(-1)` |
| 연속 학습 주 | `<p class="streak-label">` | (표시만, "연속 N주 동안") |
| 총 단어 수 | `<div class="total-words">` | (불꽃 아이콘 + 숫자) |
| 지난 주 대비 | `<div class="week-comparison">` | (+/- 색상 표시) |

### UI 요소 - 캘린더

| 요소 | 타입 | 클릭 시 동작 |
|------|------|-------------|
| 이전 월 버튼 | `<button class="nav-btn">` | `handlePrevMonth()` |
| 월/년 표시 | `<span class="month-year">` | (표시만, "YYYY년 M월") |
| 다음 월 버튼 | `<button class="nav-btn">` | `handleNextMonth()` |
| 요일 헤더 | `<span class="weekday">` | (월~일 표시) |
| 날짜 셀 | `<div class="calendar-day">` | (표시만) |

**날짜 셀 상태**:
- `empty`: 현재 월 아닌 날짜
- `today`: 오늘 날짜 (강조)
- `active`: 학습 기록 있음 (불꽃 아이콘 활성)
- `inactive`: 학습 기록 없음 (불꽃 회색)

---

# 부록

## A. 공용 컴포넌트

### Modal
- **파일**: `src/components/Modal.jsx`
- **Props**:
  - `isOpen`: boolean - 모달 표시 여부
  - `onClose`: Function - 닫기 콜백
  - `title`: string - 모달 제목
  - `children`: ReactNode - 모달 내용
  - `size`: 'sm' | 'md' | 'lg' | 'full' (기본값: 'md')
  - `showCloseButton`: boolean (기본값: true)
  - `className`: string - 추가 CSS 클래스
- **기능**: ESC 키 닫기, 바깥 클릭 닫기, 슬라이드업 애니메이션, body 스크롤 잠금
- **크기**: sm(320px), md(480px), lg(640px), full(100%)

### BottomNav
- **파일**: `src/components/BottomNav.jsx`
- **Props**:
  - `activeTab`: string (기본값: 'ai-call')
  - `onTabChange`: Function - 탭 변경 콜백
- **탭 목록**: 홈, 1:1 수업, AI 튜터, AI 전화, 성취, 마이링글
- **활성 탭**: AI 전화(/) → 홈, 마이링글(/settings)만 라우팅 연결

### AnswerHintPanel
- **파일**: `src/components/AnswerHintPanel.jsx`
- **CSS**: `src/components/AnswerHintPanel.css`
- **Props**:
  - `hints`: string[] - 힌트 목록
  - `loading`: boolean - 로딩 상태
  - `visible`: boolean - 표시 여부
  - `onToggle`: Function - 토글 콜백
- **상태**: `minimized`, `playingIndex`
- **기능**: 최소화/확장, TTS 재생 (각 힌트별)

### VoiceRecordingSection
- **파일**: `src/components/VoiceRecordingSection.jsx`
- **기능**: 음성 샘플 선택, 녹음, 재생, AI 음성 생성

### TutorAvatar
- **파일**: `src/components/TutorAvatar.jsx`
- **기능**: 튜터 아바타 이미지 표시

### LearningCalendar
- **파일**: `src/components/LearningCalendar.jsx`
- **기능**: 월간 학습 캘린더 표시

### TodayProgress
- **파일**: `src/components/TodayProgress.jsx`
- **기능**: 오늘의 학습 진행률 표시

### DailyScheduleInput
- **파일**: `src/components/DailyScheduleInput.jsx`
- **기능**: 일정 입력 UI

### GoogleCalendarSection
- **파일**: `src/components/GoogleCalendarSection.jsx`
- **기능**: 구글 캘린더 연동 섹션

### PetUploadModal
- **파일**: `src/components/PetUploadModal.jsx`
- **기능**: 반려동물 이미지 업로드 모달

### CustomTutorModal
- **파일**: `src/components/CustomTutorModal.jsx`
- **기능**: 커스텀 튜터 생성/편집 모달

### IncomingCallOverlay
- **파일**: `src/components/IncomingCallOverlay.jsx`
- **기능**: 예약된 통화 시간 자동 팝업

### LoadingSpinner
- **파일**: `src/components/LoadingSpinner.jsx`
- **기능**: 로딩 스피너 표시

### SettingComponents
- **파일**: `src/components/SettingComponents.jsx`
- **기능**: 설정 페이지용 공용 UI 컴포넌트

### Card
- **파일**: `src/components/Card.jsx`
- **기능**: 재사용 가능한 카드 컴포넌트

---

## B. 상태 관리 패턴

### 모달/팝업 상태
```javascript
const [showModal, setShowModal] = useState(false)

// 열기
<button onClick={() => setShowModal(true)}>열기</button>

// 모달
<Modal isOpen={showModal} onClose={() => setShowModal(false)}>
  ...
</Modal>
```

### 토글 상태
```javascript
const [isEnabled, setIsEnabled] = useState(false)

<input
  type="checkbox"
  checked={isEnabled}
  onChange={(e) => setIsEnabled(e.target.checked)}
/>
```

### 선택 상태
```javascript
const [selected, setSelected] = useState(null)

<div
  className={selected === item.id ? 'selected' : ''}
  onClick={() => setSelected(item.id)}
>
  {item.name}
</div>
```

### 아코디언 상태
```javascript
const [expanded, setExpanded] = useState([])

const toggleExpand = (id) => {
  setExpanded(prev =>
    prev.includes(id)
      ? prev.filter(x => x !== id)
      : [...prev, id]
  )
}
```

---

## C. 화면 수 통계

| 카테고리 | 화면 수 | 모달 수 |
|----------|---------|---------|
| 인증 | 5 | 0 |
| 메인 | 1 | 3 |
| 설정 | 8 | 3 |
| 통화 플로우 | 8 | 4 |
| 부가 기능 | 4 | 0 |
| **총합** | **26** | **10** |

### 상세 목록

**인증 (5)**: Login, Signup, VerifyEmail, ForgotPassword, NewPassword

**메인 (1)**: Home (3개 탭: 일일미션, 통화기록, 통계)

**설정 (8)**: Settings, TutorSettings, ScheduleSettings, CurriculumSettings, RoleplaySettings, RoleplayCategory, NotificationSettings, ConversationProfile

**통화 플로우 (8)**: CustomScenario, CallPreview, Call, IncomingCall, Result, Script, Analysis, Practice

**부가 기능 (4)**: MorningQuiz, ReviewCall, ScheduleCall, StreakStats

---

## D. 대화 데이터 흐름

AI 대화 시 사용되는 데이터는 **7가지 소스**에서 조합됩니다.

### 데이터 흐름 구조

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                          │
├─────────────────────────────────────────────────────────────────┤
│  localStorage                                                    │
│  ├── user_settings (악센트, 레벨, 주제, 톤앤매너, 속도 등)      │
│  ├── custom_tutor (나만의 튜터 음성ID, 설정)                    │
│  ├── conversation_profile (관심사, 메모)                        │
│  └── custom_scenario (커스텀 시나리오)                          │
└───────────────────────────┬─────────────────────────────────────┘
                            │ API 요청 (action: 'chat')
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Backend (Lambda)                             │
│                   handlers/chat.py                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              시스템 프롬프트 조립 (7개 소스)                │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  1. 기본 설정 (Frontend에서 전달)                               │
│     └── accent, level, topic, conversationStyle                 │
│                                                                  │
│  2. 사용자 메모리 (DynamoDB)                                    │
│     └── 이름, 직업, 취미, 거주지, 학습목표 등                   │
│                                                                  │
│  3. 세션 히스토리 (DynamoDB)                                    │
│     └── 최근 5개 대화 세션 요약                                 │
│                                                                  │
│  4. 대화 프로필 (Frontend에서 전달)                             │
│     └── 관심사 목록, 사용자 메모                                │
│                                                                  │
│  5. 커스텀 시나리오 (Frontend에서 전달)                         │
│     └── 롤플레이 시나리오 내용                                  │
│                                                                  │
│  6. 대화 구조 가이드 (Frontend에서 전달)                        │
│     └── BPR/STAR 등 구조화된 답변 가이드                        │
│                                                                  │
│  7. 구글 캘린더 (Frontend에서 전달)                             │
│     └── 오늘의 일정 목록                                        │
│                                                                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Claude AI API 호출                            │
│                                                                  │
│  system_prompt = BASE_PROMPT.format(accent, level, topic, style)│
│                + user_memory_prompt                              │
│                + session_history_prompt                          │
│                + conversation_profile_prompt                     │
│                + custom_scenario_prompt                          │
│                + speech_structure_prompt                         │
│                + correction_focus_prompt                         │
│                + calendar_prompt                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 데이터 소스 상세

#### 1. 기본 설정 (localStorage → API)
- **위치**: `src/constants/index.js` → `UserSettingsContext.jsx`

```javascript
// DEFAULT_SETTINGS
{
  accent: 'us',           // 악센트 (us, uk, au, in)
  level: 'intermediate',  // 난이도 (beginner, intermediate, advanced)
  topic: 'business',      // 주제 (10개 카테고리)
  conversationStyle: 'teacher', // 톤앤매너 (teacher, friend, lover)
  speed: 'normal',        // 말하기 속도
  correctionFocus: null,  // 교정 포커스
}
```

#### 2. 사용자 메모리 (DynamoDB)
- **위치**: `backend/handlers/chat.py` - `_get_user_memory_prompt()`

```python
# DynamoDB에서 가져오는 정보
{
  "name": "영광",
  "job": "개발자",
  "hobbies": ["코딩", "독서"],
  "location": "서울",
  "learning_goal": "비즈니스 영어 향상",
  "custom_info": {...}
}

# AI에게 전달되는 형태:
# [User Information]
# - Name: 영광
# - Job: 개발자
# - Hobbies: 코딩, 독서
```

#### 3. 세션 히스토리 (DynamoDB)
- **위치**: `backend/handlers/chat.py` - `_get_session_history_prompt()`

```python
# 최근 5개 세션 요약
# [Previous Conversation History]
# - 2026-02-10: Discussed travel plans to Japan
# - 2026-02-08: Practiced job interview scenarios
```

#### 4. 대화 프로필 (localStorage → API)
- **위치**: `src/pages/settings/ConversationProfile.jsx`

```javascript
// conversation_profile
{
  interests: ["기술", "여행", "음식"],
  customNote: "저는 IT 분야에서 일하고 있어요..."
}
```

#### 5. 커스텀 시나리오 (localStorage → API)
- **위치**: `src/pages/CustomScenario.jsx`

```javascript
// custom_scenario
{
  title: "카페 주문하기",
  content: "You are a barista at a coffee shop..."
}
```

#### 6. 대화 구조 가이드 (localStorage → API)
- **위치**: `backend/handlers/chat.py` - `_get_speech_structure_prompt()`

| 구조 | 설명 |
|------|------|
| **BPR** | Background → Point → Reason |
| **STAR** | Situation → Task → Action → Result |

#### 7. 구글 캘린더 (Google API → Frontend → API)
- **위치**: `backend/handlers/chat.py` - `_get_calendar_prompt()`

```python
# 오늘의 일정이 AI에게 전달됨
# [Today's Schedule]
# - 10:00 AM: Team meeting
# - 2:00 PM: Client call
```

### 데이터 저장 위치 요약

| 데이터 | 저장 위치 | 키/테이블 |
|--------|----------|-----------|
| 기본 설정 | localStorage | `user_settings` |
| 커스텀 튜터 | localStorage | `custom_tutor` |
| 대화 프로필 | localStorage | `conversation_profile` |
| 커스텀 시나리오 | localStorage | `custom_scenarios` |
| 사용자 메모리 | DynamoDB | `user_memory` 테이블 |
| 세션 기록 | DynamoDB | `eng-learning-conversations` 테이블 |
| 캘린더 일정 | Google API | 실시간 조회 |

### 프롬프트 조립 코드
- **파일**: `backend/handlers/chat.py:handle_chat()`

```python
def handle_chat(body):
    settings = body.get('settings', {})
    user_id = body.get('userId', 'anonymous')

    # 7개 소스에서 프롬프트 조립
    user_memory_prompt = _get_user_memory_prompt(user_id)
    session_history_prompt = _get_session_history_prompt(user_id)
    conversation_profile_prompt = _get_conversation_profile_prompt(settings)
    custom_scenario_prompt = _get_custom_scenario_prompt(settings)
    speech_structure_prompt = _get_speech_structure_prompt(settings)
    correction_focus_prompt = _get_correction_focus_prompt(settings)
    calendar_prompt = _get_calendar_prompt(settings)

    # 최종 시스템 프롬프트 조립
    system = SYSTEM_PROMPT.format(
        accent=..., level=..., topic=..., conversation_style=...
    ) + user_memory_prompt + session_history_prompt + ...
```

---

## E. 성우 및 음성 API 설정

### 사용 API 개요

| 기능 | Primary API | Fallback API |
|------|-------------|--------------|
| TTS (텍스트→음성) | ElevenLabs | AWS Polly |
| STT (음성→텍스트) | AWS Transcribe Streaming | AWS Transcribe Batch |
| 음성 클로닝 | ElevenLabs Voice Add | - |

### TTS: ElevenLabs (Primary)

- **위치**: `backend/handlers/tts_stt.py:handle_tts()`
- **API 엔드포인트**: `https://api.elevenlabs.io/v1/text-to-speech/{voice_id}`
- **모델**: `eleven_multilingual_v2`
- **출력 포맷**: `mp3_44100_128`

#### ElevenLabs 음성 ID 매핑

| 악센트 | 성별 | Voice ID | 음성 이름 |
|--------|------|----------|-----------|
| US (미국) | Female | `EXAVITQu4vr4xnSDxMaL` | Bella |
| US (미국) | Male | `pNInz6obpgDQGcFmaJgB` | Adam |
| UK (영국) | Female | `XB0fDUnXU5powFXDhCwa` | Charlotte |
| UK (영국) | Male | `TX3LPaxmHKxFdv7VOQHJ` | Liam |
| AU (호주) | Female | `EXAVITQu4vr4xnSDxMaL` | Bella (대체) |
| AU (호주) | Male | `pNInz6obpgDQGcFmaJgB` | Adam (대체) |
| IN (인도) | Female | `EXAVITQu4vr4xnSDxMaL` | Bella (대체) |
| IN (인도) | Male | `pNInz6obpgDQGcFmaJgB` | Adam (대체) |

#### 특수 음성 (애인 스타일)

| 성별 | Voice ID | 설명 |
|------|----------|------|
| Female | `21m00Tcm4TlvDq8ikWAM` | 감성적인 여성 음성 |
| Male | `ErXwobaYiN019PkySvjV` | 감성적인 남성 음성 |

```python
# conversationStyle이 'lover'인 경우 특수 음성 사용
if conversation_style == 'lover':
    voice_id = '21m00Tcm4TlvDq8ikWAM' if gender == 'female' else 'ErXwobaYiN019PkySvjV'
```

### TTS: AWS Polly (Fallback)

- **위치**: `backend/handlers/tts_stt.py:handle_tts()` (ElevenLabs 실패 시)
- **출력 포맷**: `mp3`

#### Polly 음성 ID 매핑

| 악센트 | 성별 | Voice ID | Engine |
|--------|------|----------|--------|
| US (미국) | Female | Joanna | neural |
| US (미국) | Male | Matthew | neural |
| UK (영국) | Female | Amy | neural |
| UK (영국) | Male | Brian | neural |
| AU (호주) | Female | Nicole | standard |
| AU (호주) | Male | Russell | standard |
| IN (인도) | Female | Aditi | standard |
| IN (인도) | Male | Aditi | standard |

### STT: AWS Transcribe

#### Streaming 모드 (실시간)
- **위치**: `backend/handlers/tts_stt.py:handle_get_transcribe_url()`
- **프로토콜**: WebSocket (`wss://`)
- **엔드포인트**: `transcribestreaming.us-east-1.amazonaws.com:8443`
- **포맷**: PCM
- **샘플레이트**: 16000Hz

#### Batch 모드 (일괄 처리)
- **위치**: `backend/handlers/tts_stt.py:handle_stt()`
- **포맷**: WebM
- **저장**: S3 임시 업로드 → 처리 완료 후 삭제

### 음성 클로닝 (커스텀 튜터)

- **위치**: `backend/handlers/tts_stt.py:handle_clone_voice()`
- **API**: `https://api.elevenlabs.io/v1/voices/add`
- **저장**: DynamoDB (`CUSTOM_VOICE` 타입)

```python
# 클로닝 결과 저장
{
    'PK': f'USER#{user_id}',
    'SK': 'CUSTOM_VOICE',
    'voiceId': voice_id,      # ElevenLabs에서 반환된 ID
    'voiceName': voice_name,
    's3Key': s3_key,          # 원본 음성 샘플 위치
}
```

### 프론트엔드 튜터 목록

- **위치**: `src/constants/index.js:TUTORS`

| ID | 이름 | 국가 | 악센트 | 성별 | 태그 |
|----|------|------|--------|------|------|
| gwen | Gwen | 미국 | us | female | 밝은, 활기찬 |
| chris | Chris | 미국 | us | male | 밝은, 활기찬 |
| emma | Emma | 영국 | uk | female | 차분한, 친절한 |
| james | James | 영국 | uk | male | 차분한, 전문적 |
| olivia | Olivia | 호주 | au | female | 활발한, 유쾌한 |
| noah | Noah | 호주 | au | male | 친근한, 편안한 |
| sophia | Sophia | 인도 | in | female | 따뜻한, 인내심 |
| liam | Liam | 인도 | in | male | 논리적, 체계적 |

### 음성 선택 흐름

```
[사용자 설정]
  │
  ├── 프리셋 튜터 선택 (Gwen, Chris 등)
  │     ↓
  │   accent + gender 조합으로 voice_id 결정
  │
  └── 커스텀 튜터 (나만의 튜터)
        ↓
      클로닝된 voiceId 직접 사용

[백엔드 TTS 요청]
  │
  ├── ElevenLabs API 호출
  │     ├── 성공 → 음성 반환
  │     └── 실패 ↓
  │
  └── AWS Polly 폴백
        └── 음성 반환
```

### 주의사항

1. **호주/인도 악센트**: ElevenLabs에서 전용 음성이 없어 미국 음성으로 대체
2. **Polly 엔진**: 미국/영국은 neural, 호주/인도는 standard 사용
3. **음성 클로닝**: ElevenLabs API 키 필요, S3에 원본 샘플 저장
4. **TTL**: 클로닝된 음성 정보는 90일 후 자동 삭제

---

## G. 온보딩/튜토리얼 (미구현 - 설계안)

### 현재 상태

**튜토리얼 없음** - 신규 사용자는 회원가입 후 바로 홈 화면으로 이동하며 기본 설정이 적용됨.

### 현재 신규 사용자 플로우

```
회원가입 (/auth/signup)
    ↓
이메일 인증 (/auth/verify-email)
    ↓
홈 화면 (/) ← 바로 진입, DEFAULT_SETTINGS 적용
```

### 적용되는 기본 설정

| 항목 | 기본값 | 위치 |
|------|--------|------|
| 악센트 | US (미국) | `src/constants/index.js` |
| 성별 | Female | |
| 속도 | Normal | |
| 난이도 | Intermediate | |
| 주제 | Business | |
| 대화 스타일 | Teacher | |
| 대화 구조 가이드 | OFF | |
| 통화 전 예습 | ON | |
| 답변 힌트 | OFF | |

---

### 제안: 온보딩 플로우

#### 플로우 다이어그램

```
회원가입 완료
    ↓
[Step 1] 튜터 선택
    - 캐러셀로 8명 튜터 표시
    - 악센트/성별 자동 설정
    ↓
[Step 2] 난이도 선택
    - 초급 / 중급 / 고급
    - 힌트 기능 자동 ON/OFF
    ↓
[Step 3] 관심 주제 선택 (다중)
    - 10개 카테고리 중 3개 이상 선택
    - YouTube, 여행, 직장/커리어 등
    ↓
[Step 4] 학습 목표 (선택)
    - 비즈니스 영어
    - 일상 회화
    - 시험 준비
    - 기타 직접 입력
    ↓
홈 화면 진입
```

#### 제안 화면: `/onboarding`

| Step | 화면 | UI 요소 |
|------|------|---------|
| 1 | 튜터 선택 | 튜터 캐러셀, 이름/태그 표시, 선택 버튼 |
| 2 | 난이도 | 3개 카드 (초급/중급/고급), 설명 텍스트 |
| 3 | 관심 주제 | 체크박스 그리드, 최소 3개 선택 안내 |
| 4 | 학습 목표 | 라디오 버튼 + 직접 입력 필드 |

#### 저장 위치

```javascript
// localStorage
{
  'onboarding_completed': true,
  'user_settings': {
    accent: 'uk',
    gender: 'male',
    level: 'beginner',
    topic: 'travel',
    // ...
  },
  'learning_goal': '비즈니스 영어 향상'
}
```

#### 구현 시 고려사항

1. **스킵 가능**: 각 단계에서 "나중에 설정" 옵션 제공
2. **진행 표시**: 상단 프로그레스 바 (1/4, 2/4...)
3. **되돌아가기**: 이전 단계로 돌아갈 수 있음
4. **첫 방문 감지**: `onboarding_completed` 플래그로 판단

#### 라우트 추가 (App.jsx)

```jsx
// 온보딩 라우트 추가
<Route path="/onboarding" element={
  <OnboardingRoute>
    <Onboarding />
  </OnboardingRoute>
} />

// OnboardingRoute: 온보딩 미완료 시에만 접근 가능
// ProtectedRoute 내부에서 온보딩 미완료 시 /onboarding으로 리다이렉트
```

---

## H. 버전 이력

| 날짜 | 버전 | 변경 내용 |
|------|------|----------|
| 2026-02-12 | 1.0 | 최초 작성 |
| 2026-02-12 | 1.1 | 소스 코드 기반 검증 및 상세 업데이트 - 모든 화면 실제 상태/UI 반영 |
| 2026-02-12 | 1.2 | 대화 데이터 흐름 섹션 추가 (7개 데이터 소스 문서화) |
| 2026-02-12 | 1.3 | 성우 및 음성 API 설정 섹션 추가 (ElevenLabs, Polly, Transcribe) |
| 2026-02-12 | 1.4 | 온보딩/튜토리얼 설계안 추가 (미구현 상태 문서화) |
