# Ringle AI English Learning MVP

AI-powered English conversation practice app with real-time voice interaction.

**Last Updated**: 2026-02-13
**Development Method**: AI-Assisted Development (Claude Code)
**Tech Stack**: React 19 + Vite 7 + Capacitor + AWS Lambda + Claude AI

---

## Project Overview

Ringle AI English Learning MVP is a mobile-first application that enables users to practice English speaking through real-time voice conversations with an AI tutor. The app provides personalized tutoring with customizable accents, difficulty levels, and topics, along with detailed post-conversation analysis.

**Target Platform**: iOS, Android, Web
**Primary Language**: Korean UI / English Conversation
**AI Model**: Claude 3 Haiku (AWS Bedrock) + Claude Sonnet 4 (Direct API)

---

## Key Features

### Voice Conversation
- Real-time speech recognition (Web Speech API)
- Natural AI responses (Claude Haiku)
- High-quality text-to-speech (Amazon Polly)
- Multiple accent support (US, UK, AU, IN)

### Customization
- Tutor gender selection
- Speaking speed control
- Difficulty levels (Beginner/Intermediate/Advanced)
- Topic selection (Business, Daily, Travel, Interview)

### Analysis & Feedback
- CAFP scoring (Complexity, Accuracy, Fluency, Pronunciation)
- Grammar correction with explanations
- Filler word detection
- Vocabulary analysis
- Personalized improvement tips

---

## Quick Start

### Prerequisites

```bash
Node.js >= 18.0.0
npm >= 9.0.0
```

### Installation

```bash
# Clone repository
git clone https://github.com/1282saa/ringringv2.git
cd ringgle-v2

# Install root dependencies (Capacitor)
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..

# Start development server
npm run dev
# Opens http://localhost:5173
```

### Build & Deploy

```bash
# Build for production
npm run build

# Sync to mobile platforms
npx cap sync android

# Open in Android Studio
npx cap open android

# Open in Xcode
npx cap open ios
```

### Web Deployment (AWS S3 + CloudFront)

**Live URL**: https://d3pw62uy753kuv.cloudfront.net

```bash
# Using deploy script
./scripts/deploy-frontend.sh

# Or manually
cd frontend && npm run build && cd ..
aws s3 sync frontend/dist/ s3://eng-call --delete
aws cloudfront create-invalidation --distribution-id E2EPS9DBLFD0FM --paths "/*"
```

| Resource | Value |
|----------|-------|
| S3 Bucket | `eng-call` |
| CloudFront Distribution | `E2EPS9DBLFD0FM` |
| Region | `ap-northeast-2` |

---

## Project Structure

```
ringgle-v2/
├── frontend/                    # React + Vite Web App
│   ├── src/
│   │   ├── pages/              # 페이지 컴포넌트
│   │   ├── components/         # 공통 컴포넌트
│   │   ├── hooks/              # 커스텀 훅
│   │   ├── utils/              # 유틸리티
│   │   ├── auth/               # 인증 (Cognito)
│   │   └── services/           # 서비스 레이어
│   ├── public/                 # 정적 파일
│   ├── dist/                   # 빌드 결과물
│   ├── package.json            # Frontend 의존성
│   └── vite.config.js
├── backend/                     # AWS Lambda Backend
│   ├── lambda_function.py      # 메인 핸들러
│   ├── handlers/               # 액션별 핸들러
│   ├── utils/                  # 유틸리티
│   ├── prompts/                # AI 프롬프트
│   └── scheduled-push/         # 예약 푸시 핸들러
├── android/                     # Capacitor Android
├── ios/                         # Capacitor iOS
├── docs/                        # 문서
│   ├── 00-project/             # 프로젝트 개요
│   ├── 01-technical/           # 기술 문서
│   ├── 02-features/            # 기능 명세
│   ├── 03-infrastructure/      # 인프라
│   ├── 04-qa/                  # QA
│   ├── 05-prompts/             # AI 프롬프트
│   ├── 06-release/             # 앱 출시 가이드
│   ├── 07-legal/               # 법적 문서 (버전 관리)
│   ├── 08-git/                 # Git 워크플로우
│   └── archive/                # 개발 히스토리
├── scripts/                     # 배포 스크립트
├── capacitor.config.json        # Capacitor 설정
├── package.json                 # Root (Capacitor 의존성)
└── README.md
```

