# Phase 21: AWS AgentCore Memory 통합

**기간**: 2026-02-13
**상태**: ✅ 완료
**영향**: DynamoDB 기반 메모리 → AWS Bedrock AgentCore Memory로 마이그레이션

---

## 목표

1. 기존 DynamoDB 기반 사용자 메모리 시스템을 AWS Bedrock AgentCore Memory로 대체
2. 세션 간 대화 내용 기억 및 개인화된 대화 제공
3. 자동 메모리 전략 (요약, 선호도 학습, 사실 추출) 활용

---

## AgentCore Memory란?

AWS Bedrock AgentCore Memory는 AI 에이전트를 위한 관리형 메모리 서비스입니다:

- **자동 정보 추출**: 대화에서 사용자 정보, 선호도 자동 추출
- **시맨틱 검색**: 자연어 쿼리로 관련 메모리 검색
- **메모리 전략**: 요약, 선호도 학습, 사실 추출 등 자동화

---

## 구현 내용

### 1. 새로운 파일 생성

#### `backend/utils/agentcore_memory.py` (390줄)

```python
"""
AgentCore Memory 클라이언트
AWS Bedrock AgentCore Memory API 래퍼
"""
import boto3
from config import AWS_REGION

MEMORY_NAME = 'ai_english_call_memory'
EVENT_EXPIRY_DAYS = 90

def get_or_create_memory():
    """메모리 리소스 조회 또는 생성"""
    # 기존 메모리 조회
    response = control.list_memories(maxResults=50)
    memories = response.get('memories', [])

    for memory in memories:
        mem_id = memory.get('id', '')
        if mem_id.startswith(MEMORY_NAME):
            return mem_id

    # 새 메모리 생성 (3가지 전략 적용)
    response = control.create_memory(
        name=MEMORY_NAME,
        memoryStrategies=[
            {'summaryMemoryStrategy': {...}},        # 세션 요약
            {'userPreferenceMemoryStrategy': {...}}, # 선호도 학습
            {'semanticMemoryStrategy': {...}}        # 사실 추출
        ]
    )
    return response['memory']['id']

def save_conversation_event(user_id, session_id, messages):
    """대화 이벤트 저장 - 세션 종료 시 호출"""
    # 메시지를 AgentCore 포맷으로 변환
    payload = [
        {'conversational': {'role': 'USER'|'ASSISTANT', 'content': {...}}}
    ]
    response = data_client.create_event(...)
    return response['event']['eventId']

def get_user_memories(user_id, query=None, namespace_type='all'):
    """사용자 메모리 조회 - 시맨틱 검색 지원"""
    return data_client.retrieve_memory_records(...)

def get_memory_prompt_context(user_id):
    """대화용 메모리 컨텍스트 생성"""
    # preferences, facts, summaries 조회 후 프롬프트 문자열 생성
    return formatted_memory_context
```

### 2. 기존 파일 수정

#### `backend/handlers/chat.py`

```python
# Before: DynamoDB 기반 메모리
user_memory_prompt = _get_user_memory_prompt(user_id)
session_history_prompt = _get_session_history_prompt(user_id)

# After: AgentCore Memory
from utils.agentcore_memory import get_memory_prompt_context
agentcore_memory_prompt = get_memory_prompt_context(user_id)
```

#### `backend/handlers/session.py`

```python
# handle_end_session()에 추가
from utils.agentcore_memory import save_conversation_event

messages = body.get('messages', [])
if messages and len(messages) >= 2:
    event_id = save_conversation_event(
        user_id=device_id,
        session_id=session_id,
        messages=messages
    )
    agentcore_saved = True if event_id else False

return success_response({
    'success': True,
    'agentcoreSaved': agentcore_saved,  # 새 필드 추가
    ...
})
```

#### `backend/handlers/__init__.py`

```python
# 기존 memory 핸들러 비활성화
# from .memory import handle_save_user_memory, handle_get_user_memory, handle_extract_user_info
# 'save_user_memory': handle_save_user_memory,
# 'get_user_memory': handle_get_user_memory,
# 'extract_user_info': handle_extract_user_info,
```

### 3. 삭제된 파일

| 파일 | 설명 |
|------|------|
| `backend/handlers/memory.py` | DynamoDB 기반 메모리 핸들러 (198줄) |

### 4. IAM 정책 추가

```json
{
    "Version": "2012-10-17",
    "Statement": [{
        "Sid": "AgentCoreMemoryAccess",
        "Effect": "Allow",
        "Action": [
            "bedrock-agentcore:CreateMemory",
            "bedrock-agentcore:GetMemory",
            "bedrock-agentcore:ListMemories",
            "bedrock-agentcore:DeleteMemory",
            "bedrock-agentcore:CreateEvent",
            "bedrock-agentcore:GetEvent",
            "bedrock-agentcore:ListEvents",
            "bedrock-agentcore:RetrieveMemoryRecords",
            "bedrock-agentcore:GetMemoryRecord",
            "bedrock-agentcore:ListMemoryRecords",
            "bedrock-agentcore:DeleteMemoryRecord"
        ],
        "Resource": "*"
    }]
}
```

---

## 메모리 전략 (Memory Strategies)

### 1. SessionSummarizer
- **네임스페이스**: `/summaries/{actorId}/{sessionId}/`
- **역할**: 각 세션의 대화 내용을 자동 요약
- **활용**: 이전 대화 주제 참조

### 2. PreferenceLearner
- **네임스페이스**: `/preferences/{actorId}/`
- **역할**: 사용자 선호도 (학습 스타일, 관심 주제 등) 학습
- **활용**: 개인화된 대화 스타일 적용

