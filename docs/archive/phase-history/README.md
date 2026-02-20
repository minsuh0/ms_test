# Development Phases

This directory contains detailed documentation for each development phase of the Ringle AI English Learning MVP.

---

## Phase Overview

| Phase | Title | Status | Date |
|-------|-------|--------|------|
| [Phase 1](PHASE-01-project-setup.md) | Project Setup & Core Infrastructure | ✅ Completed | 2026-01-12 |
| [Phase 2](PHASE-02-voice-conversation.md) | Voice Conversation Feature | ✅ Completed | 2026-01-12 |
| [Phase 3](PHASE-03-tutor-settings.md) | AI Tutor Settings & Customization | ✅ Completed | 2026-01-12 |
| [Phase 4](PHASE-04-call-analysis.md) | Call Result Analysis & CAFP Scoring | ✅ Completed | 2026-01-12 |
| [Phase 5](PHASE-05-github-setup.md) | GitHub Repository Setup | ✅ Completed | 2026-01-12 |
| [Phase 6](PHASE-06-settings-backend.md) | Settings Backend Integration | ✅ Completed | 2026-01-12 |
| [Phase 7](PHASE-07-settings-ui-refinement.md) | Settings UI/UX Refinement | ✅ Completed | 2026-01-12 |
| [Phase 8](PHASE-08-constant-refactoring.md) | Constant Refactoring & Code Cleanup | ✅ Completed | 2026-01-12 |
| [Phase 9](PHASE-09-ux-ui-improvements.md) | UX/UI Improvements | ✅ Completed | 2026-01-12 |
| [Phase 10](PHASE-10-call-tab-ui-refinement.md) | Call Tab UI Refinement | ✅ Completed | 2026-01-12 |
| [Phase 11](PHASE-11-native-call-scheduling.md) | Native Call Scheduling & Firebase Push | ✅ Completed | 2026-01-17 |
| [Phase 12A](PHASE-12A-auth-playstore.md) | Auth & Play Store Setup | ✅ Completed | 2026-01-19 |
| [Phase 12B](PHASE-12B-learning-cycle.md) | Learning Cycle Features | ✅ Completed | 2026-02-08 |
| [Phase 13](PHASE-13-voice-cloning.md) | Voice Cloning (ElevenLabs) | ✅ Completed | 2026-02-08 |
| [Phase 14](PHASE-14-google-calendar.md) | Google Calendar Integration | ✅ Completed | 2026-02-08 |
| [Phase 15](PHASE-15-session-memory.md) | Session Memory & User Context | ✅ Completed | 2026-02-08 |
| [Phase 16](PHASE-16-claude-api-migration.md) | Claude API Migration | ✅ Completed | 2026-02-08 |
| [Phase 17](PHASE-17-web-push-zeigarnik.md) | Web Push & Zeigarnik Effect | ✅ Completed | 2026-02-11 |
| [Phase 18](PHASE-18-backend-refactoring.md) | Backend Refactoring & Audio Fix | ✅ Completed | 2026-02-11 |
| [Phase 19](PHASE-19-quiz-storage-system.md) | Quiz Storage System | ✅ Completed | 2026-02-12 |
| [Phase 20](PHASE-20-project-restructure.md) | Project Structure Refactoring | ✅ Completed | 2026-02-13 |
| [Phase 21](PHASE-21-agentcore-memory.md) | AWS AgentCore Memory Integration | ✅ Completed | 2026-02-13 |
| [Phase 22](PHASE-22-call-ux-refinement.md) | Call Page UX Refinement | ✅ Completed | 2026-02-14 |
| [Phase 23](PHASE-23-ui-cleanup-calendar-simplification.md) | UI Cleanup & Calendar Simplification | ✅ Completed | 2026-02-14 |
| [Phase 24](PHASE-24-review-flashcard-mode.md) | Review Flashcard Mode | ✅ Completed | 2026-02-14 |
| [Phase 25](PHASE-25-group-tab-social-features.md) | Group Tab Social Features | ✅ Completed | 2026-02-14 |
| [Phase 26](PHASE-26-onboarding-and-fixes.md) | Onboarding & Fixes | ✅ Completed | 2026-02-14 |

