# 캘린더 스마트 필터링 (Calendar Smart Filter)

**버전**: 1.0.0
**작성일**: 2026-02-13
**상태**: ✅ 구현 완료

---

## 1. 개요

### 1.1 목적

사용자의 Google Calendar 일정 중 **영어 학습과 관련된 일정만** 선별하여 AI 대화에 반영합니다.
불필요한 개인 일정(집 청소, 친구와 약속 등)은 제외하고, 커리어/학습 관련 일정에 집중하여
실질적인 영어 연습 기회를 제공합니다.

### 1.2 핵심 가치

| Before (기존) | After (개선) |
|--------------|-------------|
| 모든 일정을 AI에게 전달 | 관심사 기반 필터링 |
| AI가 불필요한 일정도 언급 | 학습 관련 일정만 언급 |
| 단순 일정 참조 | 시뮬레이션 연습 제안 |

### 1.3 사용자 시나리오

**Bad Case (개선 전)**
```
캘린더: "14:00 집 청소", "15:00 외국인 투자자 미팅", "19:00 친구 저녁"

AI: "오늘 바쁜 하루네요! 집 청소도 하고 친구랑 저녁도 먹고..."
→ 영어 학습과 무관한 대화
```

**Good Case (개선 후)**
```
캘린더: "14:00 집 청소", "15:00 외국인 투자자 미팅", "19:00 친구 저녁"
사용자 관심사: [비즈니스 미팅]

AI: "I see you have a meeting with foreign investors at 3 PM!
     Would you like to practice your pitch or some negotiation phrases?"
→ 관련 일정에 대한 시뮬레이션 제안
```

---

## 2. 아키텍처

### 2.1 데이터 흐름

```
┌─────────────────────────────────────────────────────────────────────┐
│                     캘린더 스마트 필터링 파이프라인                      │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────────┐  │
│  │   Google    │    │   사용자     │    │     필터링 엔진         │  │
│  │  Calendar   │    │  관심사 설정  │    │   (Backend)            │  │
│  │   API       │    │             │    │                         │  │
│  └──────┬──────┘    └──────┬──────┘    └────────────┬────────────┘  │
│         │                  │                        │               │
│         ▼                  ▼                        ▼               │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    Frontend (Call.jsx)                        │   │
│  │  1. getTodayEvents() → 오늘 일정 가져오기                      │   │
│  │  2. calendarInterests → localStorage에서 관심사 로드           │   │
│  │  3. API 호출 시 settings에 포함하여 전송                       │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    Backend (chat.py)                          │   │
│  │  _get_calendar_prompt(settings):                              │   │
│  │    1. calendarEvents 수신 (최대 20개)                          │   │
│  │    2. calendarInterests 기반 키워드 매칭                       │   │
│  │    3. 관련 일정만 필터링 (최대 5개)                             │   │
│  │    4. 시뮬레이션 프롬프트 생성                                  │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              │                                      │
│                              ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    AI 프롬프트                                 │   │
│  │  "USER'S RELEVANT SCHEDULE FOR TODAY"                         │   │
│  │  + 시뮬레이션 제안 (SIMULATION PRACTICE SUGGESTIONS)           │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 컴포넌트 구성

| 레이어 | 파일 | 역할 |
|--------|------|------|
| Constants | `frontend/src/constants/index.js` | 관심사 카테고리, 키워드 정의 |
| Context | `frontend/src/context/UserSettingsContext.jsx` | 설정 상태 관리 |
| UI | `frontend/src/pages/Settings.jsx` | 관심사 선택 UI |
| API Call | `frontend/src/pages/Call.jsx` | 캘린더 데이터 전송 |
| Backend | `backend/handlers/chat.py` | 필터링 로직, 프롬프트 생성 |

---

## 3. 관심사 카테고리

### 3.1 카테고리 정의

```javascript
// frontend/src/constants/index.js

