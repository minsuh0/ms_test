"""
AgentCore Memory 클라이언트
AWS Bedrock AgentCore Memory API 래퍼
"""

import boto3
import time
from datetime import datetime, timezone, timedelta

from config import AWS_REGION

# AgentCore Memory 설정
MEMORY_NAME = 'ai_english_call_memory'  # 하이픈 불가, 언더스코어 사용
MEMORY_DESCRIPTION = 'AI English Call app memory for personalized learning'
EVENT_EXPIRY_DAYS = 90  # 원본 이벤트 보관 기간

# 지연 로딩을 위한 캐시
_clients = {}
_memory_id = None


def get_control_client():
    """AgentCore Control Plane 클라이언트 (메모리 리소스 관리)"""
    if 'control' not in _clients:
        _clients['control'] = boto3.client(
            'bedrock-agentcore-control',
            region_name=AWS_REGION
        )
    return _clients['control']


def get_data_client():
    """AgentCore Data Plane 클라이언트 (이벤트/메모리 조작)"""
    if 'data' not in _clients:
        _clients['data'] = boto3.client(
            'bedrock-agentcore',
            region_name=AWS_REGION
        )
    return _clients['data']


def get_or_create_memory():
    """메모리 리소스 조회 또는 생성"""
    global _memory_id

    if _memory_id:
        return _memory_id

    control = get_control_client()

    # 기존 메모리 조회
    try:
        response = control.list_memories(maxResults=50)
        # API 응답은 'memories' 또는 'memorySummaries' 키를 사용할 수 있음
        memories = response.get('memories', []) or response.get('memorySummaries', [])

        for memory in memories:
            mem_name = memory.get('name', '')
            mem_id = memory.get('memoryId') or memory.get('id', '')

            # ID가 MEMORY_NAME으로 시작하는지 체크 (ID 형식: {name}-{randomSuffix})
            # 또는 name 필드가 있으면 이름으로 체크
            if mem_id.startswith(MEMORY_NAME) or mem_name == MEMORY_NAME:
                _memory_id = mem_id
                print(f"[AgentCore] Found existing memory: {_memory_id}")
                return _memory_id
    except Exception as e:
        print(f"[AgentCore] List memories error: {str(e)}")

    # 새 메모리 생성
    try:
        response = control.create_memory(
            name=MEMORY_NAME,
            description=MEMORY_DESCRIPTION,
            eventExpiryDuration=EVENT_EXPIRY_DAYS,
            memoryStrategies=[
                # 세션 요약 전략
                {
                    'summaryMemoryStrategy': {
                        'name': 'SessionSummarizer',
                        'namespaces': ['/summaries/{actorId}/{sessionId}/']
                    }
                },
                # 사용자 선호도 학습 전략
                {
                    'userPreferenceMemoryStrategy': {
                        'name': 'PreferenceLearner',
                        'namespaces': ['/preferences/{actorId}/']
                    }
                },
                # 시맨틱 메모리 (사실/정보 추출)
                {
                    'semanticMemoryStrategy': {
                        'name': 'FactExtractor',
                        'namespaces': ['/facts/{actorId}/']
                    }
                }
            ]
        )

        _memory_id = response['memory']['id']
        print(f"[AgentCore] Created new memory: {_memory_id}")

        # ACTIVE 상태 대기 (최대 60초)
        for _ in range(12):
            status_response = control.get_memory(memoryId=_memory_id)
            status = status_response.get('memory', {}).get('status')
            if status == 'ACTIVE':
                print(f"[AgentCore] Memory is ACTIVE")
                return _memory_id
            elif status == 'FAILED':
                raise Exception(f"Memory creation FAILED")
            time.sleep(5)

        return _memory_id

    except Exception as e:
        error_str = str(e)
        print(f"[AgentCore] Create memory error: {error_str}")

        # "already exists" 에러 처리 - list_memories 다시 시도
        if 'already exists' in error_str:
            print("[AgentCore] Memory exists, retrying list_memories...")
            try:
                response = control.list_memories(maxResults=50)
                memories = response.get('memories', []) or response.get('memorySummaries', [])
                for memory in memories:
                    mem_name = memory.get('name', '')
                    mem_id = memory.get('memoryId') or memory.get('id', '')
                    if mem_id.startswith(MEMORY_NAME) or mem_name == MEMORY_NAME:
                        _memory_id = mem_id
                        print(f"[AgentCore] Found memory on retry: {_memory_id}")
                        return _memory_id
            except Exception as retry_err:
                print(f"[AgentCore] Retry list error: {str(retry_err)}")

        raise


def save_conversation_event(user_id: str, session_id: str, messages: list):
    """대화 이벤트 저장

    Args:
        user_id: 사용자 ID (actorId로 사용)
        session_id: 세션 ID
        messages: 대화 메시지 리스트 [{'role': 'user'|'assistant', 'content': '...'}]
    """
    try:
        memory_id = get_or_create_memory()
        data_client = get_data_client()

        # 메시지를 AgentCore 포맷으로 변환
        payload = []
        for msg in messages:
            role = msg.get('role', 'user')
            content = msg.get('content', '')

            if content:
                payload.append({
                    'conversational': {
                        'role': 'USER' if role == 'user' else 'ASSISTANT',
                        'content': {'text': content}
                    }
                })

        if not payload:
            print("[AgentCore] No messages to save")
            return None

        # 이벤트 생성
        kst = timezone(timedelta(hours=9))
        now = datetime.now(kst)

        response = data_client.create_event(
            memoryId=memory_id,
            actorId=user_id,
            sessionId=session_id,
            eventTimestamp=now,
            payload=payload
        )

        event_data = response.get('event', {})
        event_id = event_data.get('eventId') or event_data.get('id')
        print(f"[AgentCore] Saved event {event_id} for user {user_id[:8]}... ({len(payload)} turns)")
        return event_id

    except Exception as e:
        print(f"[AgentCore] Save event error: {str(e)}")
        return None