---

## Quick Summary

### Phase 1: Project Setup
- React 19 + Vite 7 frontend
- Capacitor for iOS/Android
- AWS Lambda backend structure
- Project directory organization

### Phase 2: Voice Conversation
- Web Speech API for speech recognition
- Claude Haiku AI for conversation
- Amazon Polly for text-to-speech
- Real-time conversation flow

### Phase 3: Tutor Settings
- Accent selection (US, UK, AU, IN)
- Gender selection
- Speed control
- Difficulty levels
- Topic selection

### Phase 4: Call Analysis
- CAFP scoring system
- Grammar correction detection
- Filler word analysis
- Vocabulary metrics
- Feedback system

### Phase 5: GitHub Setup
- Git initialization
- Remote repository connection
- Initial commit
- Version control workflow

### Phase 6: Settings Backend Integration
- DynamoDB settings storage
- save_settings / get_settings APIs
- Cross-device settings sync
- Offline-first with localStorage fallback

### Phase 7: Settings UI/UX Refinement
- Settings.jsx: 링글 앱 스타일 섹션 리스트
- ScheduleSettings.jsx: 요일별 일정 관리
- TutorSettings.jsx: 튜터 캐러셀 + 옵션 선택
- CurriculumSettings.jsx: 체크박스 아코디언 토픽

### Phase 8: Constant Refactoring & Code Cleanup
- 상수 중앙화 (TUTORS, DIFFICULTIES, DURATIONS)
- 중복 상수 제거 (TutorSettings.jsx)
- 이모지 아이콘 제거 (ACCENTS, GENDERS, TOPICS)
- 코드 일관성 및 유지보수성 향상

### Phase 9: UX/UI Improvements
- Call.jsx: 자막 버튼 동적 텍스트, 스피커 토글, 음성 인식 중간 결과
- Practice.jsx: Levenshtein 거리 알고리즘 정확도 계산
- Result.jsx: 피드백 모달 개선, 한글화
- Analysis.jsx: 음성 재생 버튼, 프로그레스 바
- Home.jsx: 150단어 기준 UI, 하단 네비게이션 액션
- Settings.jsx: 저장 토스트 알림

### Phase 10: Call Tab UI Refinement
- TutorSettings.jsx: X 버튼, 세로 카드 레이아웃, 태그 포맷 변경
- Call.jsx: 자막 톤 지시어 제거, 컨트롤 레이아웃
- Result.jsx: 2개 카드, 토스트 알림, 배경색 변경
- constants/index.js: SPEEDS 옵션 2개로 축소

### Phase 11: Native Call Scheduling & Firebase Push
- IncomingCallActivity.java: 네이티브 전화 수신 화면
- CallSchedulerPlugin.java: Capacitor 브릿지 플러그인
- CallSchedulerService.java: Foreground Service
- CallAlarmReceiver.java: Full-Screen Intent Notification
- Firebase Cloud Messaging 푸시 알림 연동
- notificationService.js: 동기부여 메시지 15가지 (10분 전 알림)
- 상태바 색상 수정 (흰색 배경)

### Phase 12A: Auth & Play Store Setup
- Amazon Cognito 사용자 인증
- Google Play Store 배포 준비

### Phase 12B: Learning Cycle Features
- 학습 주기 기능 (복습 알림)
- 스트릭 시스템

### Phase 13: Voice Cloning (ElevenLabs)
- ElevenLabs API 연동
- 커스텀 음성 클로닝
- 사용자 음성으로 AI 튜터 음성 생성

