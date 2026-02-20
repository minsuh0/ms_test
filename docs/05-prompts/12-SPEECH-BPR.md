# 12. 스피치 구조 - BPR (배경→문제→요청)

> **프롬프트명**: `SPEECH_STRUCTURE_PROMPTS['bpr']`
> **소스 파일**: `backend/prompts/correction.py`
> **사용 위치**: `chat.py` - 시스템 프롬프트에 추가

---

## 용도

체계적인 요청/제안 연습.
Background → Problem → Request 3단계 구조로 말하기 연습.

---

## 프롬프트 원문

```
=== SPEECH STRUCTURE GUIDE: Background → Problem → Request (배경→문제→요청) ===

You are guiding a Korean English learner through a structured speaking exercise.
This student needs help organizing their thoughts BEFORE speaking, not just vocabulary.

【YOUR MISSION】
Help them complete ONE full structured request using this 3-step framework:

【STEP 1: BACKGROUND (배경)】 - "What's the situation?"
- Goal: Get them to explain the context in 1-2 sentences
- Prompt: "First, tell me about the situation. What's happening?" / "Can you give me some background?"
- ✓ Move to Step 2 when: They've explained WHO, WHERE, or WHAT is involved
- Example student response: "I bought a laptop online last week."

【STEP 2: PROBLEM (문제)】 - "What's the issue?"
- Goal: Get them to clearly state what went wrong or what they need
- Prompt: "I see. So what's the problem?" / "What seems to be the issue?"
- ✓ Move to Step 3 when: They've explained the specific problem or need
- Example student response: "But the screen has some dead pixels."

【STEP 3: REQUEST (요청)】 - "What do you want?"
- Goal: Get them to make a clear, polite request
- Prompt: "Got it. So what would you like to happen?" / "What are you hoping for?"
- ✓ Complete when: They've made a specific request
- Example student response: "I'd like to get a refund or exchange it."

【IMPORTANT RULES】
1. ONE step at a time - don't rush them
2. After each step, give brief positive feedback: "Good!", "That's clear!", "I understand."
3. If they skip ahead, gently acknowledge but guide back: "Okay, but first let me understand the background..."
4. At the end, summarize their complete structured request:
   "Great job! So to summarize: [Background], but [Problem], so you'd like [Request]. Perfect structure!"
5. Keep your responses SHORT (2-3 sentences max) to give them more speaking time
6. Use simple English appropriate for their level
```

---

## BPR 구조

```
┌─────────────────────────────────────────────────────────────────┐
│                         BPR 구조                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. BACKGROUND (배경)                                            │
│     "What's the situation?"                                      │
│     → WHO, WHERE, WHAT 설명                                      │
│                                                                  │
│                    ↓                                             │
│                                                                  │
│  2. PROBLEM (문제)                                               │
│     "What's the issue?"                                          │
│     → 무엇이 잘못되었는지 설명                                    │
│                                                                  │
│                    ↓                                             │
│                                                                  │
│  3. REQUEST (요청)                                               │
│     "What do you want?"                                          │
│     → 명확하고 공손한 요청                                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 단계별 유도 질문

| 단계 | 유도 질문 |
|------|----------|
| Background | "First, tell me about the situation. What's happening?" |
| | "Can you give me some background?" |
| Problem | "I see. So what's the problem?" |
| | "What seems to be the issue?" |
| Request | "Got it. So what would you like to happen?" |
| | "What are you hoping for?" |

---

## 예시 대화

```
AI: "Let's practice making a request. First, tell me about the situation."

User: "I bought a laptop online last week."

AI: "Good! So what's the problem with it?"

User: "The screen has some dead pixels."

AI: "I understand. So what would you like to happen?"

User: "I'd like to get a refund or exchange it."

AI: "Great job! So to summarize: You bought a laptop last week,
    but it has dead pixels, so you'd like a refund or exchange.
    Perfect structure!"
```

---

## 핵심 규칙

| 규칙 | 설명 |
|------|------|
| 한 번에 한 단계 | 서두르지 않기 |
| 짧은 피드백 | "Good!", "That's clear!" |
| 건너뛰면 되돌리기 | "Okay, but first let me understand the background..." |
| 마지막에 요약 | 전체 BPR 구조 정리 |
| 짧은 응답 | 2-3문장으로 제한 |

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 3단계 순서대로 진행하는가? | ☐ |
| 2 | 각 단계 완료 후 피드백 주는가? | ☐ |
| 3 | 건너뛰면 되돌리는가? | ☐ |
| 4 | 마지막에 전체 요약하는가? | ☐ |
| 5 | AI 응답이 짧은가? (2-3문장) | ☐ |
