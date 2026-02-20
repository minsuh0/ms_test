# Phase 24: 복습 모드 플래시카드 전환

**기간**: 2026-02-14
**상태**: ✅ 완료
**영향**: ReviewCall 페이지 전면 개편 - 실시간 대화 → 플래시카드 형식

---

## 배경

### 문제점
1. 기존 복습 모드는 실시간 AI 대화 방식
2. 음성 인식 + AI 응답으로 복잡하고 불안정
3. "자유 대화" 모드 오류 발생
4. 이모지 아이콘(📝, 🔄, 💬) 사용으로 톤앤매너 불일치

### 해결 방향
- 플래시카드 형식으로 단순화
- 오프라인에서도 작동 가능
- API 의존성 최소화
- Lucide 아이콘으로 통일

---

## 구현 내용

### 1단계: 이모지 → Lucide 아이콘 전환

#### Before (이모지 기반 모드 선택)
```jsx
const REVIEW_MODES = [
  { id: 'grammar', icon: '📝', title: '문법 교정 연습' },
  { id: 'expression', icon: '🔄', title: '표현 바꿔 말하기' },
  { id: 'free', icon: '💬', title: '자유 대화' }
]

// 렌더링
<span className="rc-mode-icon">{mode.icon}</span>
```

#### After (Lucide 아이콘)
```jsx
import { FileText, RefreshCw, MessageCircle } from 'lucide-react'

const REVIEW_MODES = [
  { id: 'grammar', Icon: FileText, title: '문법 교정 연습' },
  { id: 'expression', Icon: RefreshCw, title: '표현 바꿔 말하기' },
  { id: 'free', Icon: MessageCircle, title: '자유 대화' }
]

// 렌더링
<div className="rc-mode-icon">
  <mode.Icon size={22} />
</div>
```

#### CSS 변경
```css
/* Before - 이모지 스타일 */
.rc-mode-icon {
  font-size: 28px;
  display: block;
  margin-bottom: 12px;
}

/* After - 아이콘 박스 스타일 */
.rc-mode-icon {
  width: 48px;
  height: 48px;
  background: #f5f5f5;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #111;
}
```

---

### 2단계: 자유 대화 모드 삭제

#### 삭제 이유
- 실시간 AI 대화 불안정
- 음성 인식 오류 빈번
- 복습 목적에 맞지 않음

#### 변경사항
```jsx
// Before: 3개 모드
const REVIEW_MODES = [
  { id: 'grammar', ... },
  { id: 'expression', ... },
  { id: 'free', ... }  // 삭제
]

// After: 2개 모드
const REVIEW_MODES = [
  { id: 'grammar', ... },
  { id: 'expression', ... }
]
```

---

### 3단계: 플래시카드 형식으로 전면 개편

#### 새로운 UI 구조

```
┌─────────────────────────────┐
│    ←     복습       1/3     │  헤더
│  ━━━━━━━━━━░░░░░░░░░░░░░░  │  진행 바
│                             │
│  ┌───────────────────────┐  │
│  │    올바른 표현         │  │
│  │                       │  │  플래시카드
│  │  She doesn't like     │  │  (탭하여 뒤집기)
│  │      coffee.          │  │
│  │                       │  │
│  │    탭하여 뒤집기       │  │
│  └───────────────────────┘  │
│                             │
│  ┌─────────┐ ┌─────────┐   │
│  │    ✗    │ │    ✓    │   │  액션 버튼
│  │  몰라요  │ │  알아요  │   │
│  └─────────┘ └─────────┘   │
└─────────────────────────────┘
```

#### 카드 뒤집기 (3D 효과)
```css
.rc-card-area {
  perspective: 1000px;
}

.rc-flashcard {
  transform-style: preserve-3d;
  transition: transform 0.5s ease;
}

.rc-flashcard.flipped {
  transform: rotateY(180deg);
}

.rc-card-front,
.rc-card-back {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.rc-card-back {
  transform: rotateY(180deg);
}
```

#### 카드 앞면/뒷면 구성

| 면 | 내용 |
|---|------|
| 앞면 | 올바른 표현 (corrected) |
| 뒷면 | 원래 표현 (original) + 설명 |

---

### 4단계: 완료 화면

