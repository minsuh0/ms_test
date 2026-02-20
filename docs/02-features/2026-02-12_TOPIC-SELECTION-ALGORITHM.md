# 대화 주제 선택 알고리즘

> **버전:** 1.0
> **최종 수정일:** 2026-02-12
> **담당:** 프론트엔드 / 백엔드 공통

---

## 개요

사용자가 AI 튜터와 통화를 시작할 때, 대화 주제가 어떻게 결정되는지에 대한 알고리즘입니다.
사용자 설정 상태에 따라 4가지 유형으로 분류되며, 각 유형별로 다른 대화 시작 로직이 적용됩니다.

---

## 사용자 설정 옵션

### 1. 커리큘럼 (Curriculum)
- **위치:** 설정 > 커리큘럼 설정 (`/settings/curriculum`)
- **설명:** 미리 정의된 대화 주제 카테고리 선택
- **옵션:** YouTube, 여행, 일상/취미, 음식/요리, 직장/커리어, 기술/트렌드, 교육/자기계발, 건강/운동, 문화/예술, 뉴스/시사

### 2. 내 맞춤 대화 입력하기 (Custom Scenario)
- **위치:** 홈 > 커스텀 시나리오 (`/custom-scenario`)
- **설명:** 사용자가 직접 원하는 대화 상황/시나리오를 텍스트로 입력
- **예시:** "해외 출장 중 공항에서 비행기를 놓친 상황"

### 3. 맞춤형 대화 설정 (Conversation Profile)
- **위치:** 설정 > 대화 프로필 (`/settings/conversation-profile`)
- **설명:** 사용자의 관심사, 직업, 학습 목표 등 프로필 기반 개인화

---

## 유형 분류

```
┌─────────────────────────────────────────────────────────────────┐
│                    대화 주제 선택 알고리즘                        │
│                     (우선순위 포함)                              │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              │                               │
      ┌───────▼───────┐             ┌─────────▼─────────┐
      │ 대화 주제 설정  │             │ 대화 주제를 설정하지 │
      │               │             │    않은 경우        │
      └───────────────┘             └─────────┬─────────┘
                                              │
        ┌──────────┬──────────┬──────────────┤
        │          │          │              │
   ┌────▼────┐ ┌───▼───┐ ┌───▼────┐  ┌──────▼──────┐
   │ 유형 1   │ │ 유형 2 │ │ 유형 3  │  │   유형 4    │
   │         │ │       │ │        │  │            │
   │ 설정 X  │ │커리큘럼│ │커리큘럼 │  │ 맞춤 대화만 │
   │         │ │  만   │ │   +    │  │            │
   │         │ │       │ │맞춤대화 │  │            │
   └─────────┘ └───────┘ └────────┘  └────────────┘
```

---

## 유형별 상세 설명

### 유형 1: 아무 설정도 하지 않은 경우

| 항목 | 내용 |
|------|------|
| **조건** | 커리큘럼 미선택 AND 맞춤 대화 미입력 |
| **대상** | 첫 사용자 또는 설정을 건너뛴 사용자 |
| **동작** | 기본 일상 대화 (Daily Conversation) |

**적용 로직:**
```javascript
if (!hasCurriculum && !hasCustomScenario) {
  topic = 'daily'  // 기본값
  systemPrompt = DEFAULT_DAILY_PROMPT
}
```

**대화 시작 예시:**
> "Hi! How are you doing today? What's been going on in your life?"

---

### 유형 2: 커리큘럼만 선택한 경우

| 항목 | 내용 |
|------|------|
| **조건** | 커리큘럼 선택 O, 맞춤 대화 미입력 |
| **대상** | 특정 주제로 학습하고 싶은 사용자 |
| **동작** | 선택한 커리큘럼 주제로 대화 시작 |

**적용 로직:**
```javascript
if (hasCurriculum && !hasCustomScenario) {
  topic = selectedCurriculum  // 예: 'travel', 'business'
  systemPrompt = CURRICULUM_PROMPTS[topic]
}
```

**커리큘럼별 대화 시작 예시:**

| 커리큘럼 | 시작 멘트 |
|----------|-----------|
| 여행 | "Have you traveled anywhere interesting recently? I'd love to hear about your experiences!" |
| 직장/커리어 | "How's work going these days? Any exciting projects you're working on?" |
| 음식/요리 | "Do you enjoy cooking? What's your favorite dish to make at home?" |
| 기술/트렌드 | "Have you seen any cool new tech lately? What do you think about AI?" |

