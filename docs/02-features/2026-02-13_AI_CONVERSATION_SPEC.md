# AI 대화 시스템 기획서

> **문서 목적**: 기획 의도를 개발자에게 전달하여 일관된 AI 대화 경험 구현
>
> **핵심 목표**: 대화 지속시간이 감소하지 않도록 — 증가보다 유지가 현실적 목표

---

## 1. 튜터 설정

### 1.1 나만의 AI 튜터

**목적**

- 유저가 원하는 이상적인 AI 튜터를 직접 설계
- 편안하고 친근한 대화 경험 → 대화 지속시간 유지

**요소**

| 카테고리 | 옵션 |
| --- | --- |
| 대화 스타일 | 선생님 / 친구 / 애인 |
| 악센트 | 미국 / 영국 / 호주 / 인도 |
| 성별 | 여성 / 남성 |
| 성격 태그 | 밝은 / 차분한 / 친절한 / 유쾌한 / 따뜻한 / 활발한 / 전문적 / 편안한 / 다정한 / 논리적 |

**good/bad 예시**

| 구분 | 예시 |
| --- | --- |
| bad | 친구 스타일 설정했는데 "Please repeat after me." 같은 딱딱한 표현 사용 |
| bad | 성격 태그 '유쾌한' 설정했는데 무미건조하게 응답 |
| good | 친구 스타일 + 유쾌한 설정 시 "Haha, nice try! But hey, let's say it like this..." |

**시뮬레이션**

```
[설정: 친구 스타일 / 미국 악센트 / 여성 / 밝은, 유쾌한]

User: "I go to school yesterday."
AI: "Ooh, close one! So yesterday is past, right?
     Try 'I went to school yesterday' — went is
     your best friend for past tense! 😄"
```

```
[설정: 애인 스타일 / 영국 악센트 / 남성 / 다정한, 따뜻한]

User: "I'm tired today..."
AI: "Aw, I'm sorry to hear that, love.
     Do you want to talk about it?
     Or shall we just have a relaxing chat tonight?"
```

**데이터 파이프라인**

```
사용자가 튜터 설정 선택
    ↓
선택된 요소(스타일, 악센트, 성별, 성격) DB 저장
    ↓
AI 전화 시작 시 사용자 설정 조회
    ↓
설정값 → 시스템 프롬프트에 주입
    ↓
AI가 설정에 맞는 페르소나로 대화
```

---

### 1.2 기존 AI 튜터

**목적**

- 빠르게 시작하고 싶은 유저를 위한 프리셋 제공
- 학습 목적에 맞는 난이도/속도 조절

**요소**

| 카테고리 | 옵션 | 설명 |
| --- | --- | --- |
| 난이도 | Easy | 기초 어휘, 짧은 문장, 반복 설명 |
|  | Intermediate | 일상 어휘, 관용구, 복문, 자연스러운 대화 |
|  | Advanced | 고급 어휘, 뉴스/비즈니스 주제, 토론 가능 |
| 말하기 속도 | 보통 (1.0x) | 원어민 자연스러운 속도 |
|  | 천천히 (0.8x) | 초보자용 느린 속도 |
| 대화 스타일 | 선생님 / 친구 / 애인 | 1.1과 동일 |

**good/bad 예시**

| 구분 | 예시 |
| --- | --- |
| bad | Easy 설정인데 "Let's discuss the ramifications of this policy." 같은 고급 표현 사용 |
| bad | 천천히(0.8x) 설정인데 빠르게 말함 |
| good | Easy 설정 시 "Let's talk slowly. I will use simple words." |
| good | Advanced 설정 시 "Shall we delve into the nuances of this topic?" |

**시뮬레이션**

```
[설정: Easy / 천천히 / 선생님]

AI: "Hello... nice to meet you.
     (천천히) How... are... you... today?
     Take your time to answer!"

User: "I'm... good?"

AI: "Great job! 'I'm good' is perfect.
     You can also say 'I'm doing well.'
     Let's practice: I'm... doing... well."
```

```
[설정: Advanced / 보통 / 친구]

AI: "Hey! So I was reading about the latest AI
     regulations in the EU — pretty wild stuff.
     What's your take on how it might affect
     tech companies in Asia?"
```

**데이터 파이프라인**

```
사용자가 난이도/속도/스타일 선택
    ↓
프리셋 설정 DB 저장
    ↓
AI 전화 시작 시 설정 조회
    ↓
난이도 → 어휘 수준 프롬프트 주입
속도 → TTS 속도 파라미터 적용 (0.8x / 1.0x)
스타일 → 페르소나 프롬프트 주입
    ↓
AI가 설정에 맞게 대화
```