---

## Documentation

### Quick Links

| Category | Document | Description |
|----------|----------|-------------|
| **Project** | [PROJECT_SUMMARY.md](docs/00-project/PROJECT_SUMMARY.md) | 프로젝트 개요 |
| **Architecture** | [TECHNICAL_ARCHITECTURE.md](docs/01-technical/TECHNICAL_ARCHITECTURE.md) | 기술 아키텍처 |
| **Database** | [DATABASE_ERD.md](docs/01-technical/DATABASE_ERD.md) | ERD, 테이블 구조 |
| **API** | [API_REFERENCE.md](docs/03-infrastructure/API_REFERENCE.md) | API 엔드포인트 상세 |
| **AWS** | [AWS_INFRASTRUCTURE.md](docs/03-infrastructure/AWS_INFRASTRUCTURE.md) | AWS 인프라 구성도 |
| **AI Pipeline** | [AI_PIPELINE.md](docs/01-technical/AI_PIPELINE.md) | Claude AI 통합 파이프라인 |
| **Backend** | [BACKEND-API.md](docs/01-technical/BACKEND-API.md) | 백엔드 API 상세 |
| **Features** | [FEATURE_SPECS.md](docs/02-features/FEATURE_SPECS.md) | 기능 명세서 |
| **UI/UX** | [UI_UX_SPECIFICATION.md](docs/02-features/UI_UX_SPECIFICATION.md) | UI/UX 상세 스펙 |
| **QA** | [QA-CHECKLIST.md](docs/04-qa/QA-CHECKLIST.md) | QA 체크리스트 |
| **AI Prompts** | [05-prompts/](docs/05-prompts/) | AI 프롬프트 모음 |
| **Release** | [PLAYSTORE_RELEASE.md](docs/06-release/PLAYSTORE_RELEASE.md) | Play Store 출시 가이드 |
| **Release** | [APPSTORE_RELEASE.md](docs/06-release/APPSTORE_RELEASE.md) | App Store 출시 가이드 |
| **Legal** | [07-legal/](docs/07-legal/) | 개인정보처리방침, 이용약관 (버전 관리) |
| **Git** | [08-git/](docs/08-git/) | Git 워크플로우, 커밋 규칙, 릴리즈 절차 |

### Development Phases