---

### 유형 3: 커리큘럼 + 맞춤 대화 모두 선택한 경우

| 항목 | 내용 |
|------|------|
| **조건** | 커리큘럼 선택 O, 맞춤 대화 입력 O |
| **대상** | 특정 주제 내에서 구체적 상황을 원하는 사용자 |
| **동작** | **맞춤 대화 우선** (커리큘럼은 보조 컨텍스트) |
| **우선순위** | 맞춤 대화 > 커리큘럼 |

**적용 로직:**
```javascript
if (hasCurriculum && hasCustomScenario) {
  // 맞춤 대화가 우선
  scenario = customScenario
  // 커리큘럼은 백그라운드 컨텍스트로 활용
  backgroundContext = selectedCurriculum
  systemPrompt = buildCustomPrompt(scenario, backgroundContext)
}
```

**예시:**
- 커리큘럼: "직장/커리어"
- 맞춤 대화: "연봉 협상 면담 상황"
- 결과: 직장 관련 어휘와 연봉 협상 시나리오 결합

---

### 유형 4: 맞춤 대화만 입력한 경우

| 항목 | 내용 |
|------|------|
| **조건** | 커리큘럼 미선택, 맞춤 대화 입력 O |
| **대상** | 특정 상황 연습만 원하는 사용자 |
| **동작** | 입력한 시나리오 기반 롤플레이 |

**적용 로직:**
```javascript
if (!hasCurriculum && hasCustomScenario) {
  scenario = customScenario
  systemPrompt = buildRoleplayPrompt(scenario)
}
```

**대화 시작 예시:**
- 입력: "카페에서 음료 주문하기"
- 시작: "Welcome to our café! What can I get for you today?"

---

## 우선순위 규칙

```
우선순위: 맞춤 대화 > 커리큘럼 > 기본값

1순위: 맞춤 대화 (Custom Scenario)
       - 사용자가 직접 입력한 시나리오가 가장 높은 우선순위

2순위: 커리큘럼 (Curriculum)
       - 맞춤 대화가 없을 때 커리큘럼 주제 적용

3순위: 기본값 (Default)
       - 아무 설정도 없으면 일상 대화
```

---

## 설정 판별 로직

### 프론트엔드 (React)

```javascript
// src/utils/topicSelector.js

export function determineTopicType(settings) {
  const hasCurriculum = settings.curriculum && settings.curriculum.length > 0
  const hasCustomScenario = settings.customScenario && settings.customScenario.trim() !== ''

  if (!hasCurriculum && !hasCustomScenario) {
    return { type: 1, topic: 'daily', scenario: null }
  }

  if (hasCurriculum && !hasCustomScenario) {
    return { type: 2, topic: settings.curriculum[0], scenario: null }
  }

  if (hasCurriculum && hasCustomScenario) {
    return {
      type: 3,
      topic: settings.curriculum[0],
      scenario: settings.customScenario,
      priority: 'scenario'  // 맞춤 대화 우선
    }
  }

  if (!hasCurriculum && hasCustomScenario) {
    return { type: 4, topic: null, scenario: settings.customScenario }
  }
}

export function buildSystemPrompt(topicConfig) {
  switch (topicConfig.type) {
    case 1:
      return PROMPTS.DAILY_CONVERSATION
    case 2:
      return PROMPTS.CURRICULUM[topicConfig.topic]
    case 3:
      return buildCombinedPrompt(topicConfig.scenario, topicConfig.topic)
    case 4:
      return buildScenarioPrompt(topicConfig.scenario)
    default:
      return PROMPTS.DAILY_CONVERSATION
  }
}
```

### 백엔드 (Python/Lambda)

