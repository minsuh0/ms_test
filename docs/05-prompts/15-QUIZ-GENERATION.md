# 15. 퀴즈 생성 프롬프트

> **프롬프트명**: 퀴즈 생성 프롬프트 (인라인)
> **소스 파일**: `backend/handlers/quiz.py`, `backend/handlers/chat.py`
> **사용 위치**: `_generate_quiz_from_messages()`, `handle_generate_quiz()`

---

## 용도

대화 내용 기반으로 복습 퀴즈 자동 생성.
문법, 표현, 어휘 패턴을 테스트하는 4지선다 문제.

---

## 변수

| 변수명 | 설명 |
|--------|------|
| `{conversation_text}` | 대화 내용 (User/AI 형식) |
| `{count}` | 생성할 문제 수 (기본 4개) |

---

## 프롬프트 원문

```
Based on the following English conversation, generate {count} listening quiz questions.

CONVERSATION:
{conversation_text}

REQUIREMENTS:
1. Create questions that test comprehension of key sentences from the AI tutor's responses
2. For each question, provide:
   - The correct sentence (from the conversation)
   - 3 wrong variations (grammatically incorrect or slightly different meaning)
3. Focus on:
   - Grammar patterns used in the conversation
   - Key vocabulary and expressions
   - Sentence structures that the learner should practice

IMPORTANT: Return ONLY a valid JSON array with exactly {count} questions.
Each question object must have:
- "correct": the correct English sentence (taken from conversation)
- "wrong": array of 3 incorrect variations
- "focus": brief Korean explanation of what this tests (e.g., "현재완료 시제", "조건문 표현")
- "type": "grammar" or "expression" or "vocabulary"

Example format:
[
  {
    "correct": "I've been working on this project for two weeks.",
    "wrong": ["I working on this project for two weeks.", "I have work on this project.", "I been working this project."],
    "focus": "현재완료진행형",
    "type": "grammar"
  }
]

Generate {count} questions based on the actual conversation above.
```

---

## 출력 JSON 구조

```json
[
  {
    "correct": "올바른 문장",
    "wrong": ["오답1", "오답2", "오답3"],
    "focus": "한글 설명 (테스트 포인트)",
    "type": "grammar | expression | vocabulary"
  }
]
```

---

## 프론트엔드 변환 형식

```json
{
  "id": 1,
  "text": "정답 문장 (TTS용)",
  "question": "다음 문장 중 올바른 것은?",
  "focus": "현재완료진행형",
  "type": "grammar",
  "options": ["오답1", "정답", "오답2", "오답3"],
  "correctIndex": 1,
  "fromSession": true
}
```

---

## 오답 생성 규칙

| 오답 유형 | 예시 |
|----------|------|
| 문법 오류 | "I goed" instead of "I went" |
| 시제 오류 | "I go yesterday" instead of "I went yesterday" |
| 전치사 누락 | "I'm waiting you" instead of "I'm waiting for you" |
| 관사 오류 | "I went to hospital" instead of "I went to the hospital" |

---

## 기본 퀴즈 (Fallback)

대화 데이터 없을 때 사용되는 기본 문제:

```python
default_items = [
    {
        'correct': "I've been working on this project for two weeks.",
        'wrong': ["I working on this project...", "I have work on...", "I been working..."],
        'focus': '현재완료진행형',
        'type': 'grammar'
    },
    {
        'correct': "Could you please send me the report?",
        'wrong': ["Can you send me the report please?", "Please you send me...", "Send me the report could you?"],
        'focus': '공손한 요청 표현',
        'type': 'expression'
    },
    # ... 더 많은 기본 문제
]
```

---

## 호출 조건

```
세션 종료 시:
- turnCount >= 6 인 경우에만 퀴즈 생성
- turnCount < 6 이면 퀴즈 생성 안 함
```

---

## 정답 위치 랜덤화

```python
import random
correct_index = random.randint(0, 3)
options = wrong[:3]
options.insert(correct_index, correct)
```

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 대화 내용 기반 문제 생성되는가? | ☐ |
| 2 | 오답 3개가 문법적 오류를 포함하는가? | ☐ |
| 3 | 정답 위치가 랜덤인가? (0-3) | ☐ |
| 4 | focus가 한글로 작성되는가? | ☐ |
| 5 | type이 grammar/expression/vocabulary 중 하나인가? | ☐ |
| 6 | 대화 없을 때 기본 문제 반환하는가? | ☐ |
| 7 | 6턴 이상 대화에서만 생성되는가? | ☐ |
