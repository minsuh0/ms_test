# 현재 인프라 아키텍처

> 최종 수정일: 2026-02-13

AgentCore Memory 도입 준비를 위한 현재 AWS 인프라 및 AI 구현 분석 문서

---

## 1. AWS 서비스 구성

### 1.1 사용 중인 서비스

| 서비스 | 용도 | 리전 |
|--------|------|------|
| **Lambda** | 백엔드 API 핸들러 | us-east-1 |
| **DynamoDB** | 데이터 저장소 (단일 테이블) | us-east-1 |
| **API Gateway** | REST API 엔드포인트 | us-east-1 |
| **Bedrock (Claude)** | AI 대화/분석 | us-east-1 |
| **S3** | 오디오 파일 저장 | us-east-1 |
| **Polly** | Text-to-Speech | us-east-1 |
| **Transcribe** | Speech-to-Text | us-east-1 |
| **Translate** | 번역 | us-east-1 |
| **Secrets Manager** | API 키 관리 | us-east-1 |

### 1.2 설정 상수 (`backend/config.py`)

```python
AWS_REGION = 'us-east-1'
S3_BUCKET = 'eng-learning-audio'
DYNAMODB_TABLE = 'eng-learning-conversations'
TTL_DAYS = 90
CLAUDE_MODEL = 'anthropic.claude-3-haiku-20240307-v1:0'
```

---

## 2. Lambda 함수 구조

### 2.1 핸들러 구조 (리팩토링 완료)

```
backend/
├── lambda_function.py      # 메인 진입점 (88줄, 라우팅만)
├── config.py               # 설정 상수
├── handlers/
│   ├── __init__.py         # 34개 액션 매핑
│   ├── chat.py             # AI 대화/분석/힌트
│   ├── tts_stt.py          # 음성 처리
│   ├── session.py          # 세션 관리
│   ├── settings.py         # 사용자 설정
│   ├── memory.py           # 사용자 메모리 ⭐
│   ├── pet.py              # 펫 관리
│   ├── tutor.py            # 커스텀 튜터
│   ├── scenario.py         # 커스텀 시나리오
│   ├── schedule.py         # 전화 예약
│   └── usage.py            # 사용량
├── utils/
│   ├── aws_clients.py      # AWS 클라이언트 (지연 로딩)
│   ├── response.py         # API 응답 헬퍼
│   ├── time_utils.py       # 시간 유틸
│   └── validation.py       # 입력 검증
└── prompts/
    ├── system.py           # 시스템 프롬프트
    ├── analysis.py         # 분석 프롬프트
    └── correction.py       # 교정 프롬프트
```

### 2.2 지원 액션 (34개)

```python
ACTION_HANDLERS = {
    # 대화/AI
    'chat': handle_chat,
    'translate': handle_translate,
    'analyze': handle_analyze,
    'generate_hints': handle_generate_hints,
    'generate_quiz': handle_generate_quiz,

    # 음성
    'tts': handle_tts,
    'stt': handle_stt,
    'get_transcribe_url': handle_get_transcribe_url,
    'clone_voice': handle_clone_voice,
    'tts_custom_voice': handle_tts_custom_voice,

    # 세션
    'start_session': handle_start_session,
    'end_session': handle_end_session,
    'save_message': handle_save_message,
    'get_sessions': handle_get_sessions,
    'get_session_detail': handle_get_session_detail,
    'delete_session': handle_delete_session,

    # 설정/메모리
    'save_settings': handle_save_settings,
    'get_settings': handle_get_settings,
    'save_user_memory': handle_save_user_memory,        # ⭐ AgentCore 대상
    'get_user_memory': handle_get_user_memory,          # ⭐ AgentCore 대상
    'extract_user_info': handle_extract_user_info,      # ⭐ AgentCore 대상

    # 기타...
    'save_pet': handle_save_pet,
    'save_custom_tutor': handle_save_custom_tutor,
    'save_custom_scenario': handle_save_custom_scenario,
    'schedule_call': handle_schedule_call,
    # ... etc
}
```

---

## 3. DynamoDB 설계

### 3.1 테이블 정보

- **테이블명**: `eng-learning-conversations`
- **설계 패턴**: Single-Table Design
- **기본 키**: `PK` (Partition Key), `SK` (Sort Key)
- **GSI**: `GSI1` (GSI1PK, GSI1SK)

### 3.2 키 패턴

