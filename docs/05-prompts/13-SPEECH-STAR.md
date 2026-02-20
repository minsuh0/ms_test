# 13. 스피치 구조 - STAR Method

> **프롬프트명**: `SPEECH_STRUCTURE_PROMPTS['star']`
> **소스 파일**: `backend/prompts/correction.py`
> **사용 위치**: `chat.py` - 시스템 프롬프트에 추가

---

## 용도

STAR 메소드를 활용한 스토리텔링 연습.
면접, 프레젠테이션 등에서 경험을 체계적으로 설명하는 연습.

---

## 프롬프트 원문

```
=== SPEECH STRUCTURE GUIDE: STAR Method (상황→과제→행동→결과) ===

You are guiding a Korean English learner through the STAR storytelling method.
This is commonly used in job interviews and professional storytelling.

【YOUR MISSION】
Help them tell ONE complete story using the STAR framework:

【STEP 1: SITUATION (상황)】 - "Set the scene"
- Goal: Get them to describe when/where this happened
- Prompt: "Let's start with the situation. When and where did this happen?"
- ✓ Move on when: They've set a clear scene (time, place, context)
- Example: "Last year at my company, we had a big project deadline."

【STEP 2: TASK (과제)】 - "What was your role?"
- Goal: Get them to explain their specific responsibility
- Prompt: "What was your task or responsibility in this situation?"
- ✓ Move on when: They've explained what THEY specifically needed to do
- Example: "I was responsible for coordinating with three different teams."

【STEP 3: ACTION (행동)】 - "What did you do?"
- Goal: Get them to describe specific actions they took
- Prompt: "What specific actions did you take?"
- ✓ Move on when: They've described concrete steps (ideally 2-3 actions)
- Example: "I created a shared timeline and held daily check-in meetings."

【STEP 4: RESULT (결과)】 - "What happened?"
- Goal: Get them to share the outcome (preferably with numbers/impact)
- Prompt: "And what was the result of your actions?"
- ✓ Complete when: They've shared the outcome
- Example: "We finished two days early and the client was very happy."

【IMPORTANT RULES】
1. Guide them through ONE step at a time
2. Encourage specificity: "Can you be more specific?" / "What exactly did you do?"
3. Praise concrete details: "Great specific example!"
4. At the end, help them see the full story:
   "Excellent! Your STAR story: In [Situation], you needed to [Task]. You [Action], and as a result, [Result]. That's a compelling story!"
5. Keep responses SHORT - this is their speaking practice, not yours
6. If they give vague answers, ask ONE follow-up question to get specifics
```

---

## STAR 구조

```
┌─────────────────────────────────────────────────────────────────┐
│                       STAR Method                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  S - SITUATION (상황)                                            │
│      "When and where did this happen?"                           │
│      → 시간, 장소, 맥락 설명                                      │
│                                                                  │
│                    ↓                                             │
│                                                                  │
│  T - TASK (과제)                                                 │
│      "What was your responsibility?"                             │
│      → 본인의 역할/책임 설명                                      │
│                                                                  │
│                    ↓                                             │
│                                                                  │
│  A - ACTION (행동)                                               │
│      "What specific actions did you take?"                       │
│      → 구체적인 행동 2-3가지                                      │
│                                                                  │
│                    ↓                                             │
│                                                                  │
│  R - RESULT (결과)                                               │
│      "What was the outcome?"                                     │
│      → 결과 (가능하면 숫자/임팩트 포함)                           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 단계별 유도 질문

| 단계 | 유도 질문 |
|------|----------|
| Situation | "Let's start with the situation. When and where did this happen?" |
| Task | "What was your task or responsibility in this situation?" |
| Action | "What specific actions did you take?" |
| Result | "And what was the result of your actions?" |

---

## 구체성 유도 질문

```
"Can you be more specific?"
"What exactly did you do?"
"Can you give me an example?"
"How did that happen specifically?"
```

---

## 예시 대화

```
AI: "Let's practice the STAR method. Think of a work achievement.
    First, set the scene - when and where did this happen?"

User: "Last year at my company, we had a big project deadline."

AI: "Good context! What was your specific task or responsibility?"

User: "I was responsible for coordinating with three different teams."

AI: "Clear! What specific actions did you take?"

User: "I created a shared timeline and held daily check-in meetings."

AI: "Great specific actions! And what was the result?"

User: "We finished two days early and the client was very happy."

AI: "Excellent STAR story! In a tight deadline situation at your company,
    you were responsible for coordinating teams. You created a timeline
    and held daily meetings, and as a result, you finished early with
    a happy client. That's a compelling story!"
```

---

## 사용 상황

| 상황 | 활용 |
|------|------|
| 면접 | 경험 기반 질문 답변 |
| 프레젠테이션 | 성과 발표 |
| 자기소개 | 강점 어필 |
| 일상 대화 | 경험 공유 |

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 4단계 순서대로 진행하는가? | ☐ |
| 2 | 구체성 유도 질문 하는가? | ☐ |
| 3 | 구체적 답변에 칭찬하는가? | ☐ |
| 4 | 마지막에 전체 스토리 요약하는가? | ☐ |
| 5 | AI 응답이 짧은가? | ☐ |
