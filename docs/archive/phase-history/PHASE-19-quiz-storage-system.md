# Phase 19: Quiz Storage System (퀴즈 저장 시스템)

**Timeline:** 2026-02-12
**Status:** ✅ Completed
**Impact:** 대화 기반 퀴즈의 영구 저장 및 학습 추적 기능 구현

---

## Overview

이전에는 퀴즈가 매번 on-the-fly로 생성되어 저장되지 않았습니다.
이번 Phase에서 퀴즈 영구 저장 시스템을 구현하여:

1. **자동 생성** - 대화 종료 시 자동으로 퀴즈 생성 및 저장
2. **영구 저장** - DynamoDB에 퀴즈 문제 및 결과 저장
3. **복습 기능** - 틀린 문제 별도 저장으로 복습 가능
4. **학습 추적** - 점수, 정답률, 풀이 시간 등 기록

---

## Architecture

### 데이터 흐름

```
[대화 종료 (6턴+)]
       ↓
[퀴즈 자동 생성]
       ↓
[DynamoDB 저장] ←─── QUIZ#{date}#{quizId}
       ↓
[퀴즈 페이지 로드]
       ↓
[저장된 퀴즈 불러오기]
       ↓
[퀴즈 풀이]
       ↓
[결과 저장] ←─── score, wrongAnswerIndices
       ↓
[틀린 문제 복습용 저장] ←─── REVIEW#{date}#{reviewId}
```

### DynamoDB 스키마

```
퀴즈 데이터:
PK: USER#{userId} 또는 DEVICE#{deviceId}
SK: QUIZ#{date}#{quizId}
{
  quizId: string,
  questions: [...],
  sourceSessionIds: [...],
  source: 'conversation' | 'default',
  status: 'pending' | 'solved',
  score: number | null,
  wrongAnswerIndices: number[],
  createdAt: ISO string,
  solvedAt: ISO string | null,
  accuracy: number,
  ttl: number (90일)
}

복습 문제:
PK: USER#{userId} 또는 DEVICE#{deviceId}
SK: REVIEW#{date}#{reviewId}
{
  reviewId: string,
  questions: [...],  // 틀린 문제만
  sourceQuizId: string,
  status: 'pending',
  ttl: number (30일)
}
```

---

## 구현 상세

### 1. Backend 변경사항

#### 1.1 신규 파일: `backend/handlers/quiz.py` (495줄)

```python
# 주요 핸들러
handle_generate_and_save_quiz(body)   # 퀴즈 생성 및 저장
handle_get_quizzes(body)              # 퀴즈 목록 조회
handle_get_quiz_detail(body)          # 특정 퀴즈 상세
handle_get_pending_quiz(body)         # 미풀이 퀴즈 조회
handle_save_quiz_result(body)         # 결과 저장

# 헬퍼 함수
_generate_quiz_from_messages()        # AI 기반 퀴즈 생성
_get_default_quiz_questions()         # 기본 퀴즈 문제
_save_wrong_questions_for_review()    # 틀린 문제 복습용 저장
_convert_to_dynamodb()                # DynamoDB 타입 변환
```

#### 1.2 수정: `backend/handlers/session.py`

```python
# handle_end_session 함수에 추가
# 6턴 이상 대화 종료 시 퀴즈 자동 생성
if turn_count >= 6:
    from .quiz import handle_generate_and_save_quiz
    quiz_body = {
        'deviceId': device_id,
        'userId': device_id,
        'sessionIds': [session_id],
        'count': 4
    }
    handle_generate_and_save_quiz(quiz_body)
```

#### 1.3 수정: `backend/handlers/__init__.py`

```python
# 새 액션 등록
from .quiz import (
    handle_generate_and_save_quiz,
    handle_get_quizzes,
    handle_get_quiz_detail,
    handle_get_pending_quiz,
    handle_save_quiz_result
)

ACTION_HANDLERS = {
    ...
    'generate_and_save_quiz': handle_generate_and_save_quiz,
    'get_quizzes': handle_get_quizzes,
    'get_quiz_detail': handle_get_quiz_detail,
    'get_pending_quiz': handle_get_pending_quiz,
    'save_quiz_result': handle_save_quiz_result,
}
```