export const CALENDAR_INTEREST_CATEGORIES = [
  {
    id: 'business',
    label: '비즈니스 미팅',
    labelEn: 'Business Meetings',
    description: '회의, 프레젠테이션, 고객 미팅 등',
    keywords: [...],
    simulationPrompt: 'Practice business meeting phrases...'
  },
  // ... 5개 카테고리
]
```

### 3.2 카테고리별 상세

#### 1) 비즈니스 미팅 (business)

| 항목 | 내용 |
|------|------|
| 설명 | 회의, 프레젠테이션, 고객 미팅 등 |
| 한글 키워드 | 미팅, 회의, 발표, 프레젠테이션, 투자, 바이어, 고객, 클라이언트, 출장, 세미나, 컨퍼런스, PT, 브리핑, 협상, 계약, 파트너 |
| 영문 키워드 | meeting, conference, presentation, client, investor, buyer, business, pitch, negotiation, deal, partner, stakeholder |
| 시뮬레이션 | 비즈니스 미팅 표현, 협상 스킬, 전문적 커뮤니케이션 연습 |

#### 2) 영어 학습/시험 (english_learning)

| 항목 | 내용 |
|------|------|
| 설명 | 영어 수업, 토익, 오픽, 스피킹 등 |
| 한글 키워드 | 영어, 토익, 토플, 오픽, OPIC, 스피킹, 학원, 과외, 어학, 회화, 원어민, 영어수업, 잉글리시 |
| 영문 키워드 | english, toeic, toefl, opic, speaking, lesson, class, tutor |
| 시뮬레이션 | 시험 스타일 질문 연습, 스피킹 유창성 향상 |

#### 3) 면접/커리어 (interview)

| 항목 | 내용 |
|------|------|
| 설명 | 취업 면접, 이직, 커리어 상담 등 |
| 한글 키워드 | 면접, 인터뷰, 이직, 채용, 입사, 자소서, 이력서, 포트폴리오, 커리어, 경력, 헤드헌터, 스카우트 |
| 영문 키워드 | interview, career, job, hiring, resume, cv, portfolio, headhunter, recruiter, application |
| 시뮬레이션 | STAR 방식 면접 질문 연습, 자기소개 |

#### 4) 해외 여행 (travel)

| 항목 | 내용 |
|------|------|
| 설명 | 해외 출장, 여행, 공항, 호텔 등 |
| 한글 키워드 | 여행, 출장, 공항, 비행기, 호텔, 예약, 해외, 외국, 관광, 투어, 항공, 입국, 출국 |
| 영문 키워드 | travel, trip, airport, flight, hotel, booking, tour, abroad, international, vacation |
| 시뮬레이션 | 공항 대화, 호텔 체크인, 길 묻기 연습 |

#### 5) 네트워킹/소셜 (networking)

| 항목 | 내용 |
|------|------|
| 설명 | 외국인과의 모임, 파티, 네트워킹 등 |
| 한글 키워드 | 외국인, 파티, 네트워킹, 모임, 교류, 친목, 소셜, 이벤트, 글로벌, 국제, 외국 친구 |
| 영문 키워드 | foreigner, party, networking, social, event, gathering, meetup, international, global, expat |
| 시뮬레이션 | 캐주얼 대화, 스몰톡, 인맥 형성 |

### 3.3 기본 설정

```javascript
// 새 사용자의 기본 관심사
export const DEFAULT_CALENDAR_INTERESTS = ['business', 'english_learning']
```

---

## 4. 백엔드 필터링 로직

### 4.1 함수 시그니처

```python
# backend/handlers/chat.py

def _get_calendar_prompt(settings):
    """구글 캘린더 컨텍스트 프롬프트 생성 (스마트 필터링 적용)

    Args:
        settings: 사용자 설정 딕셔너리
            - calendarEvents: 캘린더 일정 리스트
            - calendarInterests: 관심사 ID 리스트
            - calendarSmartFilterEnabled: 필터링 활성화 여부

    Returns:
        str: AI 프롬프트에 추가할 캘린더 컨텍스트
    """