```
┌─────────────────────────────┐
│                             │
│           🏆               │
│                             │
│        잘했어요!            │
│                             │
│    3개 중 2개 기억          │
│                             │
│          67%               │
│                             │
│  ┌─────────┐ ┌─────────┐   │
│  │ 다시하기 │ │  완료   │   │
│  └─────────┘ └─────────┘   │
└─────────────────────────────┘
```

---

## 데이터 흐름

### 카드 데이터 로드
```javascript
useEffect(() => {
  const loadCards = async () => {
    // 1. 세션 교정 데이터 로드 시도
    await loadRecentCorrections()
    const cached = getFromStorage('quiz_corrections_cache', null)

    if (cached?.corrections?.length > 0) {
      // 세션 데이터 사용
      const flashcards = cached.corrections.map(c => ({
        front: c.corrected || c.correct,
        back: c.original || c.wrong,
        explanation: c.explanation
      }))
      setCards(flashcards)
    } else {
      // 기본 카드 사용
      setCards(DEFAULT_CARDS)
    }
  }
  loadCards()
}, [])
```

### 기본 카드 데이터
```javascript
const DEFAULT_CARDS = [
  {
    front: "She doesn't like coffee.",
    back: "She don't like coffee.",
    explanation: "3인칭 단수 주어에는 doesn't를 사용합니다."
  },
  {
    front: "I have been working here for five years.",
    back: "I am working here for five years.",
    explanation: "기간을 나타낼 때는 현재완료 진행형을 사용합니다."
  },
  {
    front: "I agree with you.",
    back: "I am agree with you.",
    explanation: "agree는 동사이므로 be동사 없이 사용합니다."
  }
]
```

---

## 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `frontend/src/pages/ReviewCall.jsx` | 전면 재작성 | 플래시카드 형식으로 변경 |
| `frontend/src/pages/ReviewCall.css` | 전면 재작성 | 플래시카드 스타일링 |

---

## 삭제된 기능

| 기능 | 삭제 이유 |
|------|----------|
| 실시간 음성 인식 | 불안정, 복잡 |
| AI 대화 응답 | API 의존성 높음 |
| 자유 대화 모드 | 오류 빈번 |
| 문법 교정 실시간 피드백 | 복잡도 높음 |
| 표현 바꿔 말하기 실시간 | 복잡도 높음 |

---

## 삭제된 imports

```javascript
// Before
import { ArrowLeft, Mic, MicOff, Play, Pause, CheckCircle, FileText, RefreshCw, MessageCircle } from 'lucide-react'
import { sendMessage, textToSpeech, playAudioBase64, speakWithBrowserTTS } from '../utils/api'
import { saveReviewResult, generateReviewSettingsFromCall, loadRecentCorrections } from '../utils/learningCycle'

// After
import { ArrowLeft, RotateCcw, Check, X, Trophy } from 'lucide-react'
import { loadRecentCorrections } from '../utils/learningCycle'
```

---

## 기대 효과

| 항목 | Before | After |
|------|--------|-------|
| API 호출 | 매 응답마다 | 초기 로드 1회 |
| 오프라인 지원 | ❌ | ✅ (기본 카드) |
| 복잡도 | 높음 | 낮음 |
| 안정성 | 낮음 | 높음 |
| UX | 복잡 | 단순/직관적 |

---

## 플래시카드 상태 관리

```javascript
const [cards, setCards] = useState([])          // 카드 목록
const [currentIndex, setCurrentIndex] = useState(0)  // 현재 카드
const [isFlipped, setIsFlipped] = useState(false)    // 뒤집힘 여부
const [results, setResults] = useState({ known: 0, unknown: 0 })  // 결과
const [isComplete, setIsComplete] = useState(false)  // 완료 여부
```

---

## 햅틱 피드백

| 액션 | 햅틱 |
|------|------|
| 카드 탭 (뒤집기) | `haptic.light()` |
| 알아요 버튼 | `haptic.success()` |
| 몰라요 버튼 | `haptic.light()` |
| 다시 하기 | `haptic.medium()` |
| 뒤로가기 | `haptic.light()` |

---

## 다음 단계

- [ ] 틀린 카드만 다시 보기 기능
- [ ] 카드 셔플 옵션
- [ ] 학습 기록 저장
- [ ] 스와이프 제스처 (좌/우)

---

## 참고

- Phase 23: UI 정리 및 캘린더 단순화 (동일 날짜)
- Phase 22: Call Page UX 개선 (동일 날짜)

---

Copyright 2026 Ringle AI English Learning Project.
