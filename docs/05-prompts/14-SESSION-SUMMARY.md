# 14. 세션 요약 프롬프트

> **프롬프트명**: `SESSION_SUMMARY_PROMPT`
> **소스 파일**: `backend/handlers/session.py`
> **사용 위치**: `generate_session_summary()`

---

## 용도

대화 세션 종료 후 자동 요약 생성.
요약, 배운 표현, 주제 키워드 추출.

---

## 변수

| 변수명 | 설명 |
|--------|------|
| `{conversation}` | 최근 20개 메시지 (User/AI 형식) |

---

## 프롬프트 원문

```
다음 영어 대화를 분석하여 JSON 형식으로 요약해주세요.

대화:
{conversation}

다음 JSON 형식으로 응답해주세요:
{
  "summary": "한글로 1-2문장 요약 (무슨 주제로 대화했는지)",
  "learned_expressions": ["새로 배운 영어 표현 1-3개"],
  "topics": ["대화 주제 키워드 1-2개"]
}

JSON만 출력하세요:
```

---

## 출력 JSON 구조

| 필드 | 설명 | 예시 |
|------|------|------|
| `summary` | 한글 1-2문장 요약 | "오늘은 주말 계획에 대해 대화했습니다." |
| `learned_expressions` | 배운 표현 1-3개 | ["I'm looking forward to", "sounds like fun"] |
| `topics` | 주제 키워드 1-2개 | ["weekend", "plans"] |

---

## 출력 예시

```json
{
  "summary": "주말에 친구와 만나서 영화 보러 가는 계획에 대해 대화했습니다. 영화 장르 선호도도 나눴습니다.",
  "learned_expressions": [
    "I'm looking forward to",
    "How about we...",
    "That sounds like a plan"
  ],
  "topics": ["movies", "weekend plans"]
}
```

---

## 호출 조건

```
세션 종료 시:
- turnCount >= 4 인 경우에만 요약 생성
- turnCount < 4 이면 요약 생성 안 함
```

---

## 저장 정보

```python
{
    'PK': f'USER#{user_id}',
    'SK': f'SUMMARY#{now}',
    'type': 'SESSION_SUMMARY',
    'summary': summary_data.get('summary', ''),
    'learnedExpressions': summary_data.get('learned_expressions', []),
    'topics': summary_data.get('topics', []),
    'tutorName': session_meta.get('tutorName'),
    'duration': session_meta.get('duration', 0),
    'turnCount': session_meta.get('turnCount', 0),
    'date': now[:10],  # YYYY-MM-DD
    'ttl': get_ttl() + (180 * 24 * 60 * 60)  # 6개월 보관
}
```

---

## 활용 방식

1. **세션 히스토리**: 최근 5개 요약을 다음 대화에 컨텍스트로 제공
2. **학습 기록**: 사용자가 배운 표현 목록 제공
3. **주제 추적**: 어떤 주제를 많이 연습했는지 분석

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 4턴 이상 대화에서만 생성되는가? | ☐ |
| 2 | 요약이 한글로 작성되는가? | ☐ |
| 3 | 배운 표현이 1-3개 추출되는가? | ☐ |
| 4 | 주제 키워드가 1-2개 추출되는가? | ☐ |
| 5 | 최대 10개만 유지되는가? (오래된 것 삭제) | ☐ |
| 6 | TTL 6개월 설정되는가? | ☐ |
