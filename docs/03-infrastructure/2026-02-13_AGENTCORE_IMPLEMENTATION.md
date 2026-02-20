# AgentCore Memory 구현 완료

> 작성일: 2026-02-13
> 상태: **구현 완료**

AWS Bedrock AgentCore Memory 통합 구현 내용 정리

---

## 1. 구현 요약

### 1.1 변경 사항

| 항목 | 변경 내용 |
|------|-----------|
| 메모리 저장소 | DynamoDB → AgentCore Memory |
| 메모리 추출 | 수동 AI 호출 → AgentCore 자동 추출 |
| 메모리 조회 | DynamoDB 쿼리 → AgentCore 시맨틱 검색 |
| 세션 요약 | DynamoDB 저장 → AgentCore + DynamoDB (백업) |

### 1.2 AgentCore Memory 설정

```
Memory Name: ai-english-call-memory
Region: us-east-1
Event Expiry: 90일

Strategies:
├── SessionSummarizer: /summaries/{actorId}/{sessionId}/
├── PreferenceLearner: /preferences/{actorId}/
└── FactExtractor: /facts/{actorId}/
```

---

## 2. 코드 변경 상세

### 2.1 새로 생성된 파일

#### `utils/agentcore_memory.py`

AgentCore Memory API 래퍼 모듈

```python
# 주요 함수
get_or_create_memory()       # 메모리 리소스 생성/조회
save_conversation_event()    # 대화 이벤트 저장
get_user_memories()          # 사용자 메모리 조회
get_recent_events()          # 최근 이벤트 조회
get_memory_prompt_context()  # 대화용 메모리 컨텍스트 생성
delete_user_memories()       # 사용자 메모리 삭제 (테스트용)
```

**핵심 함수: `get_memory_prompt_context()`**
```python
def get_memory_prompt_context(user_id: str):
    """대화용 메모리 컨텍스트 생성"""
    # 1. 사용자 선호도 조회 (/preferences/{actorId}/)
    preferences = get_user_memories(user_id, namespace_type='preferences')

    # 2. 사용자 정보/사실 조회 (/facts/{actorId}/)
    facts = get_user_memories(user_id, namespace_type='facts')

    # 3. 최근 세션 요약 조회 (/summaries/{actorId}/)
    summaries = get_user_memories(user_id, namespace_type='summaries')

    # 프롬프트 컨텍스트 구성
    return formatted_prompt
```

### 2.2 수정된 파일

#### `handlers/chat.py`

| Before | After |
|--------|-------|
| `_get_user_memory_prompt(user_id)` | `get_memory_prompt_context(user_id)` |
| `_get_session_history_prompt(user_id)` | (AgentCore가 통합 처리) |
| DynamoDB 직접 쿼리 | AgentCore API 호출 |

**변경된 import:**
```python
# 추가
from utils.agentcore_memory import get_memory_prompt_context
```

**변경된 handle_chat():**
```python
def handle_chat(body):
    # ...

    # Before: 두 개의 함수 호출
    # user_memory_prompt = _get_user_memory_prompt(user_id)
    # session_history_prompt = _get_session_history_prompt(user_id)

    # After: AgentCore 통합 호출
    agentcore_memory_prompt = get_memory_prompt_context(user_id)

    # 시스템 프롬프트 조립
    system = SYSTEM_PROMPT.format(...) + tutor_personality_prompt + agentcore_memory_prompt + ...
```

#### `handlers/session.py`

| Before | After |
|--------|-------|
| `handle_extract_user_info()` 호출 | `save_conversation_event()` 호출 |
| 수동 메모리 추출 | AgentCore 자동 추출 |

**변경된 import:**
```python
# 추가
from utils.agentcore_memory import save_conversation_event
```

**변경된 handle_end_session():**
```python
def handle_end_session(body):
    # ...

    # AgentCore Memory에 대화 이벤트 저장
    messages = body.get('messages', [])
    if messages and len(messages) >= 2:
        event_id = save_conversation_event(
            user_id=device_id,
            session_id=session_id,
            messages=messages
        )

    # DynamoDB 요약 저장은 백업용으로 유지
    # ...

    return success_response({
        'success': True,
        'endedAt': now,
        'agentcoreSaved': agentcore_saved,  # 추가
        'summaryGenerated': summary_generated,
        'quizGenerated': quiz_generated
    })
```