| 데이터 유형 | PK | SK | TTL |
|-------------|----|----|-----|
| 사용자 메모리 | `USER#{userId}` | `MEMORY` | 1년 + 90일 |
| 세션 메타 | `DEVICE#{deviceId}` | `SESSION#{timestamp}#{sessionId}#META` | 90일 |
| 세션 메시지 | `DEVICE#{deviceId}` | `SESSION#{sessionId}#MSG#{timestamp}` | 90일 |
| 대화 요약 | `USER#{userId}` | `SUMMARY#{timestamp}` | 6개월 |
| 사용자 설정 | `USER#{userId}` | `SETTINGS` | - |
| 펫 정보 | `USER#{userId}` | `PET` | - |
| 커스텀 튜터 | `USER#{userId}` | `TUTOR#{tutorId}` | - |

### 3.3 GSI1 용도

```python
# 세션 ID로 직접 조회
GSI1PK = 'SESSION#{session_id}'
GSI1SK = 'META' | 'MSG#{timestamp}'
```

---

## 4. 메모리 시스템 (현재 구현)

### 4.1 메모리 유형

```
┌─────────────────────────────────────────────────────────────┐
│                    메모리 시스템                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────┐     ┌─────────────────────┐       │
│  │ 단기 메모리          │     │ 장기 메모리          │       │
│  │ (Session History)   │     │ (User Memory)       │       │
│  │                     │     │                     │       │
│  │ - 최근 5개 세션 요약 │     │ - 이름, 직업, 회사  │       │
│  │ - 배운 표현들        │     │ - 취미, 관심사      │       │
│  │ - TTL: 6개월        │     │ - 위치, 가족        │       │
│  │                     │     │ - 목표, 선호도      │       │
│  │ SK: SUMMARY#{time}  │     │ - TTL: 1년+90일    │       │
│  │                     │     │                     │       │
│  │                     │     │ SK: MEMORY          │       │
│  └─────────┬───────────┘     └─────────┬───────────┘       │
│            │                           │                    │
│            └─────────────┬─────────────┘                    │
│                          ▼                                  │
│              ┌───────────────────────┐                      │
│              │   프롬프트 조립       │                      │
│              │   (handle_chat)      │                      │
│              └───────────────────────┘                      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 메모리 관련 함수

#### `handlers/memory.py`

| 함수 | 용도 | 코드 위치 |
|------|------|-----------|
| `handle_save_user_memory()` | 메모리 저장 (병합) | Line 17-61 |
| `handle_get_user_memory()` | 메모리 조회 | Line 64-93 |
| `handle_extract_user_info()` | AI로 정보 추출 | Line 96-165 |
| `_merge_memory()` | 기존/신규 메모리 병합 | Line 168-186 |

#### `handlers/chat.py` (메모리 프롬프트 생성)

| 함수 | 용도 | 코드 위치 |
|------|------|-----------|
| `_get_user_memory_prompt()` | 장기 메모리 → 프롬프트 | Line 544-586 |
| `_get_session_history_prompt()` | 단기 메모리 → 프롬프트 | Line 589-633 |

### 4.3 메모리 저장 구조 (DynamoDB)

```json
{
  "PK": "USER#abc123",
  "SK": "MEMORY",
  "type": "USER_MEMORY",
  "userId": "abc123",
  "memory": {
    "name": "John",
    "job": "Software Engineer",
    "company": "Google",
    "hobbies": ["coding", "gaming", "reading"],
    "location": "Seoul",
    "goals": ["improve business English", "prepare for interviews"],
    "recent_events": ["started new project", "moved to new apartment"],
    "preferences": ["casual conversation", "tech topics"]
  },
  "updatedAt": "2026-02-13T10:30:00+09:00",
  "ttl": 1739000000
}
```

### 4.4 메모리 추출 프롬프트 (`prompts/analysis.py`)

```python
USER_INFO_EXTRACTION_PROMPT = """Analyze the following conversation...
Extract any personal information the user revealed:
{
  "name": "user's name if mentioned",
  "job": "user's job or occupation",
  "company": "company name if mentioned",
  "interests": ["list of interests or hobbies"],
  "goals": ["learning goals or reasons for learning English"],
  "location": "city or country if mentioned",
  "family": "any family information mentioned",
  "education": "education background if mentioned",
  "other": ["other notable personal information"]
}

Rules:
1. Only include fields that were EXPLICITLY mentioned
2. Do not guess or infer information
3. If not mentioned, do not include in response
"""
```

---

## 5. AI 대화 시스템

### 5.1 프롬프트 조립 흐름

```
handle_chat(body)
      │
      ├── 1. SYSTEM_PROMPT (기본)
      │       - 악센트, 레벨, 토픽
      │       - 대화 스타일 (teacher/friend/lover)
      │
      ├── 2. tutor_personality_prompt
      │       - 튜터 이름, 성별
      │       - 성격 태그 (밝은, 친절한, etc.)
      │
      ├── 3. user_memory_prompt ⭐
      │       - 장기 메모리에서 로드
      │       - 이름, 직업, 취미 등
      │
      ├── 4. session_history_prompt ⭐
      │       - 최근 5개 세션 요약
      │       - 배운 표현들
      │
      ├── 5. conversation_profile_prompt
      │       - 관심사 목록
      │       - 커스텀 노트
      │
      ├── 6. custom_scenario_prompt
      │       - 롤플레이 시나리오
      │
      ├── 7. speech_structure_prompt
      │       - BPR/PREP/STAR 발화 구조
      │
      ├── 8. correction_focus_prompt
      │       - 문법/발음/어휘 집중 교정
      │
      └── 9. calendar_prompt
              - 오늘 일정 컨텍스트

      ▼
  System Prompt 완성 → Bedrock Claude 호출