| Phase | Title | Status |
|-------|-------|--------|
| [Phase 1](docs/archive/phase-history/PHASE-01-project-setup.md) | Project Setup | ✅ |
| [Phase 2](docs/archive/phase-history/PHASE-02-voice-conversation.md) | Voice Conversation | ✅ |
| [Phase 3](docs/archive/phase-history/PHASE-03-tutor-settings.md) | Tutor Settings | ✅ |
| [Phase 4](docs/archive/phase-history/PHASE-04-call-analysis.md) | Call Analysis | ✅ |
| [Phase 5](docs/archive/phase-history/PHASE-05-github-setup.md) | GitHub Setup | ✅ |
| [Phase 6](docs/archive/phase-history/PHASE-06-settings-backend.md) | Settings Backend | ✅ |
| [Phase 7](docs/archive/phase-history/PHASE-07-settings-ui-refinement.md) | Settings UI Refinement | ✅ |
| [Phase 8](docs/archive/phase-history/PHASE-08-constant-refactoring.md) | Constant Refactoring | ✅ |
| [Phase 9](docs/archive/phase-history/PHASE-09-ux-ui-improvements.md) | UX/UI Improvements | ✅ |
| [Phase 10](docs/archive/phase-history/PHASE-10-call-tab-ui-refinement.md) | Call Tab UI Refinement | ✅ |
| [Phase 11](docs/archive/phase-history/PHASE-11-native-call-scheduling.md) | Native Call Scheduling | ✅ |
| [Phase 12](docs/archive/phase-history/PHASE-12-session-memory.md) | Session Memory | ✅ |
| [Phase 12A](docs/archive/phase-history/PHASE-12A-auth-playstore.md) | Auth & Play Store | ✅ |
| [Phase 12B](docs/archive/phase-history/PHASE-12B-learning-cycle.md) | Learning Cycle | ✅ |
| [Phase 13](docs/archive/phase-history/PHASE-13-voice-cloning.md) | Voice Cloning | ✅ |
| [Phase 14](docs/archive/phase-history/PHASE-14-google-calendar.md) | Google Calendar | ✅ |
| [Phase 15](docs/archive/phase-history/PHASE-15-session-memory.md) | Session Memory v2 | ✅ |
| [Phase 16](docs/archive/phase-history/PHASE-16-claude-api-migration.md) | Claude API Migration | ✅ |
| [Phase 17](docs/archive/phase-history/PHASE-17-web-push-zeigarnik.md) | Web Push & Zeigarnik | ✅ |
| [Phase 18](docs/archive/phase-history/PHASE-18-backend-refactoring.md) | Backend Refactoring | ✅ |
| [Phase 19](docs/archive/phase-history/PHASE-19-quiz-storage-system.md) | Quiz Storage System | ✅ |
| [Phase 20](docs/archive/phase-history/PHASE-20-project-restructure.md) | Project Restructure | ✅ |

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2.0 | UI Framework |
| Vite | 7.2.4 | Build Tool |
| React Router | 7.12.0 | Routing |
| Capacitor | 8.0.0 | Mobile Bridge |
| Framer Motion | 12.25.0 | Animations |
| Lucide React | 0.562.0 | Icons |

### Backend
| Technology | Purpose |
|------------|---------|
| AWS Lambda | Serverless Functions |
| AWS Bedrock | Claude 3 Haiku (대화, 분석) |
| Anthropic API | Claude Sonnet 4 (힌트 생성) |
| Amazon Polly | Text-to-Speech |
| AWS Transcribe | Speech-to-Text |
| Amazon DynamoDB | 세션/설정 저장 |
| ElevenLabs | 음성 클로닝 |
| Python 3.11 | Lambda Runtime |

---

## AWS Infrastructure

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              Client (Web/Mobile)                         │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        Amazon CloudFront (CDN)                           │
│                     d3pw62uy753kuv.cloudfront.net                        │
└─────────────────────────────────────────────────────────────────────────┘
                          │                    │
                          ▼                    ▼
┌─────────────────────────────┐    ┌─────────────────────────────────────┐
│      Amazon S3              │    │        API Gateway                   │
│      eng-call               │    │   n4o7d3c14c.execute-api...          │
│   (Frontend Hosting)        │    │        /prod/chat                    │
└─────────────────────────────┘    └─────────────────────────────────────┘
                                                  │
                                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         AWS Lambda                                       │
│                      eng-learning-api                                    │
│                     (Python 3.11, 256MB)                                 │
└─────────────────────────────────────────────────────────────────────────┘
         │           │           │           │           │           │
         ▼           ▼           ▼           ▼           ▼           ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│   Bedrock   │ │  Transcribe │ │    Polly    │ │  Translate  │ │  DynamoDB   │
│Claude Haiku │ │    (STT)    │ │   (TTS)     │ │             │ │             │
└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
                                                                       │
                                                      ┌────────────────┴────────────────┐
                                                      │       Amazon S3                  │
                                                      │    eng-learning-audio            │
                                                      │  (Audio files, Voice samples)    │
                                                      └──────────────────────────────────┘