def get_user_memories(user_id: str, query: str = None, namespace_type: str = 'all'):
    """사용자 메모리 조회

    Args:
        user_id: 사용자 ID
        query: 시맨틱 검색 쿼리 (선택)
        namespace_type: 'preferences', 'facts', 'summaries', 'all'

    Returns:
        메모리 레코드 리스트
    """
    try:
        memory_id = get_or_create_memory()
        data_client = get_data_client()

        # 네임스페이스 결정
        if namespace_type == 'preferences':
            namespace = f'/preferences/{user_id}/'
        elif namespace_type == 'facts':
            namespace = f'/facts/{user_id}/'
        elif namespace_type == 'summaries':
            namespace = f'/summaries/{user_id}/'
        else:
            namespace = '/'  # 전체

        # 검색 조건
        search_criteria = {}
        if query:
            search_criteria['searchQuery'] = query

        response = data_client.retrieve_memory_records(
            memoryId=memory_id,
            namespace=namespace,
            searchCriteria=search_criteria if search_criteria else None
        )

        records = response.get('memoryRecordSummaries', [])
        print(f"[AgentCore] Retrieved {len(records)} memories for user {user_id[:8]}...")
        return records

    except Exception as e:
        print(f"[AgentCore] Get memories error: {str(e)}")
        return []


def get_recent_events(user_id: str, session_id: str = None, max_results: int = 20):
    """최근 대화 이벤트 조회

    Args:
        user_id: 사용자 ID
        session_id: 세션 ID (선택, 특정 세션만 조회)
        max_results: 최대 조회 수

    Returns:
        이벤트 리스트
    """
    try:
        memory_id = get_or_create_memory()
        data_client = get_data_client()

        params = {
            'memoryId': memory_id,
            'actorId': user_id,
            'maxResults': max_results
        }

        if session_id:
            params['sessionId'] = session_id

        response = data_client.list_events(**params)

        events = response.get('events', [])
        print(f"[AgentCore] Retrieved {len(events)} events for user {user_id[:8]}...")
        return events

    except Exception as e:
        print(f"[AgentCore] List events error: {str(e)}")
        return []


def get_memory_prompt_context(user_id: str):
    """대화용 메모리 컨텍스트 생성

    Args:
        user_id: 사용자 ID

    Returns:
        프롬프트에 추가할 메모리 컨텍스트 문자열
    """
    if not user_id:
        return ""

    try:
        # 1. 사용자 선호도 조회
        preferences = get_user_memories(
            user_id=user_id,
            query="user preferences and settings",
            namespace_type='preferences'
        )

        # 2. 사용자 정보/사실 조회
        facts = get_user_memories(
            user_id=user_id,
            query="user personal information, job, hobbies, interests",
            namespace_type='facts'
        )

        # 3. 최근 세션 요약 조회
        summaries = get_user_memories(
            user_id=user_id,
            query="recent conversation topics and learned expressions",
            namespace_type='summaries'
        )

        # 프롬프트 컨텍스트 구성
        context_parts = []

        # 사용자 정보
        if facts:
            fact_texts = [r.get('content', '') for r in facts[:5] if r.get('content')]
            if fact_texts:
                context_parts.append("USER INFORMATION:")
                for text in fact_texts:
                    context_parts.append(f"- {text}")

        # 사용자 선호도
        if preferences:
            pref_texts = [r.get('content', '') for r in preferences[:3] if r.get('content')]
            if pref_texts:
                context_parts.append("\nUSER PREFERENCES:")
                for text in pref_texts:
                    context_parts.append(f"- {text}")

        # 최근 대화 요약
        if summaries:
            summary_texts = [r.get('content', '') for r in summaries[:3] if r.get('content')]
            if summary_texts:
                context_parts.append("\nRECENT CONVERSATION HISTORY:")
                for text in summary_texts:
                    context_parts.append(f"- {text}")

        if not context_parts:
            return ""

        memory_text = '\n'.join(context_parts)

        return f"""

IMPORTANT - You remember these facts about this user from previous conversations:
{memory_text}

Use this information naturally in conversation. Reference their interests, ask follow-up questions about their job or recent events, and make the conversation more personal and engaging.
"""

    except Exception as e:
        print(f"[AgentCore] Get memory context error: {str(e)}")
        return ""


def delete_user_memories(user_id: str):
    """사용자 메모리 삭제 (테스트/초기화용)

    Args:
        user_id: 사용자 ID
    """
    try:
        memory_id = get_or_create_memory()
        data_client = get_data_client()

        # 모든 네임스페이스에서 삭제
        namespaces = [
            f'/preferences/{user_id}/',
            f'/facts/{user_id}/',
            f'/summaries/{user_id}/'
        ]

        deleted_count = 0
        for namespace in namespaces:
            try:
                response = data_client.retrieve_memory_records(
                    memoryId=memory_id,
                    namespace=namespace
                )

                records = response.get('memoryRecordSummaries', [])
                for record in records:
                    record_id = record.get('id')
                    if record_id:
                        data_client.delete_memory_record(
                            memoryId=memory_id,
                            memoryRecordId=record_id
                        )
                        deleted_count += 1

            except Exception as e:
                print(f"[AgentCore] Delete namespace {namespace} error: {str(e)}")

        print(f"[AgentCore] Deleted {deleted_count} memories for user {user_id[:8]}...")
        return deleted_count

    except Exception as e:
        print(f"[AgentCore] Delete memories error: {str(e)}")
        return 0
