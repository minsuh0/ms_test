# 07. 힌트 생성 프롬프트

> **프롬프트명**: 힌트 생성 프롬프트 (인라인)
> **소스 파일**: `backend/handlers/chat.py`
> **사용 위치**: `handle_generate_hints()`

---

## 용도

사용자가 대화 중 막혔을 때, 다음에 할 수 있는 응답 힌트 3개 생성.
난이도별로 다른 힌트 제공 (Easy/Intermediate/Advanced).

---

## 변수

| 변수명 | 설명 |
|--------|------|
| `{ai_message}` | AI 튜터가 방금 한 말 |
| `{conversation_context}` | 최근 4개 메시지 |
| `{level}` | 난이도 가이드 |

---

## 프롬프트 원문

```
You are helping a Korean English learner respond in conversation.

The AI tutor just said: "{ai_message}"

Recent conversation:
{conversation_context}

Generate exactly 3 natural response suggestions that the learner could say next.

Requirements:
- Difficulty level: {level}
- Each hint must be a COMPLETE, natural sentence
- Provide variety: one agreeing response, one sharing personal experience, one follow-up question
- Keep responses appropriate to the conversation topic
- Make hints feel natural, not scripted
- For Korean learners: avoid complex idioms at easy level

IMPORTANT: Return ONLY a valid JSON array with exactly 3 strings. No explanation, no markdown.
Example format: ["Response 1", "Response 2", "Response 3?"]
```

---

## 난이도별 가이드

| 난이도 | 가이드 내용 |
|--------|------------|
| **Easy** | SIMPLE (5-10 words, basic vocabulary, present tense preferred) |
| **Intermediate** | MODERATE (8-15 words, varied vocabulary, mix of tenses) |
| **Advanced** | NATURAL (10-20 words, sophisticated vocabulary, complex structures) |

---

## 힌트 다양성 규칙

1. **동의 응답** (Agreeing)
   - "That sounds great!"
   - "I totally agree with you."

2. **개인 경험 공유** (Personal experience)
   - "I actually had a similar experience..."
   - "For me, I usually..."

3. **후속 질문** (Follow-up question)
   - "What do you think about...?"
   - "How did that make you feel?"

---

## 출력 예시

### Easy
```json
[
  "That sounds nice!",
  "I like coffee too.",
  "What's your favorite?"
]
```

### Intermediate
```json
[
  "That's really interesting, I've never thought about it that way.",
  "I actually have a similar experience with that.",
  "What made you decide to try that?"
]
```

### Advanced
```json
[
  "That's a fascinating perspective, and I couldn't agree more.",
  "Interestingly enough, I encountered a comparable situation last month.",
  "I'm curious, what factors influenced your decision?"
]
```

---

## Fallback 힌트

AI 실패 시 반환되는 기본 힌트:

```json
[
  "That sounds great!",
  "I understand.",
  "What do you think about that?"
]
```

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 정확히 3개 힌트가 생성되는가? | ☐ |
| 2 | Easy 힌트가 충분히 쉬운가? | ☐ |
| 3 | Advanced 힌트가 복잡한 구조인가? | ☐ |
| 4 | 힌트 3개가 서로 다른 유형인가? | ☐ |
| 5 | 대화 맥락에 맞는 힌트인가? | ☐ |
| 6 | Fallback이 정상 동작하는가? | ☐ |