```

### AWS Services Detail

#### 1. Frontend Hosting

| Service | Resource | Region | Purpose |
|---------|----------|--------|---------|
| **S3** | `eng-call` | ap-northeast-2 | Static website hosting |
| **CloudFront** | `E2EPS9DBLFD0FM` | Global | CDN, HTTPS |

**URL**: https://d3pw62uy753kuv.cloudfront.net

#### 2. Backend API

| Service | Resource | Region | Purpose |
|---------|----------|--------|---------|
| **API Gateway** | REST API | us-east-1 | HTTP endpoint |
| **Lambda** | `eng-learning-api` | us-east-1 | Main backend API |
| **Lambda** | `eng-learning-fcm-handler` | us-east-1 | FCM 푸시 알림 |

**Main API Endpoint**: `https://n4o7d3c14c.execute-api.us-east-1.amazonaws.com/prod/chat`
**FCM API Endpoint**: `https://n4o7d3c14c.execute-api.us-east-1.amazonaws.com/prod/fcm`

**Lambda Configuration (eng-learning-api)**:
- Runtime: Python 3.11
- Memory: 256 MB
- Timeout: 60 seconds
- Handler: `lambda_function.lambda_handler`
- Role: `eng-learning-lambda-role`

**Supported Actions**:
| Action | Description |
|--------|-------------|
| `chat` | AI 대화 (Claude Haiku) |
| `tts` | 텍스트 → 음성 (Polly) |
| `stt` | 음성 → 텍스트 (Transcribe) |
| `translate` | 번역 (AWS Translate) |
| `analyze` | 대화 분석 (CAFP 점수) |
| `generate_hints` | 다음 대답 힌트 생성 |
| `save_settings` / `get_settings` | 사용자 설정 저장/조회 |
| `start_session` / `end_session` | 세션 관리 |
| `save_message` / `get_sessions` | 메시지 저장/조회 |
| `get_usage` / `check_usage_limit` | 사용량 관리 |
| `clone_voice` / `tts_custom_voice` | 음성 클로닝 (ElevenLabs) |
| `save_pet` / `get_pet` / `delete_pet` | 펫 캐릭터 관리 |
| `save_custom_tutor` / `get_custom_tutor` | 커스텀 튜터 관리 |
| `get_user_memory` / `save_user_memory` | 사용자 메모리 (세션간 기억) |

#### 3. AI & ML Services

| Service | Model/Feature | Purpose |
|---------|---------------|---------|
| **Amazon Bedrock** | `anthropic.claude-3-haiku-20240307-v1:0` | AI 대화, 분석, 정보 추출 |
| **Anthropic API** | `claude-sonnet-4-20250514` | 고급 힌트 생성 (Direct API) |
| **Amazon Transcribe** | Streaming & Batch | Speech-to-Text (실시간 음성인식) |
| **Amazon Polly** | Neural voices (Matthew, Joanna, Amy, etc.) | Text-to-Speech (AI 응답 음성화) |
| **Amazon Translate** | - | 실시간 번역 (영어↔한국어) |
| **ElevenLabs** | `eleven_multilingual_v2` | 고품질 TTS, 음성 클로닝 |

#### 4. Database

| Service | Table | Purpose |
|---------|-------|---------|
| **DynamoDB** | `eng-learning-conversations` | 대화 기록, 세션, 사용자 메모리 |

**테이블 구조**:
```
PK (Partition Key)          SK (Sort Key)
─────────────────────────────────────────────────
DEVICE#{deviceId}           SESSION#{sessionId}#META      (세션 메타)
DEVICE#{deviceId}           SESSION#{sessionId}#MSG#{n}   (메시지)
DEVICE#{deviceId}           PET                           (펫 캐릭터)
USER#{userId}               MEMORY                        (사용자 메모리)
USER#{userId}               CUSTOM_VOICE                  (음성 클로닝)
```

**GSI (Global Secondary Index)**:
- `GSI1`: `GSI1PK` - 세션별 데이터 조회용

#### 5. Storage

