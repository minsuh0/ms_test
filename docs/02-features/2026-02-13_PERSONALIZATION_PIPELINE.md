# 개인화 데이터 파이프라인

> **문서 목적**: AI 대화 개인화 시스템의 핵심 구조 및 구현 현황 기록
>
> **최종 수정일**: 2026-02-13
>
> **버전**: 2.0.0 (AgentCore Memory 통합)

---

## 1. 개요

### 1.1 핵심 목표

사용자가 AI 전화 중 **"나를 아는 AI"**와 대화하는 경험 제공

- 매번 반복되는 "호구조사" 질문 제거
- 관심사 기반 대화로 발화량 증가
- 일정 기반 실전 시뮬레이션 제공

### 1.2 데이터 우선순위

```
일반적 (변함없음)  ───────────────────►  구체적 (변함있음)

┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  p1. 관심사  │ →  │  p2. 스케줄  │ →  │  p3. 메모리  │
│  (취미/커리어)│    │  (오늘 일정) │    │  (대화 기억) │
└─────────────┘    └─────────────┘    └─────────────┘
```

### 1.3 데이터 유형 분류

| 탭 | 데이터 유형 | 용도 |
|----|------------|------|
| (tap1) 전화 | 음성 톤앤매너 | AI 성우의 성격, 악센트, 말투 |
| (tap2) 맞춤설정 | 대화 주제 | 관심사 기반 화제 선택 |
| (tap3) 스케줄 | 대화 주제 | 일정 기반 시뮬레이션 |
| (tap4) 내역 | 대화 주제 | 과거 대화 맥락 유지 |

---

## 2. 시스템 아키텍처

### 2.1 전체 데이터 흐름

```
┌──────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                          │
├──────────────────────────────────────────────────────────────────┤
│  TutorSettings.jsx  │  ConversationProfile.jsx  │  Calendar API  │
│  (tap1: 튜터 설정)   │  (tap2: 관심사)            │  (tap3: 스케줄) │
└─────────┬───────────┴────────────┬──────────────┴───────┬────────┘
          │                        │                      │
          ▼                        ▼                      ▼
┌──────────────────────────────────────────────────────────────────┐
│                    UserSettingsContext                           │
│                    (settings 객체로 통합)                         │
└──────────────────────────────────────────────────────────────────┘
          │
          ▼ API 호출 시 settings 전달
┌──────────────────────────────────────────────────────────────────┐
│                     Backend (Lambda)                             │
├──────────────────────────────────────────────────────────────────┤
│  handle_chat(body)                                               │
│    ├── _get_tutor_personality_prompt()    ← tap1 (튜터 성격)     │
│    ├── _get_conversation_profile_prompt() ← tap2 (관심사)        │
│    ├── _get_calendar_prompt()             ← tap3 (스케줄)        │
│    └── get_memory_prompt_context()        ← tap4 (AgentCore)     │
│                                              ├─ preferences      │
│                                              ├─ facts            │
│                                              └─ summaries        │
└──────────────────────────────────────────────────────────────────┘
          │                              │
          ▼ 시스템 프롬프트 조립         ▼ 세션 종료 시
┌────────────────────────┐    ┌────────────────────────────────────┐
│      Claude AI         │    │   AWS Bedrock AgentCore Memory     │
│  (개인화된 응답 생성)   │    │   (자동 메모리 추출/저장)           │
└────────────────────────┘    └────────────────────────────────────┘
```

### 2.2 프롬프트 조립 순서

```python
# backend/handlers/chat.py:107
system = SYSTEM_PROMPT.format(
    accent=...,      # 악센트
    level=...,       # 난이도
    topic=...,       # 주제
    conversation_style=style_prompt  # 대화 스타일
) + tutor_personality_prompt      # (1) 튜터 성격
  + agentcore_memory_prompt       # (2) AgentCore 메모리 (preferences + facts + summaries)
  + conversation_profile_prompt   # (3) 관심사 프로필
  + custom_scenario_prompt        # (4) 커스텀 시나리오
  + speech_structure_prompt       # (5) 발화 구조
  + correction_focus_prompt       # (6) 교정 집중
  + calendar_prompt               # (7) 캘린더 컨텍스트
```

> **Note**: v2.0.0부터 `user_memory_prompt`와 `session_history_prompt`가
> `agentcore_memory_prompt` 하나로 통합되었습니다. AWS Bedrock AgentCore Memory가
> 자동으로 사용자 정보, 선호도, 세션 요약을 추출하고 관리합니다.

