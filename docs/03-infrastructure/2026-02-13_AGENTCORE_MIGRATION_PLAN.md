# AgentCore Memory 마이그레이션 계획

> 최종 수정일: 2026-02-13
> 상태: **계획 단계**

현재 DynamoDB 기반 메모리 시스템에서 AgentCore Memory로의 마이그레이션 전략

---

## 1. 마이그레이션 개요

### 1.1 목표

현재 단순 키-값 기반 메모리를 **AgentCore Memory**로 전환하여:

- 자동 컨텍스트 학습
- 시맨틱 검색
- 관계형 메모리 구조
- 시간 기반 중요도 관리

### 1.2 영향 범위

```
┌─────────────────────────────────────────────────────────────┐
│                    마이그레이션 범위                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 변경 대상 (High Impact)                             │   │
│  │                                                     │   │
│  │  • handlers/memory.py (전체)                        │   │
│  │  • handlers/chat.py (_get_user_memory_prompt)       │   │
│  │  • handlers/chat.py (_get_session_history_prompt)   │   │
│  │  • handlers/session.py (extract_user_info 호출부)   │   │
│  │  • prompts/analysis.py (USER_INFO_EXTRACTION)       │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 영향 없음 (No Change)                               │   │
│  │                                                     │   │
│  │  • handlers/tts_stt.py                              │   │
│  │  • handlers/settings.py                             │   │
│  │  • handlers/pet.py                                  │   │
│  │  • handlers/tutor.py                                │   │
│  │  • handlers/scenario.py                             │   │
│  │  • handlers/schedule.py                             │   │
│  │  • handlers/usage.py                                │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. 현재 구현 vs AgentCore 비교

### 2.1 기능 비교

| 기능 | 현재 (DynamoDB) | AgentCore Memory |
|------|-----------------|------------------|
| 저장 형식 | JSON 키-값 | 시맨틱 메모리 |
| 검색 | PK/SK 기반 | 벡터 유사도 검색 |
| 자동 추출 | 명시적 API 호출 필요 | 대화 중 자동 |
| 중복 처리 | 단순 병합 | 시맨틱 중복 제거 |
| 시간 인식 | TTL만 | 시간 기반 중요도 |
| 관계성 | 없음 | 지식 그래프 |
| 컨텍스트 윈도우 | 수동 프롬프트 조립 | 자동 컨텍스트 관리 |

### 2.2 현재 메모리 스키마

```json
{
  "name": "string",
  "job": "string",
  "company": "string",
  "hobbies": ["string"],
  "location": "string",
  "family": "string",
  "goals": ["string"],
  "recent_events": ["string"],
  "preferences": ["string"],
  "education": "string",
  "other": ["string"]
}
```

### 2.3 AgentCore로 변환 예시

```python
# 현재: 고정 스키마
memory = {
    "name": "John",
    "job": "Software Engineer",
    "company": "Google"
}

# AgentCore: 시맨틱 메모리
agent_memory.add_facts([
    "User's name is John",
    "User works as a Software Engineer",
    "User works at Google",
    "User mentioned working at Google on 2026-02-13"
])
```

---

## 3. 마이그레이션 전략

### 3.1 단계별 계획

```
Phase 1: 준비 (현재)
    │
    ├── AgentCore 환경 설정
    ├── 테스트 계정 생성
    └── 문서화 (이 문서)

Phase 2: 병렬 운영
    │
    ├── AgentCore 클라이언트 추가
    ├── 기존 메모리 → AgentCore 동기화
    └── 읽기는 AgentCore, 쓰기는 양쪽

Phase 3: 전환
    │
    ├── AgentCore 단독 운영
    ├── 기존 DynamoDB MEMORY 데이터 마이그레이션
    └── 기존 코드 제거

Phase 4: 최적화
    │
    ├── 자동 추출 고도화
    ├── 관계형 메모리 활용
    └── 시맨틱 검색 활용
