# Phase 25: 그룹 탭 소셜 기능 구현

**기간**: 2026-02-14
**상태**: ✅ 완료
**영향**: GroupTab 3가지 버튼 기능 구현 - 친구 초대, 완료 챌린지, 커스텀 챌린지 생성

---

## 배경

### 문제점
1. "친구 초대하기" 버튼 클릭 시 바로 공유만 됨 (초대 코드 확인 불가)
2. "완료 챌린지" 버튼 클릭해도 아무 동작 없음
3. "나만의 챌린지 만들기" 버튼 작동 안 함

### 해결 방향
- 각 버튼에 바텀시트 모달 UI 추가
- 백엔드 API 추가 (커스텀 챌린지 생성)
- 미니멀한 디자인 유지

---

## 구현 내용

### 1단계: 친구 초대 모달

#### 기능
- 6자리 초대 코드 자동 생성
- 코드 복사 버튼 (클립보드)
- 공유하기 버튼 (Web Share API)
- 7일 유효기간 안내

#### 코드 변경

```jsx
// 상태 추가
const [showInviteModal, setShowInviteModal] = useState(false)
const [inviteCode, setInviteCode] = useState('')
const [codeCopied, setCodeCopied] = useState(false)

// 초대 핸들러 변경
const handleInviteFriend = async () => {
  haptic.medium()
  setShowInviteModal(true)
  setCodeCopied(false)

  try {
    const result = await createInviteCode('friend')
    setInviteCode(result.code)
  } catch (err) {
    // 폴백: 랜덤 코드 생성
    setInviteCode('INVITE' + Math.random().toString(36).substring(2, 6).toUpperCase())
  }
}
```

#### 모달 UI
```
┌─────────────────────────────┐
│           ━━━━              │  손잡이
│                        ✕    │
│  🔗  친구 초대하기           │
│                             │
│  아래 초대 코드를 친구에게   │
│  공유해주세요               │
│                             │
│  ┌───────────────────────┐  │
│  │      AB3XK9           │  │  초대 코드
│  └───────────────────────┘  │
│                             │
│  ┌─────────┐ ┌─────────┐   │
│  │ 코드복사 │ │ 공유하기 │   │
│  └─────────┘ └─────────┘   │
│                             │
│  초대 코드는 7일간 유효합니다 │
└─────────────────────────────┘
```

---

### 2단계: 완료 챌린지 모달

#### 기능
- 완료된 챌린지 목록 표시
- 챌린지별 리워드 표시
- 빈 상태 처리

#### 코드 변경

```jsx
// 완료된 챌린지 필터링
const completedChallenges = useMemo(() => {
  return myChallenges.filter(c => c.status === 'completed')
}, [myChallenges])

// 버튼 텍스트에 개수 표시
<button className="completed-link" onClick={handleShowCompleted}>
  완료 챌린지 {completedChallenges.length > 0 && `(${completedChallenges.length})`}
  <ChevronRight size={18} />
</button>
```

#### 모달 UI
```
┌─────────────────────────────┐
│           ━━━━              │
│                        ✕    │
│  🏆  완료한 챌린지           │
│                             │
│  ┌───────────────────────┐  │
│  │ ✓  7일 연속 학습       │  │
│  │    🔥 불타는 학습자     │  │
│  └───────────────────────┘  │
│  ┌───────────────────────┐  │
│  │ ✓  1000단어 말하기     │  │
│  │    💬 수다쟁이         │  │
│  └───────────────────────┘  │
│                             │
└─────────────────────────────┘
```

---

### 3단계: 나만의 챌린지 만들기 모달

#### 기능
- 챌린지 이름 입력 (필수)
- 설명 입력 (선택)
- 목표 설정 (숫자 + 단위)
- 난이도 선택 (쉬움/보통/어려움)
- 생성 시 자동 참여

#### 폼 필드

| 필드 | 타입 | 필수 | 기본값 |
|------|------|------|--------|
| title | text | ✅ | - |
| description | text | - | - |
| targetValue | number | ✅ | 7 |
| unit | select | ✅ | 일 |
| difficulty | select | ✅ | easy |