```

### 4.2 필터링 알고리즘

```python
def is_relevant_event(title, interests):
    """이벤트가 사용자 관심사와 관련있는지 확인

    1. 이벤트 제목을 소문자로 변환
    2. 사용자가 선택한 관심사 순회
    3. 각 관심사의 키워드와 제목 매칭
    4. 매칭되면 (True, 관심사ID) 반환
    """
    title_lower = title.lower()
    for interest in interests:
        keywords = INTEREST_KEYWORDS.get(interest, [])
        for keyword in keywords:
            if keyword.lower() in title_lower:
                return True, interest
    return False, None
```

### 4.3 처리 흐름

```python
# 1. 설정 로드
calendar_events = settings.get('calendarEvents', [])
user_interests = settings.get('calendarInterests', ['business', 'english_learning'])

# 2. 이벤트 필터링
relevant_events = []
matched_interests = set()

for event in calendar_events[:20]:  # 최대 20개 검토
    title = event.get('title', '')

    is_relevant, matched_interest = is_relevant_event(title, user_interests)
    if is_relevant:
        relevant_events.append(event)
        matched_interests.add(matched_interest)

    if len(relevant_events) >= 5:  # 최대 5개
        break

# 3. 프롬프트 생성
# - 필터링된 일정 목록
# - 매칭된 관심사별 시뮬레이션 제안
```

### 4.4 제한 사항

| 항목 | 제한값 | 설명 |
|------|-------|------|
| 검토 일정 수 | 최대 20개 | API에서 전달받는 최대 일정 |
| 필터링 결과 | 최대 5개 | AI 프롬프트에 포함되는 최대 일정 |
| 키워드 매칭 | 대소문자 무시 | `Meeting` = `meeting` |

---

## 5. 프론트엔드 구현

### 5.1 설정 UI (Settings.jsx)

```jsx
// 캘린더 스마트 필터 섹션
<section className="settings-section">
  <h2 className="section-label">캘린더 스마트 필터</h2>
  <div className="settings-list">
    <div className="settings-item" onClick={() => setShowCalendarModal(true)}>
      <div className="item-left-with-icon">
        <Calendar size={20} color="#8b5cf6" />
        <span className="item-label">학습 관련 일정 필터</span>
      </div>
      <div className="item-right">
        <span className="item-value">{calendarInterests.length}개 선택</span>
        <ChevronRight size={20} />
      </div>
    </div>
  </div>
</section>
```

### 5.2 관심사 선택 모달

```jsx
// 체크박스 형태의 다중 선택
{CALENDAR_INTEREST_CATEGORIES.map(category => (
  <button
    className={`calendar-interest-option ${isSelected ? 'selected' : ''}`}
    onClick={() => {
      const newInterests = isSelected
        ? calendarInterests.filter(id => id !== category.id)
        : [...calendarInterests, category.id]
      setCalendarInterests(newInterests)
      setToStorage('calendarInterests', newInterests)
    }}
  >
    <div className="interest-checkbox">
      {isSelected && <Check size={16} />}
    </div>
    <div className="interest-content">
      <span className="interest-label">{category.label}</span>
      <span className="interest-desc">{category.description}</span>
    </div>
  </button>
))}
```

### 5.3 Context 통합 (UserSettingsContext.jsx)

```javascript
// 캘린더 설정을 settings 객체에 포함
const settings = useMemo(() => {
  const baseSettings = { ...DEFAULT_SETTINGS, ...storedSettings }

  // 캘린더 스마트 필터링 설정 포함
  const calendarInterests = getFromStorage('calendarInterests', ['business', 'english_learning'])
  baseSettings.calendarInterests = calendarInterests
  baseSettings.calendarSmartFilterEnabled = true

  return baseSettings
}, [storedSettings])
```

---

## 6. AI 프롬프트

### 6.1 프롬프트 템플릿

```
=== USER'S RELEVANT SCHEDULE FOR TODAY ===

Current time: {current_time} (Korea Standard Time)