### 2.3 삭제된 파일/코드

#### 삭제된 파일
- `handlers/memory.py` (198줄)

#### 삭제된 함수 (`handlers/chat.py`)
- `_get_user_memory_prompt()` (44줄)
- `_get_session_history_prompt()` (46줄)

#### 삭제된 프롬프트 (`prompts/analysis.py`)
- `USER_INFO_EXTRACTION_PROMPT` (26줄)

#### 삭제된 API (`handlers/__init__.py`)
- `save_user_memory`
- `get_user_memory`
- `extract_user_info`

---

## 3. 데이터 흐름

### 3.1 대화 시 메모리 조회

```
handle_chat()
    │
    └── get_memory_prompt_context(user_id)
            │
            ├── get_user_memories(user_id, 'preferences')
            │       └── retrieve_memory_records(/preferences/{userId}/)
            │
            ├── get_user_memories(user_id, 'facts')
            │       └── retrieve_memory_records(/facts/{userId}/)
            │
            └── get_user_memories(user_id, 'summaries')
                    └── retrieve_memory_records(/summaries/{userId}/)
            │
            ▼
    Memory Context → System Prompt → Claude API
```

### 3.2 세션 종료 시 메모리 저장

```
handle_end_session()
    │
    ├── save_conversation_event(user_id, session_id, messages)
    │       │
    │       └── create_event()
    │               │
    │               └── AgentCore 자동 처리:
    │                   ├── SessionSummarizer → /summaries/
    │                   ├── PreferenceLearner → /preferences/
    │                   └── FactExtractor → /facts/
    │
    └── save_session_summary() (DynamoDB 백업)
```

---

## 4. AWS 리소스

### 4.1 필요한 boto3 클라이언트

```python
# Control Plane (메모리 리소스 관리)
boto3.client('bedrock-agentcore-control', region_name='us-east-1')

# Data Plane (이벤트/메모리 조작)
boto3.client('bedrock-agentcore', region_name='us-east-1')
```

### 4.2 필요한 IAM 권한

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "bedrock-agentcore:CreateMemory",
                "bedrock-agentcore:GetMemory",
                "bedrock-agentcore:ListMemories",
                "bedrock-agentcore:CreateEvent",
                "bedrock-agentcore:ListEvents",
                "bedrock-agentcore:RetrieveMemoryRecords",
                "bedrock-agentcore:DeleteMemoryRecord"
            ],
            "Resource": "*"
        }
    ]
}
```

---

## 5. 메모리 전략 상세

### 5.1 SessionSummarizer

- **목적**: 세션 종료 시 대화 요약 생성
- **네임스페이스**: `/summaries/{actorId}/{sessionId}/`
- **저장 내용**: 대화 주제, 배운 표현, 핵심 포인트

### 5.2 PreferenceLearner

- **목적**: 사용자 선호도 학습
- **네임스페이스**: `/preferences/{actorId}/`
- **저장 내용**:
  - 선호하는 튜터 스타일
  - 선호하는 난이도
  - 관심 있는 토픽
  - 학습 목표

### 5.3 FactExtractor (Semantic)

- **목적**: 사용자 정보/사실 추출
- **네임스페이스**: `/facts/{actorId}/`
- **저장 내용**:
  - 이름, 직업, 회사
  - 취미, 관심사
  - 가족, 거주지
  - 최근 이벤트

---

## 6. 테스트 시나리오

### 6.1 새 사용자 첫 대화

```python
# 1. 대화 시작
response = handle_chat({
    'userId': 'new-user-123',
    'messages': [{'role': 'user', 'content': 'Hello!'}],
    'settings': {}
})
# Expected: 메모리 없이 기본 응답