```

### 3.2 Phase 2 상세: 병렬 운영

#### 새 파일 구조

```
backend/
├── handlers/
│   ├── memory.py              # 기존 (유지)
│   └── memory_agentcore.py    # 신규 (AgentCore 래퍼)
├── utils/
│   ├── aws_clients.py         # 기존
│   └── agentcore_client.py    # 신규 (AgentCore 클라이언트)
```

#### `utils/agentcore_client.py` (예상)

```python
"""
AgentCore Memory 클라이언트
"""
from anthropic import AgentCore  # 가정

_client = None

def get_agentcore():
    global _client
    if _client is None:
        _client = AgentCore(
            api_key=get_agentcore_api_key(),
            memory_config={
                'auto_extract': True,
                'semantic_dedup': True,
                'time_decay': True
            }
        )
    return _client

def get_user_memory(user_id: str):
    """사용자 메모리 조회 (AgentCore)"""
    return get_agentcore().memory.get(
        user_id=user_id,
        query="user information and preferences",
        limit=20
    )

def add_memory(user_id: str, content: str, metadata: dict = None):
    """메모리 추가"""
    return get_agentcore().memory.add(
        user_id=user_id,
        content=content,
        metadata=metadata
    )

def search_memory(user_id: str, query: str):
    """시맨틱 검색"""
    return get_agentcore().memory.search(
        user_id=user_id,
        query=query,
        threshold=0.7
    )
```

---

## 4. 코드 변경 상세

### 4.1 `handlers/memory.py` 변경

#### Before (현재)

```python
def handle_save_user_memory(body):
    user_id = body.get('userId')
    new_memory = body.get('memory', {})

    # DynamoDB에 저장
    table.put_item(Item={
        'PK': f'USER#{user_id}',
        'SK': 'MEMORY',
        'memory': merged_memory,
        ...
    })
```

#### After (Phase 2 - 병렬)

```python
def handle_save_user_memory(body):
    user_id = body.get('userId')
    new_memory = body.get('memory', {})

    # 1. 기존 DynamoDB 저장 (유지)
    table.put_item(Item={
        'PK': f'USER#{user_id}',
        'SK': 'MEMORY',
        'memory': merged_memory,
        ...
    })

    # 2. AgentCore 동기화 (추가)
    from utils.agentcore_client import add_memory
    for key, value in new_memory.items():
        if value:
            add_memory(
                user_id=user_id,
                content=f"User's {key}: {value}",
                metadata={'source': 'explicit', 'field': key}
            )
```

#### After (Phase 3 - 전환)

```python
def handle_save_user_memory(body):
    user_id = body.get('userId')
    new_memory = body.get('memory', {})

    # AgentCore만 사용
    from utils.agentcore_client import add_memory
    for key, value in new_memory.items():
        if value:
            add_memory(
                user_id=user_id,
                content=f"User's {key}: {value}",
                metadata={'source': 'explicit', 'field': key}
            )
```

### 4.2 `handlers/chat.py` 변경

#### Before (현재)

```python
def _get_user_memory_prompt(user_id):
    # DynamoDB에서 직접 조회
    response = get_dynamodb_table().get_item(
        Key={'PK': f'USER#{user_id}', 'SK': 'MEMORY'}
    )
    memory = response.get('Item', {}).get('memory', {})

    # 수동으로 프롬프트 조립
    memory_parts = []
    if memory.get('name'):
        memory_parts.append(f"- Name: {memory['name']}")
    if memory.get('job'):
        memory_parts.append(f"- Job: {memory['job']}")
    # ... 각 필드별 처리
```

#### After (AgentCore)

```python
def _get_user_memory_prompt(user_id):
    from utils.agentcore_client import get_user_memory

    # AgentCore가 자동으로 관련 메모리 선택
    memories = get_user_memory(user_id)

    if not memories:
        return ""

    # 자동 포맷팅
    memory_text = "\n".join([f"- {m['content']}" for m in memories])

    return f"""
IMPORTANT - You remember these facts about this user:
{memory_text}

Use this information naturally in conversation."""
```

### 4.3 `handlers/session.py` 변경

#### Before (현재)

```python
def handle_end_session(body):
    # ... 세션 종료 처리

    # 명시적 정보 추출 호출
    if len(messages) >= 6 and user_id:
        extract_body = {'userId': user_id, 'messages': messages}
        handle_extract_user_info(extract_body)