Filtered events (based on user's learning interests):
- 14:00: Meeting with foreign investors
- 20:00: OPIC class

【SIMULATION PRACTICE SUGGESTIONS】
Based on the user's schedule, you can:
- Offer to practice business meeting phrases, negotiation skills, or presentation language.
- Suggest practicing exam-style questions or improving speaking fluency.

IMPORTANT: Proactively offer simulation practice!
Example: "I see you have a meeting with investors at 2 PM. Would you like to practice your pitch or some negotiation phrases before that?"

【HOW TO USE THIS INFORMATION】
1. These events are filtered to match the user's English learning goals
2. Proactively suggest simulation practice for upcoming events
3. Focus on practical preparation that helps the user succeed in these events

【IMPORTANT】
- These are learning-relevant events, not random personal schedules
- Make the conversation practically useful for their upcoming events
- Offer specific phrase practice, role-play, or vocabulary for each event
```

### 6.2 AI 응답 예시

**입력:**
```
캘린더: "14:00 호주 바이어 미팅"
관심사: [business]
```

**AI 응답:**
```
"I see you have a meeting with an Australian buyer at 2 PM!
That's exciting. Would you like to practice some phrases for the meeting?

We could work on:
- Opening greetings and small talk
- Discussing product features and pricing
- Handling objections politely
- Closing the deal

Which area would you like to focus on?"
```

---

## 7. 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `frontend/src/constants/index.js` | 수정 | `CALENDAR_INTEREST_CATEGORIES`, `DEFAULT_CALENDAR_INTERESTS` 추가 |
| `frontend/src/pages/Settings.jsx` | 수정 | 캘린더 스마트 필터 섹션 및 모달 추가 |
| `frontend/src/context/UserSettingsContext.jsx` | 수정 | `calendarInterests` 설정 포함 |
| `backend/handlers/chat.py` | 수정 | `_get_calendar_prompt()` 함수 개선 |

---

## 8. 테스트 시나리오

### 8.1 기본 필터링 테스트

| 일정 | 관심사 | 예상 결과 |
|------|-------|----------|
| "14:00 외국인 투자자 미팅" | business | ✅ 포함 |
| "15:00 집 청소" | business | ❌ 제외 |
| "16:00 토익 학원" | english_learning | ✅ 포함 |
| "19:00 친구 저녁" | business | ❌ 제외 |

### 8.2 복합 관심사 테스트

```
관심사: [business, travel]
일정:
- "09:00 아침 운동" → 제외
- "11:00 Client meeting" → 포함 (business)
- "14:00 공항 출발" → 포함 (travel)
- "18:00 저녁 약속" → 제외
```

### 8.3 시뮬레이션 제안 테스트

```
관심사: [interview]
일정: "14:00 구글 면접"

예상 AI 응답:
"I see you have an interview at Google at 2 PM!
Would you like to do a mock interview session?
I can ask you some common questions and help you practice
your answers using the STAR method."
```

---

## 9. 향후 개선 사항

### 9.1 단기 (Phase 22)
- [ ] 키워드 자동 학습 (사용자가 수동으로 일정 포함/제외 시 학습)
- [ ] 일정별 중요도 점수 부여

### 9.2 중기 (Phase 23)
- [ ] AI가 일정 분석 후 카테고리 자동 추천
- [ ] 시뮬레이션 세션 저장 및 복습

### 9.3 장기
- [ ] 캘린더 일정에서 상대방 정보 추출 (외국인 이름 등)
- [ ] 미팅 참석자 국적 기반 억양 연습 제안

---

## 10. 참고 문서

- `docs/05-prompts/17-CONTEXT-CALENDAR.md` - 기존 캘린더 프롬프트 문서
- `docs/02-features/2026-02-13_PERSONALIZATION_PIPELINE.md` - 개인화 파이프라인
- `frontend/src/utils/googleCalendar.js` - Google Calendar API 유틸리티

---

Copyright 2026 Ringle AI English Learning Project.