### 3. FactExtractor
- **네임스페이스**: `/facts/{actorId}/`
- **역할**: 사용자 정보 (이름, 직업, 취미 등) 추출
- **활용**: 대화 중 자연스럽게 언급

---

## 데이터 흐름

```
┌─────────────────────────────────────────────────────────────────┐
│                        Session Flow                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. 세션 시작 (start_session)                                    │
│     └─→ get_memory_prompt_context(user_id)                      │
│         └─→ AgentCore retrieve_memory_records()                 │
│             ├─→ /preferences/{actorId}/ (선호도)                │
│             ├─→ /facts/{actorId}/ (사실)                        │
│             └─→ /summaries/{actorId}/ (요약)                    │
│                                                                  │
│  2. 대화 진행 (chat)                                             │
│     └─→ 메모리 컨텍스트가 시스템 프롬프트에 포함됨               │
│         "IMPORTANT - You remember these facts..."                │
│                                                                  │
│  3. 세션 종료 (end_session)                                      │
│     └─→ save_conversation_event(user_id, session_id, messages)  │
│         └─→ AgentCore create_event()                            │
│             └─→ 자동으로 메모리 전략 실행                        │
│                 ├─→ 세션 요약 생성                               │
│                 ├─→ 선호도 업데이트                              │
│                 └─→ 새로운 사실 추출                             │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 해결한 이슈들

### 1. Memory Name Validation Error

**문제**: `ai-english-call-memory` 이름에 하이픈 사용 불가

**에러**:
```
ValidationException: Value at 'name' failed to satisfy constraint:
Member must satisfy regular expression pattern: [a-zA-Z][a-zA-Z0-9_]{0,47}
```

**해결**: `ai_english_call_memory` (언더스코어 사용)

### 2. IAM Permission Error

**문제**: Lambda 역할에 AgentCore 권한 없음

**에러**:
```
AccessDeniedException: User is not authorized to perform:
bedrock-agentcore:ListMemories
```

**해결**: `AgentCoreMemoryAccess` IAM 정책 생성 및 Lambda 역할에 연결

### 3. API Response Format Mismatch

**문제**: boto3 응답 키가 문서와 다름

| API | 예상 키 | 실제 키 |
|-----|---------|---------|
| list_memories | memorySummaries | memories |
| create_event 응답 | eventId | event.eventId |

**해결**: 두 가지 키 모두 체크하도록 코드 수정

---

## 테스트 결과

### API 응답

```json
// end_session 응답
{
    "success": true,
    "agentcoreSaved": true,
    "summaryGenerated": true,
    "quizGenerated": false
}

// chat 응답 (메모리 활용)
{
    "message": "Great, let's get started! So David, I remember you mentioned you're a data scientist at Google. What's the most interesting project you've been working on there recently?",
    "role": "assistant"
}
```

### CloudWatch 로그

```
[AgentCore] Found 1 memories in list
[AgentCore] Found existing memory: ai_english_call_memory-MQXAiUFs95
[AgentCore] Saved event 0000001770970765000#23991da6 for user test-age... (4 turns)
[AgentCore] Retrieved 2 memories for user test-age... (preferences)
[AgentCore] Retrieved 4 memories for user test-age... (facts)
[AgentCore] Retrieved 2 memories for user test-age... (summaries)
```

---

## 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `backend/utils/agentcore_memory.py` | 신규 | AgentCore Memory 클라이언트 (390줄) |
| `backend/handlers/chat.py` | 수정 | 메모리 조회 함수 교체 |
| `backend/handlers/session.py` | 수정 | 세션 종료 시 이벤트 저장 추가 |
| `backend/handlers/__init__.py` | 수정 | memory 핸들러 비활성화 |
| `backend/handlers/memory.py` | 삭제 | DynamoDB 기반 핸들러 제거 |
| `backend/prompts/analysis.py` | 수정 | USER_INFO_EXTRACTION_PROMPT 제거 |

---

## Before vs After

| 항목 | Before (DynamoDB) | After (AgentCore) |
|------|-------------------|-------------------|
| 메모리 저장소 | DynamoDB | AgentCore Memory |
| 정보 추출 | 수동 (LLM 호출) | 자동 (전략 기반) |
| 세션 요약 | 수동 생성 | 자동 생성 |
| 선호도 학습 | 미지원 | 자동 학습 |
| 시맨틱 검색 | 미지원 | 지원 |
| 네임스페이스 | 없음 | 계층적 구조 |
| 코드 복잡도 | 높음 (198줄 핸들러) | 낮음 (자동화) |

---

## AWS 리소스

| 리소스 | 값 |
|--------|-----|
| Memory ID | `ai_english_call_memory-MQXAiUFs95` |
| Region | us-east-1 |
| IAM Policy | AgentCoreMemoryAccess |
| Lambda Role | eng-learning-lambda-role |

---

## 다음 단계

- [ ] 메모리 삭제 API 연동 (사용자 데이터 삭제 요청 시)
- [ ] 메모리 통계 대시보드
- [ ] 장기 메모리 보관 정책 설정

---

## 참고 문서

- [AWS Bedrock AgentCore Memory API](https://docs.aws.amazon.com/bedrock/latest/userguide/agents-memory.html)
- `docs/03-infrastructure/2026-02-13_AGENTCORE_IMPLEMENTATION.md`
- `docs/02-features/2026-02-13_PERSONALIZATION_PIPELINE.md`

---

Copyright 2026 Ringle AI English Learning Project.
