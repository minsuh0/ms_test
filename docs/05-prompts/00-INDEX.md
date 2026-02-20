# Ringle AI - 프롬프트 아카이브 인덱스

> **총 프롬프트 수**: 17개
> **최종 업데이트**: 2026-02-12
> **소스 파일**: `backend/prompts/`, `backend/handlers/`

---

## 프롬프트 목록

### 핵심 프롬프트 (Core)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 01 | [01-SYSTEM.md](./01-SYSTEM.md) | `SYSTEM_PROMPT` | 메인 AI 대화 시스템 | `chat.py` |
| 02 | [02-STYLE-TEACHER.md](./02-STYLE-TEACHER.md) | `CONVERSATION_STYLE['teacher']` | 선생님 스타일 | `chat.py` |
| 03 | [03-STYLE-FRIEND.md](./03-STYLE-FRIEND.md) | `CONVERSATION_STYLE['friend']` | 친구 스타일 | `chat.py` |
| 04 | [04-STYLE-LOVER.md](./04-STYLE-LOVER.md) | `CONVERSATION_STYLE['lover']` | 연인 스타일 | `chat.py` |

### 분석 프롬프트 (Analysis)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 05 | [05-ANALYSIS-CAFP.md](./05-ANALYSIS-CAFP.md) | `ANALYSIS_PROMPT` | CAFP 점수 분석 | `chat.py` |
| 06 | [06-USER-INFO-EXTRACTION.md](./06-USER-INFO-EXTRACTION.md) | `USER_INFO_EXTRACTION_PROMPT` | 사용자 정보 추출 | `memory.py` |
| 07 | [07-HINTS-GENERATION.md](./07-HINTS-GENERATION.md) | 힌트 생성 프롬프트 | 대화 힌트 생성 | `chat.py` |

### 교정 집중 프롬프트 (Correction Focus)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 08 | [08-CORRECTION-GRAMMAR.md](./08-CORRECTION-GRAMMAR.md) | `CORRECTION_FOCUS['grammar']` | 문법 교정 집중 | `chat.py` |
| 09 | [09-CORRECTION-VOCABULARY.md](./09-CORRECTION-VOCABULARY.md) | `CORRECTION_FOCUS['vocabulary']` | 어휘 집중 | `chat.py` |
| 10 | [10-CORRECTION-PRONUNCIATION.md](./10-CORRECTION-PRONUNCIATION.md) | `CORRECTION_FOCUS['pronunciation']` | 발음 집중 | `chat.py` |
| 11 | [11-CORRECTION-FLUENCY.md](./11-CORRECTION-FLUENCY.md) | `CORRECTION_FOCUS['fluency']` | 유창성 집중 | `chat.py` |

### 스피치 구조 프롬프트 (Speech Structure)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 12 | [12-SPEECH-BPR.md](./12-SPEECH-BPR.md) | `SPEECH_STRUCTURE['bpr']` | 배경→문제→요청 | `chat.py` |
| 13 | [13-SPEECH-STAR.md](./13-SPEECH-STAR.md) | `SPEECH_STRUCTURE['star']` | STAR 메소드 | `chat.py` |

### 세션/퀴즈 프롬프트 (Session & Quiz)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 14 | [14-SESSION-SUMMARY.md](./14-SESSION-SUMMARY.md) | `SESSION_SUMMARY_PROMPT` | 세션 요약 생성 | `session.py` |
| 15 | [15-QUIZ-GENERATION.md](./15-QUIZ-GENERATION.md) | 퀴즈 생성 프롬프트 | 대화 기반 퀴즈 | `quiz.py`, `chat.py` |

### 컨텍스트 프롬프트 (Context Injection)

| # | 파일명 | 프롬프트명 | 용도 | 사용 위치 |
|---|--------|-----------|------|----------|
| 16 | [16-CONTEXT-MEMORY.md](./16-CONTEXT-MEMORY.md) | 사용자 메모리 컨텍스트 | 이름/직업/취미 기억 | `chat.py` |
| 17 | [17-CONTEXT-CALENDAR.md](./17-CONTEXT-CALENDAR.md) | 캘린더 컨텍스트 | 구글 캘린더 연동 | `chat.py` |

---

## 프롬프트 조합 구조

```
┌─────────────────────────────────────────────────────────────────┐
│                    최종 시스템 프롬프트 조합                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. SYSTEM_PROMPT (기본)                                         │
│     └── {accent}, {level}, {topic} 변수 치환                    │
│     └── {conversation_style} 삽입                               │
│                                                                  │
│  2. + CONVERSATION_STYLE (teacher/friend/lover)                  │
│                                                                  │
│  3. + USER_MEMORY_CONTEXT (선택적)                               │
│     └── 이름, 직업, 취미, 목표 등                               │
│                                                                  │
│  4. + SESSION_HISTORY_CONTEXT (선택적)                           │
│     └── 최근 5개 세션 요약                                       │
│                                                                  │
│  5. + CONVERSATION_PROFILE (선택적)                              │
│     └── 사용자 관심사                                            │
│                                                                  │
│  6. + CUSTOM_SCENARIO (선택적)                                   │
│     └── 롤플레이 시나리오                                        │
│                                                                  │
│  7. + SPEECH_STRUCTURE (선택적)                                  │
│     └── BPR 또는 STAR 구조                                       │
│                                                                  │
│  8. + CORRECTION_FOCUS (선택적)                                  │
│     └── 문법/어휘/발음/유창성 중 하나                            │
│                                                                  │
│  9. + CALENDAR_CONTEXT (선택적)                                  │
│     └── 오늘의 일정                                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 버전 관리

| 버전 | 날짜 | 변경 내용 |
|------|------|----------|
| v1.0 | 2026-02-12 | 최초 아카이브 생성 |

---

## 파일 구조

```
docs/prompts/
├── 00-INDEX.md                    ← 현재 파일
├── 01-SYSTEM.md
├── 02-STYLE-TEACHER.md
├── 03-STYLE-FRIEND.md
├── 04-STYLE-LOVER.md
├── 05-ANALYSIS-CAFP.md
├── 06-USER-INFO-EXTRACTION.md
├── 07-HINTS-GENERATION.md
├── 08-CORRECTION-GRAMMAR.md
├── 09-CORRECTION-VOCABULARY.md
├── 10-CORRECTION-PRONUNCIATION.md
├── 11-CORRECTION-FLUENCY.md
├── 12-SPEECH-BPR.md
├── 13-SPEECH-STAR.md
├── 14-SESSION-SUMMARY.md
├── 15-QUIZ-GENERATION.md
├── 16-CONTEXT-MEMORY.md
└── 17-CONTEXT-CALENDAR.md
```