```

#### After (AgentCore)

```python
def handle_end_session(body):
    # ... 세션 종료 처리

    # AgentCore 자동 추출 (대화 전체 전달)
    if user_id:
        from utils.agentcore_client import process_conversation
        process_conversation(
            user_id=user_id,
            messages=messages,
            auto_extract=True  # AgentCore가 자동으로 정보 추출
        )
```

---

## 5. 데이터 마이그레이션

### 5.1 기존 데이터 마이그레이션 스크립트

```python
"""
scripts/migrate_memory_to_agentcore.py
기존 DynamoDB 메모리를 AgentCore로 마이그레이션
"""
import boto3
from utils.agentcore_client import add_memory

def migrate_all_users():
    dynamodb = boto3.resource('dynamodb')
    table = dynamodb.Table('eng-learning-conversations')

    # 모든 USER_MEMORY 스캔
    response = table.scan(
        FilterExpression='#type = :type',
        ExpressionAttributeNames={'#type': 'type'},
        ExpressionAttributeValues={':type': 'USER_MEMORY'}
    )

    for item in response.get('Items', []):
        user_id = item['userId']
        memory = item.get('memory', {})

        # AgentCore로 변환
        for key, value in memory.items():
            if value:
                if isinstance(value, list):
                    for v in value:
                        add_memory(
                            user_id=user_id,
                            content=f"User's {key}: {v}",
                            metadata={
                                'source': 'migration',
                                'field': key,
                                'migrated_at': get_now()
                            }
                        )
                else:
                    add_memory(
                        user_id=user_id,
                        content=f"User's {key}: {value}",
                        metadata={
                            'source': 'migration',
                            'field': key,
                            'migrated_at': get_now()
                        }
                    )

        print(f"Migrated user: {user_id[:8]}...")
```

### 5.2 검증 스크립트

```python
"""
scripts/validate_migration.py
마이그레이션 검증
"""
def validate_user(user_id):
    # 기존 데이터
    dynamo_memory = get_dynamodb_memory(user_id)

    # AgentCore 데이터
    agentcore_memories = get_agentcore_memory(user_id)

    # 비교
    dynamo_fields = set(dynamo_memory.keys())
    agentcore_fields = set(m['metadata']['field'] for m in agentcore_memories)

    missing = dynamo_fields - agentcore_fields
    if missing:
        print(f"Missing fields for {user_id}: {missing}")
        return False

    return True
```

---

## 6. API 호환성

### 6.1 기존 API 유지

| 액션 | 변경 여부 | 설명 |
|------|-----------|------|
| `save_user_memory` | 인터페이스 유지 | 내부 구현만 변경 |
| `get_user_memory` | 인터페이스 유지 | 반환 형식 동일 |
| `extract_user_info` | 폐기 가능 | AgentCore 자동 추출 |

### 6.2 프론트엔드 변경 불필요

```javascript
// 기존 코드 그대로 동작
const response = await fetch('/api', {
    method: 'POST',
    body: JSON.stringify({
        action: 'save_user_memory',
        userId: userId,
        memory: { name: 'John', job: 'Engineer' }
    })
});
```

---

## 7. 테스트 계획

### 7.1 단위 테스트

```python
# tests/test_agentcore_memory.py

def test_add_memory():
    """메모리 추가 테스트"""
    add_memory('test-user', "User's name is Test", {'field': 'name'})
    memories = get_user_memory('test-user')
    assert any('name is Test' in m['content'] for m in memories)

