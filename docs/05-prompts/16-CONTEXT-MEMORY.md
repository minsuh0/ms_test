# 16. 컨텍스트 - 사용자 메모리

> **프롬프트명**: 사용자 메모리 컨텍스트 (동적 생성)
> **소스 파일**: `backend/handlers/chat.py`
> **사용 위치**: `_get_user_memory_prompt()`

---

## 용도

이전 대화에서 추출한 사용자 정보를 현재 대화에 컨텍스트로 제공.
AI가 사용자의 이름, 직업, 취미 등을 기억하고 자연스럽게 언급.

---

## 동적 생성 로직

```python
def _get_user_memory_prompt(user_id):
    # DynamoDB에서 사용자 메모리 조회
    response = table.get_item(
        Key={'PK': f'USER#{user_id}', 'SK': 'MEMORY'}
    )
    memory = response.get('Item', {}).get('memory', {})

    # 메모리 항목별로 프롬프트 생성
    memory_parts = []
    if memory.get('name'):
        memory_parts.append(f"- Name: {memory['name']}")
    if memory.get('job'):
        memory_parts.append(f"- Job: {memory['job']}")
    # ... 기타 항목

    return f"""
IMPORTANT - You remember these facts about this user from previous conversations:
{chr(10).join(memory_parts)}

Use this information naturally in conversation...
"""
```

---

## 프롬프트 템플릿

```
IMPORTANT - You remember these facts about this user from previous conversations:
- Name: {name}
- Job: {job}
- Company: {company}
- Hobbies: {hobbies}
- Location: {location}
- Family: {family}
- Recent events: {recent_events}
- Goals: {goals}
- Preferences: {preferences}

Use this information naturally in conversation. For example, ask follow-up questions about their job, reference their hobbies, or ask about recent events they mentioned. This makes the conversation more personal and engaging.
```

---

## 메모리 필드

| 필드 | 설명 | 활용 예시 |
|------|------|----------|
| `name` | 이름 | "How's your day going, John?" |
| `job` | 직업 | "How's work at the office?" |
| `company` | 회사 | "Any news from Samsung?" |
| `hobbies` | 취미 (최대 5개) | "Have you played guitar lately?" |
| `location` | 위치 | "How's the weather in Seoul?" |
| `family` | 가족 | "How are the kids?" |
| `recent_events` | 최근 일 (최대 3개) | "How did your presentation go?" |
| `goals` | 목표 (최대 3개) | "Making progress on your TOEIC prep?" |
| `preferences` | 선호도 (최대 3개) | 대화 스타일 반영 |

---

## 활용 가이드

### DO (해야 할 것)
```
✅ "So John, how's your job at Samsung going?"
✅ "You mentioned you like hiking - any trips planned?"
✅ "How did that presentation you were preparing for go?"
```

### DON'T (하지 말 것)
```
❌ "I remember your name is John and you work at Samsung and..."
   (모든 정보 나열)
❌ 매 대화마다 이름 반복 호출
❌ 관련 없는 상황에서 정보 언급
```

---

## 제한 사항

| 필드 | 최대 개수 |
|------|----------|
| hobbies | 5개 |
| recent_events | 3개 |
| goals | 3개 |
| preferences | 3개 |

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 이름을 자연스럽게 호칭하는가? | ☐ |
| 2 | 직업/회사 관련 후속 질문하는가? | ☐ |
| 3 | 취미를 대화에 반영하는가? | ☐ |
| 4 | 최근 일에 대해 물어보는가? | ☐ |
| 5 | 모든 정보를 나열하지 않는가? | ☐ |
| 6 | 자연스럽게 언급하는가? | ☐ |