```

### 5.2 프롬프트 예시 (조립 결과)

```
You are a friendly English conversation partner on a phone call.

CRITICAL RULES:
1. Keep responses SHORT: 1-2 sentences only
2. ALWAYS end with a simple follow-up question
...

Context:
- Accent: American English
- Level: Intermediate
- Topic: Business and workplace situations

You are a patient and encouraging English tutor...

=== TUTOR PERSONALITY ===
Your name is Emma. You are a female English tutor.
Your personality is: bright and cheerful, encouraging and supportive.

IMPORTANT - You remember these facts about this user:
- Name: John
- Job: Software Engineer
- Company: Google
- Hobbies: coding, gaming
- Goals: improve business English

=== RECENT CONVERSATION HISTORY ===
- 2026-02-12: Discussed project management (배운 표현: deadline, milestone)
- 2026-02-11: Practiced job interview questions

USER'S PERSONALIZED PROFILE:
- User's interests: IT/Development, Gaming, Tech
- User's note: I want to prepare for English interviews

=== USER'S GOOGLE CALENDAR FOR TODAY ===
Current time: 14:30 (Korea Standard Time)
- 15:00: Team meeting
- 18:00: Dinner with friends
```

### 5.3 AI 모델 호출

```python
# handlers/chat.py:119-130
response = get_bedrock().invoke_model(
    modelId='anthropic.claude-3-haiku-20240307-v1:0',
    contentType='application/json',
    accept='application/json',
    body=json.dumps({
        'anthropic_version': 'bedrock-2023-05-31',
        'max_tokens': 300,
        'system': system,        # 조립된 프롬프트
        'messages': claude_messages
    })
)
```

---

## 6. 데이터 흐름도

### 6.1 대화 시 메모리 활용 흐름

```
┌─────────────┐
│   Frontend  │
│  (React)    │
└──────┬──────┘
       │ POST /api { action: 'chat', userId, messages, settings }
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Lambda Handler                             │
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │                    handle_chat()                        ││
│  │                                                         ││
│  │  1. 설정 파싱 (settings)                                ││
│  │           │                                              ││
│  │  2. ┌─────┴─────────────────────────────┐               ││
│  │     │ DynamoDB 조회 (병렬)              │               ││
│  │     │                                   │               ││
│  │     │  ┌─────────────┐ ┌─────────────┐ │               ││
│  │     │  │USER#id      │ │USER#id      │ │               ││
│  │     │  │MEMORY       │ │SUMMARY#...  │ │               ││
│  │     │  │(장기메모리)  │ │(단기메모리)  │ │               ││
│  │     │  └──────┬──────┘ └──────┬──────┘ │               ││
│  │     │         │               │        │               ││
│  │     └─────────┼───────────────┼────────┘               ││
│  │               ▼               ▼                         ││
│  │  3. 프롬프트 조립 (9개 컴포넌트)                         ││
│  │           │                                              ││
│  │  4.       ▼                                              ││
│  │     ┌─────────────┐                                     ││
│  │     │  Bedrock    │                                     ││
│  │     │  Claude     │                                     ││
│  │     │  Haiku      │                                     ││
│  │     └──────┬──────┘                                     ││
│  │            │                                             ││
│  │  5.        ▼                                             ││
│  │     AI 응답 반환                                         ││
│  │                                                         ││
│  └─────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