| Service | Bucket | Purpose |
|---------|--------|---------|
| **S3** | `eng-learning-audio` | STT 오디오 파일, 음성 샘플 |

**폴더 구조**:
```
eng-learning-audio/
├── audio/              # STT용 임시 오디오 파일
├── pets/               # 펫 이미지
│   └── {deviceId}/
└── voice-samples/      # 음성 클로닝 샘플
    └── {userId}/
```

#### 6. Security & Authentication

| Service | Resource | Region | Purpose |
|---------|----------|--------|---------|
| **Cognito** | User Pool `eng-learning-users` | us-east-1 | 사용자 인증/가입 |
| **Cognito** | App Client | us-east-1 | 프론트엔드 인증 클라이언트 |
| **Secrets Manager** | `ElevenLabs/ApiKey` | us-east-1 | ElevenLabs API 키 |
| **Secrets Manager** | `Anthropic/ApiKey` | us-east-1 | Anthropic Direct API 키 |
| **IAM** | `eng-learning-lambda-role` | - | Lambda 실행 역할 |

**Cognito 설정**:
- Self sign-up 활성화
- Email 인증 필수
- JWT 토큰 기반 인증

### External APIs

| Service | Purpose | Integration |
|---------|---------|-------------|
| **ElevenLabs** | 고품질 TTS, 음성 클로닝 | REST API |
| **Google Calendar** | 학습 기록 캘린더 연동 | OAuth 2.0 |

### Cost Estimation (Monthly)

| Service | Estimated Cost | Notes |
|---------|----------------|-------|
| Lambda | ~$5-15 | 요청 수에 따라 변동 |
| Bedrock (Claude) | ~$10-30 | 토큰 사용량에 따라 변동 |
| DynamoDB | ~$1-5 | On-demand 모드 |
| S3 | ~$1-3 | 스토리지 + 요청 |
| CloudFront | ~$1-5 | 트래픽에 따라 변동 |
| Transcribe | ~$5-20 | 음성 시간에 따라 변동 |
| Polly | ~$3-10 | 문자 수에 따라 변동 |
| **Total** | **~$26-88** | 사용량에 따라 변동 |

### Deployment Commands

```bash
# Frontend: Build & Deploy to S3 + CloudFront
./scripts/deploy-frontend.sh
# Or manually:
cd frontend && npm run build && cd ..
aws s3 sync frontend/dist/ s3://eng-call --delete
aws cloudfront create-invalidation --distribution-id E2EPS9DBLFD0FM --paths "/*"

# Backend: Deploy Lambda (Main API)
./scripts/deploy-backend.sh
# Or manually:
cd backend
zip -r lambda_deploy.zip lambda_function.py handlers/ utils/ prompts/ config.py
aws lambda update-function-code \
  --function-name eng-learning-api \
  --zip-file fileb://lambda_deploy.zip \
  --region us-east-1
rm lambda_deploy.zip

# Check Lambda deployment status
aws lambda get-function \
  --function-name eng-learning-api \
  --region us-east-1 \
  --query 'Configuration.{State:State,LastUpdateStatus:LastUpdateStatus}'
```

### Environment Variables

**Lambda Environment**:
```
AWS_REGION=us-east-1
S3_BUCKET=eng-learning-audio
DYNAMODB_TABLE=eng-learning-conversations
```

**Frontend (.env)**:
```
VITE_API_URL=https://n4o7d3c14c.execute-api.us-east-1.amazonaws.com/prod/chat
VITE_GOOGLE_CLIENT_ID=408302746123-xxx.apps.googleusercontent.com
```

### AWS Resources Quick Reference