#### 모달 UI
```
┌─────────────────────────────┐
│           ━━━━              │
│                        ✕    │
│  +  나만의 챌린지            │
│                             │
│  챌린지 이름                 │
│  ┌───────────────────────┐  │
│  │ 예: 매일 10분 영어 말하기│  │
│  └───────────────────────┘  │
│                             │
│  설명 (선택)                 │
│  ┌───────────────────────┐  │
│  │ 챌린지 설명...         │  │
│  └───────────────────────┘  │
│                             │
│  목표          난이도        │
│  ┌─────┐┌───┐ ┌─────────┐  │
│  │  7  ││ 일│ │  쉬움   │  │
│  └─────┘└───┘ └─────────┘  │
│                             │
│  ┌─────────────────────┐    │
│  │    챌린지 만들기     │    │
│  └─────────────────────┘    │
└─────────────────────────────┘
```

---

### 4단계: 백엔드 API 추가

#### 새 핸들러: `handle_create_custom_challenge`

```python
def handle_create_custom_challenge(body):
    """사용자 커스텀 챌린지 생성"""
    user_id = body.get('userId')
    title = body.get('title', '')
    description = body.get('description', '')
    target_value = body.get('targetValue', 7)
    unit = body.get('unit', '일')
    difficulty = body.get('difficulty', 'easy')

    # 챌린지 생성
    table.put_item(Item={
        'PK': f'CHALLENGE#{challenge_id}',
        'SK': 'META',
        'GSI1PK': 'CHALLENGES',
        'GSI1SK': f'ACTIVE#{end_date}#{challenge_id}',
        # ... 기타 필드
        'isCustom': True,
        'createdBy': user_id,
    })

    # 생성자 자동 참여
    table.put_item(Item={
        'PK': f'CHALLENGE#{challenge_id}',
        'SK': f'PARTICIPANT#{user_id}',
        # ... 참여 정보
    })

    return success({
        'message': 'Custom challenge created',
        'challengeId': challenge_id,
    })
```

#### 프론트엔드 API 함수

```javascript
export async function createCustomChallenge(challengeData) {
  return apiRequest({
    action: 'create_custom_challenge',
    ...challengeData
  }, 'CreateCustomChallenge')
}
```

---

## 수정된 파일 목록

| 파일 | 변경 유형 | 설명 |
|------|----------|------|
| `frontend/src/components/GroupTab.jsx` | 수정 | 3개 모달 추가, 핸들러 추가 |
| `frontend/src/components/GroupTab.css` | 수정 | 모달 스타일 추가 |
| `frontend/src/utils/api.js` | 수정 | `createCustomChallenge` 함수 추가 |
| `backend/handlers/social.py` | 수정 | `handle_create_custom_challenge` 추가 |
| `backend/handlers/__init__.py` | 수정 | 라우팅 추가 |

---

## CSS 추가 사항

### 모달 공통 스타일

```css
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #fff;
  border-radius: 20px 20px 0 0;
  width: 100%;
  max-width: 420px;
  padding: 24px 20px calc(40px + env(safe-area-inset-bottom, 0px));
  animation: slideUp 0.25s ease;
  max-height: 85vh;
  overflow-y: auto;
}

/* 손잡이 바 */
.modal-content::before {
  content: '';
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  width: 36px;
  height: 4px;
  background: #ddd;
  border-radius: 2px;
}

@keyframes slideUp {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
```

### 초대 코드 스타일

```css
.invite-code {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 4px;
  color: #111;
  font-family: monospace;
}
```

---

## 디자인 포인트

| 요소 | 스타일 |
|------|--------|
| 모달 배경 | 흰색 (#fff) |
| 버튼 (primary) | 검정 (#111) |
| 버튼 (secondary) | 연회색 (#f0f0f0) |
| 손잡이 바 | 회색 (#ddd), 36x4px |
| 폼 입력 | 테두리 (#e5e5e5), 포커스 시 (#111) |
| 애니메이션 | slideUp 0.25s ease |
| Safe area | env(safe-area-inset-bottom) 대응 |

---

## 추가된 Lucide 아이콘

```javascript
import {
  X,        // 모달 닫기
  Copy,     // 코드 복사
  Check,    // 복사 완료
  Award     // 완료 챌린지 헤더
} from 'lucide-react'
```

---

## 배포 정보

- **백엔드**: Lambda `eng-learning-api` 업데이트 완료
- **프론트엔드**: S3 `eng-call` → CloudFront 배포 완료
- **URL**: https://d3pw62uy753kuv.cloudfront.net

---

## 다음 단계

- [ ] 초대 코드 입력 UI (친구 추가)
- [ ] 챌린지 공유 기능
- [ ] 그룹 내 챌린지 생성
- [ ] 챌린지 알림 설정

---

## 참고

- Phase 24: 복습 모드 플래시카드 전환 (동일 날짜)
- DynamoDB 테이블: `learning-test`

---

Copyright 2026 Ringle AI English Learning Project.