---

## 3. 개인화 모듈 상세

### 3.1 튜터 성격 (tap1)

**목적**: 사용자가 편안하고 친근한 대화 경험을 느끼도록

**파일**: `backend/handlers/chat.py:703-757`

**설정 요소**:

| 카테고리 | 옵션 |
|----------|------|
| 대화 스타일 | 선생님 / 친구 / 애인 |
| 악센트 | 미국 / 영국 / 호주 / 인도 |
| 성별 | 여성 / 남성 |
| 성격 태그 | 밝은 / 차분한 / 친절한 / 유쾌한 / 따뜻한 / 활발한 / 전문적 / 편안한 / 다정한 / 논리적 |

**프롬프트 예시**:
```
=== TUTOR PERSONALITY ===
Your name is Sarah. You are a female English tutor.
Your personality is: bright and cheerful, warm and affectionate.
Express these personality traits naturally in your responses.
```

**Good/Bad 예시**:

| 구분 | 예시 |
|------|------|
| Bad | 친구 스타일 설정했는데 "Please repeat after me." 딱딱한 표현 |
| Good | 친구 스타일 + 유쾌한 → "Haha, nice try! But hey, let's say it like this..." |

---

### 3.2 관심사 프로필 (tap2)

**목적**: 사용자 관심사 기반 대화로 몰입도 상승

**파일**: `backend/handlers/chat.py:636-660`

**지원 관심사** (36개):

| 대분류 | 세부 항목 |
|--------|----------|
| 직업/업무 | IT/개발, 마케팅, 금융/투자, 디자인, 창업, 컨설팅 |
| 엔터테인먼트 | 영화, 음악, K-POP, 드라마, 유튜브, 팟캐스트 |
| 라이프스타일 | 맛집/요리, 여행, 운동, 패션, 뷰티, 카페 |
| 취미/여가 | 게임, 독서, 사진, 그림, 반려동물, 식물 |
| 자기개발 | 외국어, 커리어, 자격증, 코딩, 경영/MBA, 글쓰기 |
| 관계/사회 | 네트워킹, 연애, 가족, 친구관계, 육아, 봉사활동 |

**프롬프트 예시**:
```
USER'S PERSONALIZED PROFILE:
- User's interests: IT/Development, AI Technology, Career Development

Use this information to personalize the conversation.
Ask about their interests, relate topics to their work or hobbies.
```

**Good/Bad 예시**:

| 구분 | 예시 |
|------|------|
| Bad | 관심사 'IT/AI' 설정했는데 "What's your favorite food?" 관련 없는 질문 |
| Good | 관심사 'IT/AI' → "I heard GPT-5 might be coming soon. What features would you want?" |

---

### 3.3 스케줄 연동 (tap3)

**목적**: 사용자 일정 기반 실전 시뮬레이션 제공

**파일**: `backend/handlers/chat.py:760-813`

**활용 가능한 일정 유형**:

| 일정 유형 | 활용 방식 |
|----------|----------|
| 외국인 미팅 | 미팅 시뮬레이션, 관련 표현 연습 |
| 해외 출장 | 공항/호텔/비즈니스 상황 연습 |
| 영어 시험 | 오픽/토스 예상 질문 연습 |
| 발표/프레젠테이션 | 발표 연습, Q&A 시뮬레이션 |

**프롬프트 예시**:
```
=== USER'S GOOGLE CALENDAR FOR TODAY ===
Current time: 14:30 (Korea Standard Time)

Today's schedule:
- 15:00: Meeting with Australian investors
- 18:00: OPIc study group

【HOW TO USE THIS INFORMATION】
1. Reference naturally: "I see you have a meeting at 3 PM..."
2. Don't recite the entire schedule
3. Offer relevant practice based on upcoming events
```

**Good/Bad 예시**:

| 구분 | 예시 |
|------|------|
| Bad | 커리어 향상 목적 유저에게 "Did you clean your house today?" 개인 일정 언급 |
| Good | 내일 호주 바이어 미팅 → "Let's practice some Aussie expressions! 'No worries' means..." |

---

### 3.4 대화 메모리 (tap4) - AgentCore Memory

**목적**: "나를 아는 AI" 경험 제공, 매번 호구조사 방지

**파일**: `backend/utils/agentcore_memory.py`