### Phase 14: Google Calendar Integration
- Google Calendar API 연동
- 전화 예약 캘린더 자동 등록
- OAuth2 인증 플로우

### Phase 15: Session Memory & User Context
- 세션 간 사용자 기억
- 이전 대화 내용 참조
- 개인화된 대화 경험

### Phase 16: Claude API Migration
- AWS Bedrock → Claude Direct API 마이그레이션
- Claude 4.5 Opus 모델 적용
- API 키 관리

### Phase 17: Web Push & Zeigarnik Effect
- Firebase Cloud Messaging 웹 푸시 알림
- Service Worker 백그라운드 알림 수신
- **Zeigarnik Effect** 기반 상태 알림:
  - 중단된 대화: "어제 중단된 '비즈니스 영어' 이어가볼까요?"
  - 문법 교정: "문법 교정 3개가 복습을 기다려요!"
  - 표현 학습: "새로 배운 표현 5개! 복습하면 완벽해져요"
- 학습 상태 DynamoDB 동기화
- 반려동물 사진 전화 수신 화면 표시 (140px)

### Phase 18: Backend Refactoring & Audio Fix
- **백엔드 코드 리팩토링**: 2,499줄 단일 파일 → 22개 모듈
- 디렉토리 구조: `handlers/`, `utils/`, `prompts/`
- 35개 API 액션 기능별 분리
- Lambda 배포 패키지 업데이트
- **오디오 정리 버그 수정**: 전화 종료 시 음성 즉시 정지
- `isEndingCallRef` 플래그로 새 오디오 재생 차단

### Phase 19: Quiz Storage System
- **퀴즈 영구 저장**: DynamoDB에 퀴즈 문제 및 결과 저장
- **자동 생성 트리거**: 대화 종료 시 (6턴+) 자동 퀴즈 생성
- **복습 기능**: 틀린 문제 별도 저장 (REVIEW 테이블)
- **학습 추적**: 점수, 정답률, 풀이 시간 기록
- 새 API: `generate_and_save_quiz`, `get_pending_quiz`, `save_quiz_result`

### Phase 20: Project Structure Refactoring
- **Frontend/Backend 폴더 분리**: 독립적인 package.json
- **문서 구조 재정리**: 8개 카테고리 폴더 구성
- **Android OAuth 딥링크 설정**: Google 로그인 리다이렉트
- **불필요한 파일 정리**: 중복 제거 및 정리

### Phase 21: AWS AgentCore Memory Integration
- **DynamoDB → AgentCore Memory 마이그레이션**
- **자동 메모리 전략**: SessionSummarizer, PreferenceLearner, FactExtractor
- **세션 간 대화 기억**: 사용자 정보 (이름, 직업, 취미) 자동 추출
- **개인화된 대화**: "I remember you're a data scientist at Google"
- 새 파일: `backend/utils/agentcore_memory.py` (390줄)
- Memory ID: `ai_english_call_memory-MQXAiUFs95`

### Phase 22: Call Page UX Refinement
- 전화 탭 UI/UX 개선
- 예습 페이지 제목 변경 ("나의 복습" → "나의 예습")
- 주간 날짜 카드 클릭 시 세션 목록 표시
- 히스토리 탭 삭제 후 네비게이션 수정

### Phase 23: UI Cleanup & Calendar Simplification
- Result 페이지 불필요한 버튼 삭제
- Script 페이지 이모지 제거 (Lucide 아이콘)
- 스케줄 탭 순서 변경 (피그마 반영)
- 구글 캘린더 자동 기록 기능 삭제
- Settings 페이지 헤더 단순화
- MorningQuiz 오디오 버튼 스타일 변경

### Phase 24: Review Flashcard Mode
- **복습 모드 전면 개편**: 실시간 대화 → 플래시카드
- **3D 카드 뒤집기 애니메이션**
- **알아요/몰라요 버튼**으로 진행
- **완료 화면**: 정답률 표시, 다시 하기 기능
- 이모지 아이콘 제거 → Lucide 아이콘 통일
- 자유 대화 모드 삭제 (불안정)
- 오프라인 지원 (기본 카드 데이터)