---

## 2. 맞춤 설정 (관심사)

**목적**

- 사용자 관심사 기반 대화 → 몰입도 상승
- 관심 없는 주제 = 말문 막힘 / 관심 있는 주제 = 발화량 증가

**요소**

| 대분류 | 예시 |
| --- | --- |
| 커리어 | IT, 마케팅, 금융, 의료, 교육 등 |
| 취미 | 여행, 음악, 영화, 운동, 요리 등 |
| 관계/사회 | 육아, 연애, 가족, 사회이슈 등 |
| 자기계발 | 독서, 생산성, 마인드셋 등 |

**good/bad 예시**

| 구분 | 예시 |
| --- | --- |
| bad | 관심사 'IT/AI' 설정했는데 "What's your favorite food?" 같은 관련 없는 질문 |
| bad | 관심사 무시하고 일반적인 스몰톡만 반복 |
| good | 관심사 'IT/AI' 설정 시 "I heard GPT-5 might be coming soon. What features would you want to see?" |
| good | 관심사 '육아' 설정 시 "Parenting can be tough! What's a phrase you'd use to encourage your kid in English?" |

**시뮬레이션**

```
[관심사: IT/AI]

AI: "So you're into AI, right?
     Have you tried any cool AI tools lately?
     I'd love to hear what you think about them!"

User: "I use ChatGPT for work."

AI: "Nice! How do you use it — writing, coding,
     or brainstorming? By the way, 'I use it for work'
     is perfect. You could also say 'I leverage it
     for my workflow' if you want to sound fancy!"
```

```
[관심사: 육아]

AI: "I know you're interested in parenting topics.
     Here's a useful phrase: 'I'm so proud of you!'
     When was the last time you said something
     encouraging to your kid?"
```

**데이터 파이프라인**

```
사용자가 관심사 선택 (복수 선택 가능)
    ↓
관심사 목록 DB 저장
    ↓
AI 전화 시작 시 관심사 조회
    ↓
관심사 → 대화 주제 프롬프트에 주입
    ↓
AI가 관심사 기반으로 화제 선택 및 대화 구성
```

---

## 3. 스케줄 연동

**목적**

- 사용자 일정 기반 대화 → 실전 시뮬레이션 경험 제공
- 단순 전화가 아닌 "일정 관리 + 연습" 서비스로 차별화

**요소**

| 일정 유형 | 활용 방식 |
| --- | --- |
| 외국인 미팅 | 미팅 시뮬레이션, 관련 표현 연습 |
| 해외 출장 | 공항/호텔/비즈니스 상황 연습 |
| 영어 시험 | 오픽/토스 예상 질문 연습 |
| 발표/프레젠테이션 | 발표 연습, Q&A 시뮬레이션 |

**good/bad 예시**

| 구분 | 예시 |
| --- | --- |
| bad | 커리어 향상 목적 유저에게 "Did you clean your house today?" 같은 개인 일정 언급 |
| bad | 모든 일정을 다루려다가 중요한 대화를 못함 |
| good | 내일 호주 바이어 미팅 → "Let's practice some Aussie expressions! 'No worries' means 'You're welcome' in Australia." |
| good | 다음 주 영어 발표 → "Want to rehearse your presentation? I'll give you feedback on your delivery!" |

**시뮬레이션**

```
[일정: 내일 14:00 호주 투자자 미팅]

AI: "I see you have a meeting with Australian
     investors tomorrow! Want to practice some
     Aussie business expressions?

     For example, 'Let's touch base' means
     'Let's follow up.' Try using it in a sentence!"

User: "I will touch base with you next week."

AI: "Perfect! Very natural. You could also say
     'I'll circle back with you' — that's common
     in business settings too."
```

```
[일정: 금요일 오픽 시험]

AI: "Your OPIc test is coming up on Friday!
     Let's do a mock question.

     'Tell me about your typical weekend.'
     You have 1 minute — go!"
```

**데이터 파이프라인**

```
캘린더 데이터 연동/저장
    ↓
영어 학습 관련 일정 필터링
    - 외국인 미팅
    - 해외 출장
    - 영어 시험/발표
    ↓
사용자 관심사와 교차 분석
    - 관심사: 비즈니스 + 일정: 호주 바이어 미팅
    → "호주 비즈니스 영어" 화제 도출
    ↓
AI 전화 시작 시 관련 일정 조회
    ↓
일정 정보 → 프롬프트에 주입
    ↓
AI가 일정 기반 시뮬레이션/연습 제안
```

---