**시스템**: AWS Bedrock AgentCore Memory (v2.0.0~)

> 기존 DynamoDB + 수동 추출 방식에서 **AgentCore Memory 자동 추출**으로 마이그레이션되었습니다.

**메모리 전략 (Memory Strategies)**:

| 전략 | 네임스페이스 | 자동 추출 내용 |
|------|-------------|---------------|
| **FactExtractor** | `/facts/{actorId}/` | 이름, 직업, 회사, 취미, 목표 등 |
| **PreferenceLearner** | `/preferences/{actorId}/` | 학습 선호도, 대화 스타일 선호 |
| **SessionSummarizer** | `/summaries/{actorId}/{sessionId}/` | 세션별 대화 요약, 배운 표현 |

**데이터 흐름**:

```
세션 종료 시:
  messages[] ──► AgentCore create_event() ──► 자동 메모리 추출
                                               ├─ facts 추출
                                               ├─ preferences 학습
                                               └─ summary 생성

대화 시작 시:
  get_memory_prompt_context() ──► AgentCore retrieve_memory_records()
                                   ├─ /facts/{userId}/
                                   ├─ /preferences/{userId}/
                                   └─ /summaries/{userId}/
```

**프롬프트 예시**:
```
IMPORTANT - You remember these facts about this user from previous conversations:

USER INFORMATION:
- Name: David
- Job: Data Scientist at Google
- Hobbies: Machine Learning, Chess

USER PREFERENCES:
- Prefers technical conversations
- Likes detailed explanations

RECENT CONVERSATION HISTORY:
- Discussed AI projects and voice assistant development

Use this information naturally in conversation.
```

**Good/Bad 예시**:

| 구분 | 예시 |
|------|------|
| Bad | 매 대화마다 "What do you do for work?" 반복 |
| Good | "I remember you're a data scientist at Google. How's your voice assistant project going?" |

---

### 3.5 AgentCore Memory 상세

**Memory ID**: `ai_english_call_memory-MQXAiUFs95`

**주요 함수**:

| 함수 | 역할 |
|------|------|
| `get_or_create_memory()` | 메모리 리소스 조회/생성 |
| `save_conversation_event()` | 세션 종료 시 대화 이벤트 저장 |
| `get_user_memories()` | 네임스페이스별 메모리 조회 |
| `get_memory_prompt_context()` | 대화용 메모리 컨텍스트 생성 |

**자동 추출 vs 수동 추출**:

| 항목 | 이전 (DynamoDB) | 현재 (AgentCore) |
|------|-----------------|------------------|
| 정보 추출 | LLM 호출 필요 | 자동 (전략 기반) |
| 세션 요약 | 수동 생성 | 자동 생성 |
| 선호도 학습 | 미지원 | 자동 학습 |
| 시맨틱 검색 | 미지원 | 지원 |

---

## 4. 구현 현황

### 4.1 완료된 기능

| 기능 | 상태 | 코드 위치 |
|------|------|----------|
| 튜터 성격 설정 | ✅ | `chat.py:609-665` |
| 대화 스타일 (선생님/친구/애인) | ✅ | `prompts/system.py` |
| 악센트 설정 | ✅ | `chat.py:21-26` |
| 성격 태그 프롬프트 | ✅ | `chat.py:620-640` |
| 관심사 선택 UI | ✅ | `ConversationProfile.jsx` |
| 관심사 프롬프트 주입 | ✅ | `chat.py:542-567` |
| **AgentCore 메모리 통합** | ✅ | `utils/agentcore_memory.py` |
| **자동 사용자 정보 추출** | ✅ | AgentCore FactExtractor 전략 |
| **자동 선호도 학습** | ✅ | AgentCore PreferenceLearner 전략 |
| **자동 세션 요약** | ✅ | AgentCore SessionSummarizer 전략 |
| 캘린더 프롬프트 | ✅ | `chat.py:666-720` |

### 4.2 v2.0.0 변경 사항 (AgentCore 마이그레이션)

| 항목 | v1.x (DynamoDB) | v2.0 (AgentCore) |
|------|-----------------|------------------|
| 메모리 저장소 | DynamoDB | AgentCore Memory |
| 메모리 핸들러 | `handlers/memory.py` | **삭제됨** |
| 메모리 함수 | `_get_user_memory_prompt()` | `get_memory_prompt_context()` |
| 세션 함수 | `_get_session_history_prompt()` | AgentCore 자동 처리 |
| 정보 추출 | LLM 수동 호출 | 자동 (전략 기반) |

