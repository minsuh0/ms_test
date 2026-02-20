# Phase 22: Call Page UX 개선

**기간**: 2026-02-14
**상태**: ✅ 완료
**영향**: 전화 화면 UI/UX 전면 개선, VAD 민감도 조정

---

## 목표

1. 텍스트 모드 / 핸즈프리 모드 상호 배타적 동작
2. VAD 민감도 조정 (카페 소음 대응)
3. 불필요한 UI 요소 제거
4. 평가(eval) 문서 구조 생성

---

## 구현 내용

### 1. 텍스트 모드 / 핸즈프리 모드 분리

#### 문제
- 텍스트 모드 ON 상태에서 음성이 자동 전송됨
- 두 모드가 동시에 활성화 가능했음

#### 해결

```javascript
// Call.jsx - 텍스트 모드 ref 추가
const textModeRef = useRef(false)
useEffect(() => { textModeRef.current = showTextInput }, [showTextInput])

// startListening() - 텍스트 모드면 차단
const startListening = () => {
  if (textModeRef.current) {
    console.log('[STT] startListening blocked - text mode is ON')
    return
  }
  // ...
}

// startStreamingSTT() - 텍스트 모드면 차단
const startStreamingSTT = async () => {
  if (textModeRef.current) {
    console.log('[Streaming] Blocked - text mode is ON')
    return
  }
  // ...
}

// 텍스트 모드 ON → 핸즈프리 자동 OFF
const toggleTextInput = () => {
  if (!showTextInput) {
    setHandsFreeMode(false)  // 추가
    // 스트리밍 중지
  }
}
```

---

### 2. VAD 민감도 조정

#### 문제
- 카페 환경에서 배경 소음을 음성으로 오인식
- 임계값 15가 너무 민감함

#### 해결

```javascript
// Call.jsx
// Before
const VAD_THRESHOLD = 15

// After
const VAD_THRESHOLD = 30  // 카페 등 시끄러운 환경 고려
```

---

### 3. UI 요소 정리

#### 삭제된 요소
| 요소 | 삭제 이유 |
|------|----------|
| "생각 중..." 인디케이터 | 불필요 |
| "말해보세요" + 마이크 아이콘 | 불필요 |
| "듣고 있어요..." 텍스트 | 중복 |
| 실시간 음성 텍스트 표시 | 불필요 |

#### 남은 요소
| 모드 | 표시 내용 |
|------|----------|
| 핸즈프리 ON | 파동만 표시 |
| 핸즈프리 OFF | 파동 + ↑ 전송 버튼 |
| 텍스트 모드 | 입력창 + 전송 버튼 |

#### 코드 변경

```jsx
// Before - 복잡한 상태 표시
{!showTextInput && (
  <div className="listening-indicator">
    {isLoading ? (
      <><div className="loading-dots">...</div><p>생각 중...</p></>
    ) : isSpeaking ? (
      <><div className="speaking-waves">...</div><p>{tutorName} 말하는 중...</p></>
    ) : isListening ? (
      <><div className="listening-waves">...</div><p>듣고 있어요...</p></>
    ) : (
      <><div className="mic-ready">...</div><p>말해보세요</p></>
    )}
  </div>
)}

// After - 단순화
{!showTextInput && !isSpeaking && !isLoading && (
  <div className="voice-status-area">
    <div className="listening-waves-center">
      <span></span><span></span><span></span><span></span><span></span>
    </div>
    {!handsFreeMode && (
      <button className="send-arrow-btn" onClick={handleManualSend}>
        <ArrowUp size={20} />
      </button>
    )}
  </div>
)}
```

---

### 4. 설정 네이밍 변경

| Before | After |
|--------|-------|
| 자동 음성 인식 | 핸즈프리 |

```jsx
// 설정 모달
<span className="sheet-item-title">핸즈프리</span>
<span className="sheet-item-desc">말 끝나면 자동 전송 (OFF 시 수동 전송)</span>
```

---

### 5. 평가(Eval) 문서 구조 생성

```
docs/eval/
├── SUMMARY.md           # 총정리
├── vad/                 # 음성 감지
│   └── 2026-02-14.md
├── stt/                 # 음성 인식
│   └── 2026-02-14.md
├── tts/                 # 음성 합성
│   └── 2026-02-14.md
├── ai-response/         # AI 응답 품질
│   └── 2026-02-14.md
└── latency/             # 응답 속도
    └── 2026-02-14.md
```

---

## 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `frontend/src/pages/Call.jsx` | 수정 | 모드 분리, UI 단순화, VAD 조정 |
| `frontend/src/App.css` | 수정 | 새 UI 스타일 추가 |
| `docs/eval/SUMMARY.md` | 신규 | 평가 총정리 문서 |
| `docs/eval/*/2026-02-14.md` | 신규 | 카테고리별 일일 템플릿 |

---

## 설정값 변경 이력

| 설정 | Before | After | 이유 |
|------|--------|-------|------|
| VAD_THRESHOLD | 15 | 30 | 카페 소음 오인식 방지 |

---

## 모드별 동작 정리

### 핸즈프리 ON (기본)
1. AI 말 끝남
2. 파동 표시
3. 사용자 말함
4. 침묵 1.5초 후 자동 전송

### 핸즈프리 OFF
1. AI 말 끝남
2. 파동 + ↑버튼 표시
3. 사용자 말함 (누적)
4. ↑버튼 누르면 전송

### 텍스트 모드
1. 핸즈프리 자동 OFF
2. 음성 인식 완전 중지
3. 입력창으로 타이핑
4. Enter 또는 ↑버튼으로 전송

---

## 다음 단계

- [ ] VAD 임계값 30 다양한 환경 테스트
- [ ] STT 인식률 측정 시작
- [ ] 응답 속도(Latency) 측정

---

## 참고

- `docs/eval/SUMMARY.md` - 평가 기준 및 목표값
- `docs/eval/vad/2026-02-14.md` - VAD 테스트 기록

---

Copyright 2026 Ringle AI English Learning Project.