| Category | Resource | Identifier | Region |
|----------|----------|------------|--------|
| **Hosting** | S3 Bucket | `eng-call` | ap-northeast-2 |
| **CDN** | CloudFront | `E2EPS9DBLFD0FM` | Global |
| **API** | API Gateway | `n4o7d3c14c` | us-east-1 |
| **Compute** | Lambda (Main) | `eng-learning-api` | us-east-1 |
| **Compute** | Lambda (FCM) | `eng-learning-fcm-handler` | us-east-1 |
| **Database** | DynamoDB | `eng-learning-conversations` | us-east-1 |
| **Storage** | S3 (Audio) | `eng-learning-audio` | us-east-1 |
| **Auth** | Cognito User Pool | `eng-learning-users` | us-east-1 |
| **AI** | Bedrock | Claude 3 Haiku | us-east-1 |
| **TTS** | Polly | Neural voices | us-east-1 |
| **STT** | Transcribe | Streaming | us-east-1 |
| **Secrets** | Secrets Manager | `ElevenLabs/ApiKey` | us-east-1 |
| **Secrets** | Secrets Manager | `Anthropic/ApiKey` | us-east-1 |

**Live URL**: https://d3pw62uy753kuv.cloudfront.net

---

## API Reference

**Endpoint:** `https://n4o7d3c14c.execute-api.us-east-1.amazonaws.com/prod/chat`

### Actions

| Action | Description | Request Body |
|--------|-------------|--------------|
| `chat` | AI conversation | `{ messages, settings }` |
| `tts` | Text-to-speech | `{ text, settings }` |
| `stt` | Speech-to-text | `{ audio, language }` |
| `analyze` | 대화 분석 (CAFP) | `{ messages, settings }` |
| `generate_hints` | 다음 대답 힌트 생성 | `{ messages, aiMessage, settings }` |
| `translate` | 번역 | `{ text, sourceLang, targetLang }` |
| `save_settings` | 설정 저장 | `{ settings }` |
| `get_settings` | 설정 조회 | `{ }` |

### Example Request

```bash
curl -X POST $API_URL \
  -H "Content-Type: application/json" \
  -d '{
    "action": "chat",
    "messages": [
      {"role": "user", "content": "Hello, how are you?"}
    ],
    "settings": {
      "accent": "us",
      "level": "intermediate",
      "topic": "daily"
    }
  }'
```

---

## Scripts

### Root Commands (Capacitor)
| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (frontend) |
| `npm run build` | Build for production (frontend) |
| `npm run cap:sync` | Sync to all platforms |
| `npm run cap:sync:android` | Sync to Android |
| `npm run android` | Open Android Studio |
| `npm run ios` | Open Xcode |

### Frontend Commands
| Command | Description |
|---------|-------------|
| `cd frontend && npm run dev` | Start dev server |
| `cd frontend && npm run build` | Build for production |
| `cd frontend && npm run lint` | Run ESLint |
| `cd frontend && npm run preview` | Preview production build |

### Deploy Scripts
| Command | Description |
|---------|-------------|
| `./scripts/deploy-frontend.sh` | Deploy frontend to S3 + CloudFront |
| `./scripts/deploy-backend.sh` | Deploy Lambda function |

---

## Browser Compatibility

| Feature | Chrome | Safari | Firefox | Edge |
|---------|--------|--------|---------|------|
| Speech Recognition | ✅ | ⚠️ | ❌ | ✅ |
| Audio Playback | ✅ | ✅ | ✅ | ✅ |
| Microphone | ✅ | ✅ | ✅ | ✅ |

**Note:** HTTPS required for microphone access.

---

## Environment Variables

### Frontend (`.env.local`)
```env
VITE_API_URL=https://your-api-gateway-url/prod/chat
```

### Backend (Lambda Environment)
```env
AWS_REGION=us-east-1
S3_BUCKET=eng-learning-audio
```

---

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## License

Proprietary - All Rights Reserved

---

## Contact

- **Repository**: https://github.com/1282saa/ringringv2
- **Issues**: https://github.com/1282saa/ringringv2/issues
- **Play Store**: https://play.google.com/store/apps/details?id=com.aienglish.call

---

Copyright 2026 Ringle AI English Learning Project. All Rights Reserved.
