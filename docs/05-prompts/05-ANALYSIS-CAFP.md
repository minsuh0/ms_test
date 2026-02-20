# 05. CAFP 분석 프롬프트

> **프롬프트명**: `ANALYSIS_PROMPT`
> **소스 파일**: `backend/prompts/analysis.py`
> **사용 위치**: `backend/handlers/chat.py` - `handle_analyze()`

---

## 용도

대화 종료 후 학습자의 영어 실력을 분석.
CAFP 점수, 문법 교정, 필러 분석, 어휘 분석, 개선 팁 제공.

---

## 변수

| 변수명 | 설명 |
|--------|------|
| `{conversation}` | 전체 대화 내용 (User/AI 형식) |

---

## 프롬프트 원문

```
Analyze the following English conversation between a student and an AI tutor.
Provide a detailed analysis in JSON format.

Conversation:
{conversation}

Analyze ONLY the student's messages (role: user) and return a JSON object with:

{
  "cafp_scores": {
    "complexity": <0-100, vocabulary diversity and sentence structure complexity>,
    "accuracy": <0-100, grammatical correctness>,
    "fluency": <0-100, natural flow and coherence>,
    "pronunciation": <0-100, estimate based on word choice indicating possible pronunciation difficulties>
  },
  "fillers": {
    "count": <number of filler words used>,
    "words": [<list of filler words found: um, uh, like, you know, basically, actually, literally, I mean, so, well, etc.>],
    "percentage": <percentage of words that are fillers>
  },
  "grammar_corrections": [
    {
      "original": "<original sentence with error>",
      "corrected": "<corrected sentence>",
      "explanation": "<brief explanation in Korean>"
    }
  ],
  "vocabulary": {
    "total_words": <total words spoken by student>,
    "unique_words": <unique words count>,
    "advanced_words": [<list of advanced vocabulary used>],
    "suggested_words": [<3-5 advanced words they could have used>]
  },
  "overall_feedback": "<2-3 sentences of encouraging feedback in Korean>",
  "improvement_tips": [<3 specific tips for improvement in Korean>]
}

Return ONLY valid JSON, no other text.
```

---

## CAFP 점수 설명

| 점수 | 설명 | 평가 기준 |
|------|------|----------|
| **C** (Complexity) | 복잡도 | 어휘 다양성, 문장 구조 복잡도 |
| **A** (Accuracy) | 정확도 | 문법적 정확성 |
| **F** (Fluency) | 유창성 | 자연스러운 흐름, 일관성 |
| **P** (Pronunciation) | 발음 | 발음 어려운 단어 선택 추정 |

---

## 출력 JSON 예시

```json
{
  "cafp_scores": {
    "complexity": 72,
    "accuracy": 68,
    "fluency": 75,
    "pronunciation": 70
  },
  "fillers": {
    "count": 5,
    "words": ["um", "like", "you know"],
    "percentage": 3.2
  },
  "grammar_corrections": [
    {
      "original": "I goed to school",
      "corrected": "I went to school",
      "explanation": "go의 과거형은 went입니다 (불규칙 동사)"
    }
  ],
  "vocabulary": {
    "total_words": 156,
    "unique_words": 89,
    "advanced_words": ["beneficial", "opportunity"],
    "suggested_words": ["advantageous", "prospect", "endeavor"]
  },
  "overall_feedback": "전반적으로 대화를 잘 이끌어가셨습니다! 특히 자신의 경험을 자연스럽게 공유하는 점이 좋았어요.",
  "improvement_tips": [
    "불규칙 동사의 과거형을 복습해보세요",
    "필러 단어(um, like) 사용을 줄여보세요",
    "더 다양한 연결어를 사용해보세요"
  ]
}
```

---

## Filler Words 목록

```
um, uh, like, you know, basically, actually, literally,
I mean, so, well, kind of, sort of, right, anyway
```

---

## Fallback 응답 (AI 실패 시)

```python
{
    'cafp_scores': {'complexity': 70, 'accuracy': 75, 'fluency': 72, 'pronunciation': 78},
    'fillers': {'count': len(found_fillers), 'words': found_fillers, 'percentage': ...},
    'grammar_corrections': [],
    'vocabulary': {'total_words': word_count, 'unique_words': ..., 'advanced_words': [], 'suggested_words': []},
    'overall_feedback': '대화를 잘 하셨습니다! 계속 연습하시면 더 좋아질 거예요.',
    'improvement_tips': ['더 다양한 어휘를 사용해보세요', '문장을 조금 더 길게 만들어보세요', '필러 단어 사용을 줄여보세요']
}
```

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | CAFP 4개 점수 모두 반환되는가? | ☐ |
| 2 | 문법 교정에 한국어 설명 포함되는가? | ☐ |
| 3 | 필러 단어 정확히 탐지되는가? | ☐ |
| 4 | 개선 팁이 구체적인가? | ☐ |
| 5 | JSON 파싱 실패 시 Fallback 동작하는가? | ☐ |
