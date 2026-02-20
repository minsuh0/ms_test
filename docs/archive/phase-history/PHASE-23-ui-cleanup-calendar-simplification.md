# Phase 23: UI 정리 및 캘린더 단순화

**기간**: 2026-02-14
**상태**: ✅ 완료
**영향**: Result/Script 페이지 정리, 스케줄 탭 재구성, 구글 캘린더 자동 기록 제거

---

## 목표

1. Result 페이지 불필요한 버튼 제거
2. Script 페이지 이모지 제거
3. 스케줄 탭 순서 변경 (피그마 디자인 반영)
4. 구글 캘린더 자동 기록 기능 제거

---

## 구현 내용

### 1. Result 페이지 버튼 정리

#### 삭제된 요소

| 요소 | 삭제 이유 |
|------|----------|
| "틀린 표현 바로 연습" 버튼 | 미구현 기능 |
| "다음 전화 예약" 버튼 | 불필요 |
| `handlePractice` 함수 | 미사용 |
| `Calendar` import | 미사용 |

#### 코드 변경

```jsx
// Before
<button className="action-card" onClick={handlePractice}>
  <div className="action-icon practice">
    <span className="practice-badge">3</span>
  </div>
  <div className="action-content">
    <span className="action-title">틀린 표현 바로 연습</span>
    <span className="action-desc">핵심 표현 3개 빠르게 복습</span>
  </div>
</button>

<button className="secondary-btn" onClick={() => navigate('/settings/schedule')}>
  <Calendar size={18} />
  다음 전화 예약
</button>

// After - 삭제됨
```

---

### 2. Script 페이지 이모지 제거

#### 변경된 아이콘

| Before | After | 용도 |
|--------|-------|------|
| 🗑️ | − | 군더더기 표현 제거 |
| ✂️ | × | 반복 단어 정리 |
| 🔤 | Aa | 대소문자 수정 |
| 🔠 | Aa | 문장 시작 대문자 |
| ✨ | (삭제) | "개선된 부분" 타이틀 |

#### 아이콘 스타일 변경

```css
/* Before */
.improvement-icon {
  font-size: 16px;
  width: 24px;
}

/* After - 박스 스타일 */
.improvement-icon {
  font-size: 12px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #e5e7eb;
  border-radius: 6px;
  color: #6b7280;
  font-weight: 600;
}
```

---

### 3. 스케줄 탭 순서 변경

#### Before
1. 구글 캘린더 오늘 일정
2. GoogleCalendarSection (연동)
3. LearningCalendar (월간)
4. DailyScheduleInput (일정 입력)

#### After (피그마 디자인 반영)
1. DailyScheduleInput (오늘의 일정)
2. LearningCalendar (월간 캘린더)
3. 선택된 날짜 학습 내역
4. GoogleCalendarSection (캘린더 연동)

---

### 4. 구글 캘린더 자동 기록 제거

#### 문제
- 전화할 때마다 구글 캘린더에 이벤트 생성
- 퀴즈/수업/복습 완료 시 모두 기록
- 캘린더가 학습 기록으로 가득 참

#### 해결

**Result.jsx - 자동 기록 코드 제거**
```javascript
// Before
const addCalendarEvent = async () => {
  if (isGoogleCalendarConnected() && result) {
    await addCompletedLearningEvent('call', duration)
  }
}
addCalendarEvent()

// After - 삭제됨
```

**GoogleCalendarSection.jsx - 연동 기능 섹션 제거**
```jsx
// Before
{isConnected && (
  <div className="calendar-features">
    <h4>연동 기능</h4>
    <ul>
      <li>🌅 모닝 퀴즈 완료 → 캘린더에 기록</li>
      <li>📞 AI 수업 완료 → 캘린더에 기록</li>
      <li>💪 복습 완료 → 캘린더에 기록</li>
    </ul>
  </div>
)}

// After - 삭제됨
```

**설명 텍스트 변경**
| Before | After |
|--------|-------|
| 학습 기록을 구글 캘린더에 자동으로 추가합니다 | 오늘의 일정을 구글 캘린더에서 불러옵니다 |
| 학습 완료 시 자동으로 기록됩니다 | 오늘의 일정을 확인할 수 있습니다 |

---

### 5. 구글 캘린더 UI 폰트 조정

#### 문제
- "Google Calendar 연결됨" 텍스트가 줄바꿈됨

#### 해결

```css
/* Before */
.google-icon { width: 44px; height: 44px; }
.connection-status { font-size: 15px; }
.connection-hint { font-size: 13px; }

/* After */
.google-icon { width: 36px; height: 36px; }
.google-icon svg { width: 20px; height: 20px; }
.connection-status { font-size: 13px; }
.connection-hint { font-size: 12px; }
```

---

## 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `frontend/src/pages/Result.jsx` | 수정 | 버튼 삭제, 자동 기록 제거 |
| `frontend/src/pages/Script.jsx` | 수정 | 이모지 제거, 아이콘 스타일 변경 |
| `frontend/src/pages/Home.jsx` | 수정 | 스케줄 탭 순서 변경 |
| `frontend/src/pages/Call.jsx` | 수정 | 연습하기 버튼 삭제 |
| `frontend/src/components/GoogleCalendarSection.jsx` | 수정 | 연동 기능 섹션 제거 |
| `frontend/src/components/GoogleCalendarSection.css` | 수정 | 폰트/아이콘 크기 조정 |

---

## 삭제된 기능

| 기능 | 삭제 이유 |
|------|----------|
| 구글 캘린더 학습 자동 기록 | 캘린더 과부하 |
| "틀린 표현 바로 연습" | 미구현 |
| "다음 전화 예약" | 불필요 |
| 패러프레이징 "연습하기" 버튼 | 미구현 |

---

## 다음 단계

- [ ] 학습 캘린더(LearningCalendar)에 전화 횟수 표시 개선
- [ ] 구글 캘린더 일정 불러오기 기능 확인

---

## 참고

- Phase 22: Call Page UX 개선 (동일 날짜)
- 피그마 디자인: 스케줄 탭 레이아웃

---

Copyright 2026 Ringle AI English Learning Project.