def test_search_memory():
    """시맨틱 검색 테스트"""
    add_memory('test-user', "User works at Google as engineer")
    results = search_memory('test-user', "what is the user's job?")
    assert len(results) > 0

def test_deduplication():
    """중복 제거 테스트"""
    add_memory('test-user', "User's name is John")
    add_memory('test-user', "The user is called John")  # 중복
    memories = get_user_memory('test-user')
    # AgentCore가 시맨틱 중복 제거
    name_memories = [m for m in memories if 'name' in m['content'].lower()]
    assert len(name_memories) == 1
```

### 7.2 통합 테스트

```python
def test_chat_with_agentcore_memory():
    """대화에서 AgentCore 메모리 활용 테스트"""
    # 1. 메모리 설정
    add_memory('test-user', "User's name is John")
    add_memory('test-user', "User works at Google")

    # 2. 대화 시작
    response = handle_chat({
        'userId': 'test-user',
        'messages': [{'role': 'user', 'content': 'Hello!'}],
        'settings': {}
    })

    # 3. 응답에 개인화 요소 포함 확인
    # (응답에 'John'이나 'Google' 언급 가능성)
    assert response['statusCode'] == 200
```

---

## 8. 롤백 계획

### 8.1 Phase 2에서 롤백

```python
# config.py
USE_AGENTCORE = False  # False로 변경하면 기존 방식으로 동작

# handlers/memory.py
if USE_AGENTCORE:
    from utils.agentcore_client import add_memory
    # AgentCore 사용
else:
    # 기존 DynamoDB 사용
```

### 8.2 데이터 복구

- DynamoDB 데이터는 Phase 3까지 유지
- AgentCore 문제 시 즉시 DynamoDB로 복귀 가능

---

## 9. 타임라인 (예상)

| Phase | 작업 | 예상 기간 |
|-------|------|----------|
| Phase 1 | 준비, 문서화 | 완료 |
| Phase 2 | 병렬 운영 구현 | - |
| Phase 2.5 | 테스트 및 검증 | - |
| Phase 3 | 전환 | - |
| Phase 4 | 최적화 | - |

> 주: 실제 타임라인은 AgentCore API 가용성과 팀 일정에 따라 결정

---

## 10. 체크리스트

### Phase 1 (준비)

- [x] 현재 아키텍처 문서화
- [x] 변경 범위 식별
- [x] 마이그레이션 계획 수립
- [ ] AgentCore API 문서 검토
- [ ] AgentCore 계정/키 발급

### Phase 2 (병렬 운영)

- [ ] `utils/agentcore_client.py` 구현
- [ ] `handlers/memory.py` 병렬 쓰기 추가
- [ ] `handlers/chat.py` AgentCore 읽기 옵션 추가
- [ ] 기능 플래그 추가 (`USE_AGENTCORE`)
- [ ] 단위 테스트 작성
- [ ] 통합 테스트 작성

### Phase 3 (전환)

- [ ] 데이터 마이그레이션 스크립트 실행
- [ ] 마이그레이션 검증
- [ ] DynamoDB 코드 제거
- [ ] `extract_user_info` 폐기

### Phase 4 (최적화)

- [ ] 자동 추출 튜닝
- [ ] 시맨틱 검색 활용 기능 추가
- [ ] 성능 모니터링

---

## 관련 문서

- [2026-02-13_CURRENT_ARCHITECTURE.md](./2026-02-13_CURRENT_ARCHITECTURE.md) - 현재 아키텍처
- [../02-features/2026-02-13_PERSONALIZATION_PIPELINE.md](../02-features/2026-02-13_PERSONALIZATION_PIPELINE.md) - 개인화 파이프라인

---

## 주의사항

1. **AgentCore API 확정 전**: 이 문서의 코드 예시는 가정 기반입니다
2. **점진적 전환**: 한 번에 전환하지 않고 단계별로 진행
3. **데이터 보존**: Phase 3까지 DynamoDB 데이터 유지
4. **호환성 유지**: 프론트엔드 변경 최소화