# 2. 세션 종료
response = handle_end_session({
    'userId': 'new-user-123',
    'sessionId': 'session-1',
    'messages': [
        {'role': 'user', 'content': "Hi, I'm John and I work at Google."},
        {'role': 'assistant', 'content': "Nice to meet you, John! ..."}
    ]
})
# Expected: agentcoreSaved: true
```

### 6.2 재방문 사용자

```python
# 다음 대화 시 메모리 자동 로드
response = handle_chat({
    'userId': 'new-user-123',
    'messages': [{'role': 'user', 'content': 'Hello again!'}],
    'settings': {}
})
# Expected: 시스템 프롬프트에 "Name: John", "Company: Google" 포함
```

### 6.3 메모리 검증

```python
from utils.agentcore_memory import get_user_memories

# 저장된 정보 확인
facts = get_user_memories('new-user-123', namespace_type='facts')
# Expected: [{'content': "User's name is John"}, {'content': "User works at Google"}]
```

---

## 7. 기존 데이터 처리

### 7.1 삭제할 DynamoDB 키 패턴

```
❌ USER#{userId} + MEMORY       → 삭제 (AgentCore로 대체)
❌ USER#{userId} + SUMMARY#...  → 점진적 삭제 (AgentCore로 대체)
```

### 7.2 유지할 DynamoDB 키 패턴

```
✓ USER#{userId} + SETTINGS     → 유지 (앱 설정)
✓ USER#{userId} + PET          → 유지 (펫 정보)
✓ DEVICE#{deviceId} + SESSION# → 유지 (세션 로그)
```

---

## 8. 롤백 방법

문제 발생 시 롤백:

1. `utils/agentcore_memory.py`의 함수들에서 예외 시 빈 문자열 반환 (현재 구현됨)
2. `handlers/session.py`에서 DynamoDB 백업 저장 유지 (현재 구현됨)
3. 필요 시 `handlers/memory.py` 복원 및 `handlers/__init__.py` 원복

---

## 9. 파일 변경 요약

| 파일 | 변경 유형 | 라인 수 |
|------|----------|---------|
| `utils/agentcore_memory.py` | 신규 | +280 |
| `handlers/chat.py` | 수정 | -90 |
| `handlers/session.py` | 수정 | +15 |
| `handlers/__init__.py` | 수정 | ±5 |
| `handlers/memory.py` | 삭제 | -198 |
| `prompts/analysis.py` | 수정 | -26 |
| **총합** | | -14 |

---

## 10. 관련 문서

- [2026-02-13_CURRENT_ARCHITECTURE.md](./2026-02-13_CURRENT_ARCHITECTURE.md) - 기존 아키텍처
- [2026-02-13_AGENTCORE_MIGRATION_PLAN.md](./2026-02-13_AGENTCORE_MIGRATION_PLAN.md) - 마이그레이션 계획
- [AWS AgentCore Memory 문서](https://docs.aws.amazon.com/bedrock/latest/userguide/agents-memory.html)

---

## 11. 참고: AWS SDK 사용 예시

```python
import boto3

# Control Plane
control = boto3.client('bedrock-agentcore-control', region_name='us-east-1')

# 메모리 생성
response = control.create_memory(
    name='ai-english-call-memory',
    memoryStrategies=[
        {'summaryMemoryStrategy': {'name': 'SessionSummarizer', 'namespaces': ['/summaries/{actorId}/{sessionId}/']}},
        {'userPreferenceMemoryStrategy': {'name': 'PreferenceLearner', 'namespaces': ['/preferences/{actorId}/']}},
        {'semanticMemoryStrategy': {'name': 'FactExtractor', 'namespaces': ['/facts/{actorId}/']}}
    ]
)

# Data Plane
data = boto3.client('bedrock-agentcore', region_name='us-east-1')

# 대화 이벤트 저장
data.create_event(
    memoryId='memory-id',
    actorId='user-123',
    sessionId='session-1',
    eventTimestamp=datetime.now(),
    payload=[
        {'conversational': {'role': 'USER', 'content': {'text': 'Hello'}}},
        {'conversational': {'role': 'ASSISTANT', 'content': {'text': 'Hi there!'}}}
    ]
)

# 메모리 조회
response = data.retrieve_memory_records(
    memoryId='memory-id',
    namespace='/facts/user-123/',
    searchCriteria={'searchQuery': 'user information'}
)
```