### 6.2 세션 종료 시 메모리 추출 흐름

```
handle_end_session()
       │
       ├── 1. 세션 메시지 조회
       │
       ├── 2. 대화 요약 생성 (Claude)
       │       └── SUMMARY 저장 (6개월 TTL)
       │
       ├── 3. extract_user_info() 호출 (비동기)
       │       │
       │       ├── USER_INFO_EXTRACTION_PROMPT로 정보 추출
       │       │
       │       └── handle_save_user_memory()
       │               │
       │               ├── 기존 메모리 조회
       │               ├── _merge_memory() 병합
       │               └── MEMORY 저장 (1년+90일 TTL)
       │
       └── 4. 퀴즈 생성 (6턴 이상 시)
```

---

## 7. 현재 구현의 특징과 한계

### 7.1 장점

| 항목 | 설명 |
|------|------|
| 단순한 구조 | DynamoDB 단일 테이블로 모든 데이터 관리 |
| 명시적 메모리 | 추출된 정보가 명확히 구조화됨 |
| 세션 기반 | 각 세션별 대화 이력 완전 보존 |
| TTL 관리 | 자동 데이터 정리 |

### 7.2 한계 (AgentCore 도입 필요성)

| 현재 한계 | 설명 | AgentCore 해결책 |
|-----------|------|------------------|
| 수동 추출 | AI에게 명시적으로 추출 요청 필요 | 자동 컨텍스트 학습 |
| 고정 스키마 | 9개 필드로 제한 | 유연한 메모리 구조 |
| 단순 병합 | 리스트 append, 값 덮어쓰기 | 시맨틱 병합/중복 제거 |
| 검색 불가 | 특정 기억 검색 불가 | 벡터 검색 가능 |
| 연관성 없음 | 메모리 간 관계 없음 | 지식 그래프 구조 |
| 시간 인식 약함 | 단순 timestamp만 | 시간 기반 중요도 |

---

## 8. 관련 코드 참조

### 핵심 파일

| 파일 | 설명 | 라인 |
|------|------|------|
| `backend/handlers/memory.py` | 메모리 CRUD | 198줄 |
| `backend/handlers/chat.py` | 프롬프트 조립 | 815줄 |
| `backend/handlers/session.py` | 세션/요약 관리 | 520줄 |
| `backend/prompts/analysis.py` | 추출 프롬프트 | 97줄 |
| `backend/config.py` | 설정 상수 | 38줄 |

### 메모리 관련 API

| 액션 | 핸들러 | 설명 |
|------|--------|------|
| `save_user_memory` | `handle_save_user_memory` | 메모리 저장 |
| `get_user_memory` | `handle_get_user_memory` | 메모리 조회 |
| `extract_user_info` | `handle_extract_user_info` | AI 추출 |
| `end_session` | `handle_end_session` | 자동 추출 트리거 |

---

## 9. 참고: AWS 클라이언트 구조

### `utils/aws_clients.py`

```python
# 지연 로딩 패턴
_clients = {}

def get_bedrock():
    if 'bedrock' not in _clients:
        _clients['bedrock'] = boto3.client(
            'bedrock-runtime',
            region_name='us-east-1'
        )
    return _clients['bedrock']

def get_dynamodb_table():
    if 'table' not in _clients:
        dynamodb = boto3.resource('dynamodb', region_name='us-east-1')
        _clients['table'] = dynamodb.Table('eng-learning-conversations')
    return _clients['table']

# 추가 클라이언트
def get_polly(): ...
def get_transcribe(): ...
def get_translate(): ...
def get_s3(): ...
def get_secretsmanager(): ...
def get_anthropic_client(): ...  # Direct API (Claude Sonnet 4)
```

---

## 관련 문서

- [02-features/2026-02-13_PERSONALIZATION_PIPELINE.md](../02-features/2026-02-13_PERSONALIZATION_PIPELINE.md) - 개인화 파이프라인
- [02-features/2026-02-13_AI_CONVERSATION_SPEC.md](../02-features/2026-02-13_AI_CONVERSATION_SPEC.md) - AI 대화 기획서