### 2. Frontend 변경사항

#### 2.1 수정: `src/utils/api.js`

```javascript
// 새 API 함수 추가
export async function generateAndSaveQuiz(sessionIds, count = 4)
export async function getQuizzes(options = {})
export async function getQuizDetail(quizId)
export async function getPendingQuiz()
export async function saveQuizResult(quizId, score, total, wrongAnswerIndices)
```

#### 2.2 수정: `src/pages/MorningQuiz.jsx`

```javascript
// 변경된 로직
1. 마운트 시 getPendingQuiz()로 저장된 퀴즈 확인
2. 저장된 퀴즈 있으면 → 해당 퀴즈 사용
3. 없으면 → buildPersonalizedQuiz()로 새로 생성
4. 풀이 완료 시 → saveQuizResult()로 서버에 결과 저장
5. 틀린 문제는 자동으로 REVIEW 테이블에 저장됨
```

---

## API Reference

### POST /api - Quiz Actions

#### generate_and_save_quiz
```json
Request:
{
  "action": "generate_and_save_quiz",
  "userId": "user-123",
  "sessionIds": ["session-1", "session-2"],  // optional
  "count": 4
}

Response:
{
  "quizId": "abc12345",
  "questions": [...],
  "source": "conversation",
  "createdAt": "2026-02-12T14:52:00+09:00",
  "success": true
}
```

#### get_pending_quiz
```json
Request:
{
  "action": "get_pending_quiz",
  "userId": "user-123"
}

Response:
{
  "quiz": {
    "quizId": "abc12345",
    "questions": [...],
    "source": "conversation",
    "createdAt": "2026-02-12T14:52:00+09:00"
  },
  "isToday": true,
  "success": true
}
```

#### save_quiz_result
```json
Request:
{
  "action": "save_quiz_result",
  "userId": "user-123",
  "quizId": "abc12345",
  "score": 3,
  "total": 4,
  "wrongAnswerIndices": [2]
}

Response:
{
  "quizId": "abc12345",
  "score": 3,
  "total": 4,
  "accuracy": 75.0,
  "success": true
}
```

---

## Files Changed

### Backend (3 files)
| File | Change | Lines |
|------|--------|-------|
| `handlers/quiz.py` | 신규 | +495 |
| `handlers/session.py` | 수정 | +20 |
| `handlers/__init__.py` | 수정 | +12 |

### Frontend (2 files)
| File | Change | Lines |
|------|--------|-------|
| `utils/api.js` | 수정 | +85 |
| `pages/MorningQuiz.jsx` | 수정 | +30 |

---

## Testing Checklist

- [x] 6턴 이상 대화 후 종료 시 퀴즈 자동 생성 확인
- [x] 퀴즈 페이지에서 저장된 퀴즈 로드 확인
- [x] 퀴즈 풀이 후 결과 저장 확인
- [x] 틀린 문제 REVIEW 테이블 저장 확인
- [x] Lambda 배포 성공
- [x] S3/CloudFront 배포 성공

---

## Future Improvements

1. **복습 퀴즈 페이지** - REVIEW 테이블의 틀린 문제로 별도 복습 퀴즈
2. **학습 통계 대시보드** - 일별/주별 퀴즈 정답률 추이
3. **스페이스드 리피티션** - 틀린 문제 간격 반복 학습
4. **난이도 적응** - 정답률에 따른 문제 난이도 자동 조절

---

## Deployment

```bash
# Backend (Lambda)
cd backend
zip -r ../lambda-deploy.zip . -x "*.pyc" -x "__pycache__/*"
aws lambda update-function-code --function-name eng-learning-api --zip-file fileb://lambda-deploy.zip

# Frontend (S3 + CloudFront)
npm run build
aws s3 sync dist/ s3://eng-call --delete
aws cloudfront create-invalidation --distribution-id E2EPS9DBLFD0FM --paths "/*"
```

---

## Related Phases

- [Phase 12B: Learning Cycle](./PHASE-12B-learning-cycle.md) - 초기 퀴즈 시스템 구현
- [Phase 18: Backend Refactoring](./PHASE-18-backend-refactoring.md) - handlers 모듈 구조