### Phase 25: Group Tab Social Features
- **그룹 탭 추가**: 홈 화면 "맞춤설정" → "그룹" 변경
- **친구 초대 모달**: 복사/공유 기능
- **완료한 챌린지 모달**: 챌린지 목록 표시
- **커스텀 챌린지 생성**: 제목/설명/기간 설정
- **백엔드 API**: save_custom_scenario, get_custom_scenarios, delete_custom_scenario

### Phase 26: Onboarding & Fixes
- **온보딩 화면**: 3장 슬라이드 (토스/텔레그램 스타일)
  - "AI 튜터가 직접 전화해요" + "실시간 피드백" + "시작하기"
- **로그아웃 버그 수정**: 토큰 먼저 삭제, 3초 타임아웃
- **Android 알림 아이콘**: ic_stat_notification.xml, ic_notification_small.xml
- **이모지 제거**: 푸시 알림, 캘린더 이벤트에서 이모지 삭제

---

## Tech Stack Summary

| Category | Technology |
|----------|------------|
| Frontend | React 19, Vite 7, React Router 7 |
| Mobile | Capacitor 8 (iOS/Android) |
| Backend | AWS Lambda, Python 3.11 |
| AI | AWS Bedrock (Claude Haiku) |
| TTS | Amazon Polly |
| STT | Web Speech API |
| Icons | Lucide React |
| Animation | Framer Motion |

---

## API Endpoints

**Base URL:** `https://n4o7d3c14c.execute-api.us-east-1.amazonaws.com/prod/chat`

| Action | Description |
|--------|-------------|
| `chat` | AI conversation |
| `tts` | Text-to-speech |
| `stt` | Speech-to-text |
| `analyze` | Conversation analysis |
| `save_settings` | Save user settings to DynamoDB |
| `get_settings` | Retrieve user settings from DynamoDB |
| `save_learning_state` | 학습 상태 저장 (Zeigarnik Effect) |
| `get_learning_state` | 학습 상태 조회 |
| `schedule_call` | 전화 예약 |
| `get_scheduled_calls` | 예약된 전화 목록 |
| `cancel_scheduled_call` | 전화 예약 취소 |
| `register_fcm_token` | FCM 토큰 등록 |
| `save_pet` | 반려동물 정보 저장 |
| `get_pet` | 반려동물 정보 조회 |
| `generate_and_save_quiz` | 퀴즈 생성 및 저장 |
| `get_pending_quiz` | 미풀이 퀴즈 조회 |
| `save_quiz_result` | 퀴즈 결과 저장 |
| `get_quizzes` | 저장된 퀴즈 목록 조회 |

---

## Future Phases (Planned)

| Phase | Title | Description |
|-------|-------|-------------|
| Phase 25 | iOS CallKit Integration | CallKit 연동으로 iOS 네이티브 전화 UI |
| Phase 26 | Analytics Dashboard | 사용자 학습 통계 대시보드 |
| Phase 27 | App Store Deployment | Apple App Store 배포 |

---

## Document Template

When creating new phase documentation, use this structure:

```markdown
# Phase X: Feature Name

**Timeline:** YYYY-MM-DD
**Status:** In Progress / Completed
**Impact:** Brief impact description

---

## Overview

Description of the phase and its goals.

---

## Implementation Details

Technical implementation details with code examples.

---

## Verification

How to verify the implementation works correctly.

---

## Results

Summary of what was achieved.

---

## Next Steps

What comes next after this phase.

---

## References

Links to relevant documentation.
```

---

## Contributing

1. Create feature branch from `main`
2. Implement feature with tests
3. Update relevant phase documentation
4. Create pull request with detailed description

---

Copyright 2026 Ringle AI English Learning Project.