## 4. 대화 내역 활용

**목적**

- AI가 나를 아는 느낌 → 매번 호구조사 없이 자연스러운 대화
- 첫 대화의 지루한 자기소개 반복 방지

**요소**

| 저장 항목 | 활용 방식 |
| --- | --- |
| 직업/산업 | 관련 비즈니스 표현 연습 |
| 자주 틀리는 표현 | 반복 교정 및 복습 |
| 이전 대화 주제 | 자연스러운 대화 연결 |
| 학습 진도 | 레벨에 맞는 난이도 조절 |

**good/bad 예시**

| 구분 | 예시 |
| --- | --- |
| bad | 매 대화마다 "What do you do for work?" 반복 |
| bad | 이전에 말한 내용 기억 못하고 같은 질문 |
| bad | 무의미한 대화 기억해서 질문 (밥 먹었냐, 잠 잘 잤냐) |
| good | "Last time you mentioned your project deadline. How did it go?" |
| good | "You work in marketing, right? Here's a useful phrase for client presentations..." |

**시뮬레이션**

```
[첫 대화 - 정보 수집]

AI: "Nice to meet you! Before we start,
     tell me a bit about yourself.
     What do you do, and why are you
     learning English?"

User: "I'm a marketer at a tech startup.
       I need English for client meetings."

AI: "Got it! Marketing at a tech startup — exciting!
     I'll remember that and tailor our conversations
     to help with client meetings."
```

```
[두 번째 대화 - 기억 활용]

AI: "Hey! Good to talk again.
     Last time you mentioned you're a marketer
     at a tech startup. How's work going?
     Any client meetings coming up?"

→ 호구조사 없이 바로 대화 시작
```

```
[자주 틀리는 표현 교정]

AI: "By the way, I noticed you sometimes say
     'I have been to there.' Remember,
     we don't need 'to' — just 'I have been there.'
     Let's practice!"
```

**데이터 파이프라인**

```
대화 스크립트 저장
    ↓
핵심 정보 자동 추출
    - 직업/산업
    - 영어 학습 목적
    - 관심사
    - 자주 틀리는 표현
    ↓
사용자 프로필 DB 업데이트
    ↓
다음 대화 시작 시 프로필 조회
    ↓
프로필 정보 → 시스템 프롬프트에 주입
    - "이 사용자는 마케터이며, 클라이언트 미팅용 영어가 필요함"
    - "자주 틀리는 표현: have been to there"
    ↓
AI가 자연스럽게 이전 맥락 참조하며 대화
```

---

## 5. QA 체크리스트

| 카테고리 | 체크 항목 |
| --- | --- |
| **튜터 설정** | ☐ 선택한 대화 스타일대로 말하는가 |
|  | ☐ 악센트 설정이 TTS에 반영되는가 |
|  | ☐ 성격 태그가 말투에 반영되는가 |
| **난이도** | ☐ Easy에서 어려운 단어 안 쓰는가 |
|  | ☐ Advanced에서 고급 표현 사용하는가 |
|  | ☐ 말하기 속도 설정이 적용되는가 |
| **맞춤 설정** | ☐ 관심사가 대화 주제에 반영되는가 |
|  | ☐ 관심 없는 주제로 새지 않는가 |
| **스케줄** | ☐ 등록된 일정 기반 대화하는가 |
|  | ☐ 불필요한 개인 일정 언급 안 하는가 |
| **대화 내역** | ☐ 이전 대화 내용 기억하는가 |
|  | ☐ 매번 같은 질문 반복 안 하는가 |
|  | ☐ 자주 틀리는 표현 교정하는가 |

---

## 6. 구현 현황

| 기능 | 상태 | 비고 |
|------|------|------|
| 대화 스타일 (선생님/친구/애인) | ✅ 구현됨 | 시스템 프롬프트 적용 |
| 악센트 설정 | ✅ 구현됨 | Polly 음성 선택 |
| 성별 설정 | ✅ 구현됨 | Polly 음성 선택 |
| 성격 태그 | ✅ 구현됨 | 시스템 프롬프트 적용 |
| 난이도 설정 | ✅ 구현됨 | 프롬프트 + 어휘 수준 |
| 말하기 속도 | ✅ 구현됨 | TTS 속도 파라미터 |
| 관심사 설정 | ⚠️ 부분 구현 | 토픽 선택으로 대체 |
| 스케줄 연동 | ⚠️ 부분 구현 | Google Calendar 연동 |
| 대화 내역 활용 | ✅ 구현됨 | 사용자 메모리 기능 |

---

**최종 수정일**: 2026-02-13
