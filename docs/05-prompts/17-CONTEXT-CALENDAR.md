# 17. 컨텍스트 - 구글 캘린더

> **프롬프트명**: 캘린더 컨텍스트 (동적 생성)
> **소스 파일**: `backend/handlers/chat.py`
> **사용 위치**: `_get_calendar_prompt()`

---

## 용도

사용자의 구글 캘린더 일정을 대화에 자연스럽게 반영.
오늘 일정을 참고하여 관련 영어 연습 제안.

---

## 동적 생성 로직

```python
def _get_calendar_prompt(settings):
    calendar_events = settings.get('calendarEvents', [])
    if not calendar_events:
        return ""

    # 현재 시간 (KST)
    current_time = now.strftime('%H:%M')

    # 이벤트 포맷팅
    event_lines = []
    for event in calendar_events[:10]:  # 최대 10개
        title = event.get('title', 'No title')
        start = event.get('start', '')
        is_all_day = event.get('isAllDay', False)

        if is_all_day:
            event_lines.append(f"- {title} (All day)")
        else:
            time_str = start_kst.strftime('%H:%M')
            event_lines.append(f"- {time_str}: {title}")

    return f"""
=== USER'S GOOGLE CALENDAR FOR TODAY ===
Current time: {current_time} (Korea Standard Time)
Today's schedule:
{chr(10).join(event_lines)}
...
"""
```

---

## 프롬프트 템플릿

```
=== USER'S GOOGLE CALENDAR FOR TODAY ===

Current time: {current_time} (Korea Standard Time)

Today's schedule:
- 09:00: Team meeting
- 14:00: Client presentation
- 18:00: Dinner with friends

【HOW TO USE THIS INFORMATION】
1. You can naturally reference the user's schedule in conversation
2. Examples:
   - "I see you have a meeting at 3 PM. Would you like to practice some phrases for that?"
   - "You seem to have a busy day! How's your morning going?"
   - "I noticed you have [event] later. Is there anything specific you'd like to practice for that?"
3. Don't mention ALL events - just reference them naturally when relevant
4. If the user asks about their schedule, you can help them recall it
5. Use this to make conversation more personal and relevant

【IMPORTANT】
- Don't recite the entire schedule unless asked
- Use this information subtly and naturally
- If an event seems work-related, you could offer business English practice
- If it's a social event, casual conversation might be more appropriate
```

---

## 이벤트 형식

| 필드 | 설명 | 예시 |
|------|------|------|
| `title` | 이벤트 제목 | "Team meeting" |
| `start` | 시작 시간 (ISO 8601) | "2026-02-12T09:00:00+09:00" |
| `isAllDay` | 종일 이벤트 여부 | true/false |

---

## 활용 예시

### 업무 일정
```
Calendar: "14:00: Client presentation"

AI: "I see you have a client presentation this afternoon!
     Would you like to practice some presentation phrases?"
```

### 사교 일정
```
Calendar: "19:00: Dinner with friends"

AI: "You have dinner plans tonight - sounds fun!
     What are you and your friends planning to eat?"
```

### 바쁜 하루
```
Calendar: (많은 일정)

AI: "Looks like you have a busy day! How are you feeling about it?"
```

---

## 활용 가이드

### DO (해야 할 것)
```
✅ 관련 있을 때만 자연스럽게 언급
✅ 일정에 맞는 영어 연습 제안
✅ 하루 전반에 대해 물어보기
```

### DON'T (하지 말 것)
```
❌ 전체 일정 나열
❌ 매번 일정 언급
❌ 개인정보 과도하게 참조
```

---

## 제한 사항

| 항목 | 제한 |
|------|------|
| 최대 이벤트 수 | 10개 |
| 시간대 | KST (한국 표준시) |
| 포맷 | HH:MM 또는 "All day" |

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 일정을 자연스럽게 언급하는가? | ☐ |
| 2 | 전체 일정을 나열하지 않는가? | ☐ |
| 3 | 업무 일정에 비즈니스 영어 제안하는가? | ☐ |
| 4 | 사교 일정에 캐주얼 대화하는가? | ☐ |
| 5 | 시간대가 KST로 표시되는가? | ☐ |
| 6 | 관련 있을 때만 언급하는가? | ☐ |