### 4.3 개선 필요 사항

| 기능 | 현재 상태 | 개선 방향 |
|------|----------|----------|
| 스케줄 필터링 | 모든 일정 전달 | 영어 학습 관련 일정만 필터링 |
| 관심사-스케줄 교차 분석 | 미구현 | 관심사 + 일정 조합으로 대화 주제 추천 |
| 메모리 삭제 API | 미연동 | 사용자 데이터 삭제 요청 처리 (GDPR) |
| 대화 품질 피드백 루프 | 미구현 | 사용자 반응 기반 개인화 개선 |

---

## 5. 코드 참조

### 5.1 핵심 파일

```
backend/
├── handlers/
│   ├── chat.py          # 메인 대화 핸들러 + 개인화 프롬프트 생성
│   ├── settings.py      # 사용자 설정 저장/조회
│   └── session.py       # 세션 관리 + AgentCore 이벤트 저장
├── prompts/
│   ├── system.py        # 기본 시스템 프롬프트
│   ├── analysis.py      # 분석 프롬프트
│   └── correction.py    # 교정 관련 프롬프트
└── utils/
    ├── aws_clients.py       # AWS 클라이언트 (Bedrock, DynamoDB 등)
    └── agentcore_memory.py  # ⭐ AgentCore Memory 클라이언트 (NEW)

frontend/src/
├── context/
│   └── UserSettingsContext.jsx  # 설정 상태 관리
├── pages/
│   ├── TutorSettings.jsx        # 튜터 설정 UI
│   └── ConversationProfile.jsx  # 관심사 설정 UI
└── constants/
    └── index.js                 # 상수 정의 (관심사, 튜터 등)
```

### 5.2 주요 함수

| 함수 | 파일 | 역할 |
|------|------|------|
| `handle_chat()` | chat.py:66 | 메인 대화 처리, 프롬프트 조립 |
| `_get_tutor_personality_prompt()` | chat.py:609 | 튜터 성격 프롬프트 생성 |
| `_get_conversation_profile_prompt()` | chat.py:542 | 관심사 프롬프트 생성 |
| `_get_calendar_prompt()` | chat.py:666 | 캘린더 프롬프트 생성 |
| **`get_memory_prompt_context()`** | agentcore_memory.py:245 | AgentCore 메모리 프롬프트 생성 |
| **`save_conversation_event()`** | agentcore_memory.py:142 | 대화 이벤트 저장 (세션 종료 시) |
| **`get_user_memories()`** | agentcore_memory.py:193 | 네임스페이스별 메모리 조회 |
| **`get_or_create_memory()`** | agentcore_memory.py:42 | 메모리 리소스 관리 |

### 5.3 삭제된 파일/함수 (v2.0.0)

| 항목 | 이전 위치 | 대체 |
|------|----------|------|
| `memory.py` | handlers/ | `utils/agentcore_memory.py` |
| `_get_user_memory_prompt()` | chat.py | `get_memory_prompt_context()` |
| `_get_session_history_prompt()` | chat.py | AgentCore 자동 처리 |
| `handle_extract_user_info()` | memory.py | AgentCore FactExtractor |
| `_merge_memory()` | memory.py | AgentCore 자동 병합 |

---

## 6. 향후 계획

### 6.1 단기 (v2.1.0)

- [ ] 스케줄 필터링: 영어 학습 관련 일정만 추출
- [ ] 관심사-스케줄 교차 분석 로직 추가
- [ ] 메모리 삭제 API 연동 (GDPR 대응)

### 6.2 중기 (v2.2.0)

- [ ] 대화 품질 피드백 수집 및 분석
- [ ] AgentCore 커스텀 메모리 전략 추가 (영어 표현 패턴)
- [ ] 학습 진도 기반 난이도 자동 조절

### 6.3 장기 (v3.0.0)

- [ ] 멀티모달 개인화 (음성 특성 분석)
- [ ] 실시간 감정 인식 기반 대화 조절
- [ ] A/B 테스트 기반 개인화 알고리즘 최적화

---

## 변경 이력

| 버전 | 날짜 | 변경 내용 |
|------|------|----------|
| 2.0.0 | 2026-02-13 | AgentCore Memory 통합, DynamoDB 메모리 제거 |
| 1.0.0 | 2026-02-13 | 최초 작성 |