```python
# backend/handlers/chat.py

def determine_topic_type(settings):
    """대화 주제 유형 판별"""
    curriculum = settings.get('curriculum', [])
    custom_scenario = settings.get('customScenario', '').strip()

    has_curriculum = len(curriculum) > 0
    has_scenario = len(custom_scenario) > 0

    if not has_curriculum and not has_scenario:
        return {'type': 1, 'topic': 'daily', 'scenario': None}

    if has_curriculum and not has_scenario:
        return {'type': 2, 'topic': curriculum[0], 'scenario': None}

    if has_curriculum and has_scenario:
        return {
            'type': 3,
            'topic': curriculum[0],
            'scenario': custom_scenario,
            'priority': 'scenario'
        }

    if not has_curriculum and has_scenario:
        return {'type': 4, 'topic': None, 'scenario': custom_scenario}


def build_system_prompt(topic_config):
    """유형별 시스템 프롬프트 생성"""
    prompt_type = topic_config['type']

    if prompt_type == 1:
        return DAILY_CONVERSATION_PROMPT
    elif prompt_type == 2:
        return CURRICULUM_PROMPTS.get(topic_config['topic'], DAILY_CONVERSATION_PROMPT)
    elif prompt_type == 3:
        # 맞춤 대화 우선, 커리큘럼은 컨텍스트
        base_prompt = SCENARIO_PROMPT_TEMPLATE.format(
            scenario=topic_config['scenario']
        )
        context_hint = f"The conversation relates to the topic of {topic_config['topic']}."
        return f"{base_prompt}\n\n{context_hint}"
    elif prompt_type == 4:
        return SCENARIO_PROMPT_TEMPLATE.format(
            scenario=topic_config['scenario']
        )

    return DAILY_CONVERSATION_PROMPT
```

---

## 데이터 흐름

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   사용자     │────▶│   설정 저장   │────▶│  DynamoDB   │
│   설정 UI   │     │   API        │     │  Settings   │
└─────────────┘     └──────────────┘     └─────────────┘
                                                │
                                                ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   통화 시작  │◀────│  주제 판별   │◀────│  설정 로드   │
│   Call.jsx  │     │  Algorithm   │     │  get_settings│
└─────────────┘     └──────────────┘     └─────────────┘
       │
       ▼
┌─────────────┐
│  AI 대화    │
│  (Claude)   │
└─────────────┘
```

---

## 관련 파일

| 파일 | 역할 |
|------|------|
| `src/pages/Call.jsx` | 통화 시작 시 주제 적용 |
| `src/pages/CustomScenario.jsx` | 맞춤 대화 입력 UI |
| `src/pages/CurriculumSettings.jsx` | 커리큘럼 선택 UI |
| `src/utils/helpers.js` | `getTutorSettings()` 설정 로드 |
| `backend/handlers/chat.py` | 시스템 프롬프트 생성 |
| `backend/prompts/system.py` | 프롬프트 템플릿 |

---

## UI/UX 고려사항

### 1. 설정 상태 표시
홈 화면에서 현재 적용된 대화 주제 유형을 사용자에게 표시:

```
┌────────────────────────────┐
│  현재 설정                  │
│  📚 커리큘럼: 직장/커리어    │
│  ✍️ 맞춤 대화: 면접 연습     │
│  ─────────────────────────  │
│  ▶ 맞춤 대화로 시작됩니다    │
└────────────────────────────┘
```

### 2. 설정 안내
유형 1(미설정) 사용자에게 설정 권유 메시지:

```
"더 효과적인 학습을 위해 대화 주제를 설정해보세요!"
[커리큘럼 설정하기] [맞춤 대화 입력하기]
```

### 3. 우선순위 안내
유형 3 사용자에게 우선순위 안내:

```
"맞춤 대화가 설정되어 있어 해당 시나리오로 대화합니다.
 커리큘럼 주제는 대화 배경으로 활용됩니다."
```

---

## 테스트 케이스

| 테스트 | 커리큘럼 | 맞춤 대화 | 예상 유형 | 예상 동작 |
|--------|----------|-----------|-----------|-----------|
| TC-01 | 없음 | 없음 | 유형 1 | 일상 대화 시작 |
| TC-02 | 여행 | 없음 | 유형 2 | 여행 주제 대화 |
| TC-03 | 직장 | "면접 연습" | 유형 3 | 면접 롤플레이 |
| TC-04 | 없음 | "공항 체크인" | 유형 4 | 공항 롤플레이 |
| TC-05 | [여행, 음식] | 없음 | 유형 2 | 첫번째 주제(여행) |
| TC-06 | 기술 | "AI 면접" | 유형 3 | AI 면접 (기술 컨텍스트) |

---

## 향후 개선 사항

1. **다중 커리큘럼 지원** - 여러 주제 랜덤 선택
2. **학습 이력 기반 추천** - 이전 대화 분석하여 주제 추천
3. **시간대별 주제** - 아침: 뉴스, 점심: 일상, 저녁: 취미
4. **레벨별 주제 난이도** - 초급자는 간단한 일상, 고급자는 전문 주제

---

## 변경 이력

| 버전 | 날짜 | 변경 내용 |
|------|------|----------|
| 1.0 | 2026-02-12 | 최초 작성 |
