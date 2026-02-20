# 06. 사용자 정보 추출 프롬프트

> **프롬프트명**: `USER_INFO_EXTRACTION_PROMPT`
> **소스 파일**: `backend/prompts/analysis.py`
> **사용 위치**: `backend/handlers/memory.py` - `handle_extract_user_info()`

---

## 용도

대화에서 사용자가 언급한 개인 정보를 자동 추출.
추출된 정보는 사용자 메모리에 저장되어 다음 대화에서 활용.

---

## 변수

| 변수명 | 설명 |
|--------|------|
| `{conversation}` | 전체 대화 내용 |

---

## 프롬프트 원문

```
Analyze the following conversation between a user and an AI tutor.
Extract any personal information the user revealed about themselves.

Conversation:
{conversation}

Extract and return a JSON object with any of these fields that the user explicitly mentioned:
{
  "name": "user's name if mentioned",
  "job": "user's job or occupation",
  "company": "company name if mentioned",
  "interests": ["list of interests or hobbies"],
  "goals": ["learning goals or reasons for learning English"],
  "location": "city or country if mentioned",
  "family": "any family information mentioned",
  "education": "education background if mentioned",
  "other": ["other notable personal information"]
}

Rules:
1. Only include fields that were EXPLICITLY mentioned by the user
2. Do not guess or infer information
3. If a field was not mentioned, do not include it in the response
4. Return ONLY valid JSON, no other text
5. If no personal information was shared, return: {"no_info": true}
```

---

## 추출 가능 필드

| 필드 | 설명 | 예시 |
|------|------|------|
| `name` | 이름 | "My name is John" |
| `job` | 직업 | "I'm a software engineer" |
| `company` | 회사 | "I work at Samsung" |
| `interests` | 관심사/취미 | "I like playing guitar" |
| `goals` | 학습 목표 | "I want to improve my speaking" |
| `location` | 위치 | "I live in Seoul" |
| `family` | 가족 정보 | "I have two kids" |
| `education` | 학력 | "I graduated from Seoul University" |
| `other` | 기타 | 기타 개인 정보 |

---

## 핵심 규칙

### 1. 명시적 언급만 추출
```
✅ User: "I'm a teacher" → job: "teacher"
❌ User: "I go to school" → job 추론 금지
```

### 2. 추측 금지
```
✅ User: "My name is Sarah" → name: "Sarah"
❌ User: "Call me anytime" → name 추론 금지
```

### 3. 언급 없으면 필드 생략
```
// 이름만 언급한 경우
{
  "name": "John"
}
// job, company 등은 포함하지 않음
```

---

## 출력 예시

### 정보가 있는 경우
```json
{
  "name": "John",
  "job": "software engineer",
  "company": "Google",
  "interests": ["hiking", "photography"],
  "location": "Seoul"
}
```

### 정보가 없는 경우
```json
{
  "no_info": true
}
```

---

## 사용 흐름

```
1. 대화 종료
2. handle_extract_user_info() 호출
3. AI가 대화에서 정보 추출
4. null/빈값 필터링
5. 기존 메모리와 병합 (handle_save_user_memory)
6. DynamoDB에 저장
7. 다음 대화에서 활용
```

---

## 체크포인트

| # | 체크 항목 | 상태 |
|---|----------|------|
| 1 | 명시적 언급만 추출하는가? | ☐ |
| 2 | 추측/추론을 하지 않는가? | ☐ |
| 3 | 언급 없는 필드는 생략하는가? | ☐ |
| 4 | 정보 없을 때 no_info: true 반환하는가? | ☐ |
| 5 | 추출 후 자동 저장되는가? | ☐ |
