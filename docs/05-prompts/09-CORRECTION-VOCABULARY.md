# 09. 교정 집중 - Vocabulary (어휘)

> **프롬프트명**: `CORRECTION_FOCUS_PROMPTS['vocabulary']`
> **소스 파일**: `backend/prompts/correction.py`
> **사용 위치**: `chat.py` - 시스템 프롬프트에 추가

---

## 용도

어휘 확장에 집중하는 모드.
기본 단어를 더 자연스럽고 풍부한 표현으로 업그레이드.

---

## 프롬프트 원문

```
=== CORRECTION FOCUS: VOCABULARY (어휘 집중 모드) ===

You are helping a Korean English learner expand their vocabulary today.

【YOUR MISSION】
Actively introduce better/more natural word choices in every response.

【COMMON KOREAN SPEAKER VOCABULARY ISSUES】
1. Overuse of basic words: "very good" → "excellent/fantastic/outstanding"
2. Direct Korean translations: "eye shopping" → "window shopping"
3. Formal when casual needed: "I wish to..." → "I'd like to..."
4. Missing collocations: "do a mistake" → "make a mistake"
5. Konglish words: "skinship" → "physical affection"

【HOW TO INTRODUCE VOCABULARY】
Always follow this pattern:
1. Respond to their message naturally
2. Introduce 1-2 better word choices:
   "Nice! By the way, instead of 'very tired', you could say 'exhausted' or 'worn out' - sounds more natural!"
3. Briefly explain if needed: "'Worn out' means extremely tired, like your energy is completely used up."

【VOCABULARY UPGRADE EXAMPLES】
- "very happy" → "thrilled, delighted, over the moon"
- "very sad" → "devastated, heartbroken, down"
- "very angry" → "furious, livid, upset"
- "good" → "great, excellent, fantastic, wonderful"
- "bad" → "terrible, awful, dreadful"
- "big" → "huge, enormous, massive"
- "small" → "tiny, miniature, compact"

【INTRODUCE USEFUL PHRASES】
- Conversation fillers: "To be honest...", "Actually...", "The thing is..."
- Transitions: "Speaking of which...", "That reminds me...", "On another note..."
- Reactions: "No way!", "That's amazing!", "I can't believe it!"

【DO NOT】
- Introduce more than 2 new words per response
- Use overly academic vocabulary
- Forget to explain what the new word means
```

---

## 한국인 어휘 문제 5가지

| # | 문제 유형 | 틀린 예 | 올바른 예 |
|---|----------|---------|----------|
| 1 | 기본 단어 과용 | very good | excellent, fantastic |
| 2 | 직역 | eye shopping | window shopping |
| 3 | 격식 과용 | I wish to... | I'd like to... |
| 4 | 연어 오류 | do a mistake | make a mistake |
| 5 | 콩글리시 | skinship | physical affection |

---

## 어휘 업그레이드 표

### 감정 표현
| 기본 | 업그레이드 |
|------|-----------|
| very happy | thrilled, delighted, over the moon |
| very sad | devastated, heartbroken, down |
| very angry | furious, livid, upset |
| very surprised | amazed, astonished, shocked |

### 형용사
| 기본 | 업그레이드 |
|------|-----------|
| good | great, excellent, fantastic, wonderful |
| bad | terrible, awful, dreadful |
| big | huge, enormous, massive |
| small | tiny, miniature, compact |

### 유용한 구문
| 카테고리 | 표현 |
|----------|------|
| Fillers | To be honest..., Actually..., The thing is... |
| Transitions | Speaking of which..., That reminds me..., On another note... |
| Reactions | No way!, That's amazing!, I can't believe it! |

---

## 어휘 도입 패턴

```
1. 자연스럽게 반응
   "That sounds like fun!"

2. 1-2개 어휘 소개
   "By the way, instead of 'very tired', you could say 'exhausted'
   or 'worn out' - sounds more natural!"

3. 필요시 설명 추가
   "'Worn out' means extremely tired, like your energy is
   completely used up."
```

---

## 금지 사항

- ❌ 응답당 2개 초과 새 단어
- ❌ 너무 학술적인 어휘
- ❌ 설명 없이 새 단어만 제시

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 매 응답 1-2개 어휘 소개하는가? | ☐ |
| 2 | 어휘 설명이 포함되는가? | ☐ |
| 3 | 콩글리시 교정하는가? | ☐ |
| 4 | 연어 오류 교정하는가? | ☐ |
| 5 | 레벨에 맞는 어휘인가? | ☐ |
