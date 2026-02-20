# 인프라 문서 (03-infrastructure)

AI English Call 앱의 AWS 인프라 및 시스템 아키텍처 문서

---

## 문서 목록

| 문서 | 설명 |
|------|------|
| [2026-02-13_CURRENT_ARCHITECTURE.md](./2026-02-13_CURRENT_ARCHITECTURE.md) | 기존 아키텍처 - AWS 서비스, DynamoDB 설계, 레거시 메모리 시스템 |
| [2026-02-13_AGENTCORE_MIGRATION_PLAN.md](./2026-02-13_AGENTCORE_MIGRATION_PLAN.md) | AgentCore 마이그레이션 계획 - 단계별 전환 전략 |
| [2026-02-13_AGENTCORE_IMPLEMENTATION.md](./2026-02-13_AGENTCORE_IMPLEMENTATION.md) | **AgentCore 구현 완료** - 코드 변경 상세, 테스트 시나리오 |

---

## 현재 인프라 요약

### AWS 서비스

```
┌─────────────────────────────────────────────────────────────┐
│                    AWS 인프라 (us-east-1)                   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ API Gateway │→→│   Lambda    │→→│  Bedrock    │         │
│  │   (REST)    │  │  (Backend)  │  │  (Claude)   │         │
│  └─────────────┘  └──────┬──────┘  └─────────────┘         │
│                          │                                  │
│         ┌────────────────┼────────────────┐                 │
│         ▼                ▼                ▼                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  DynamoDB   │  │     S3      │  │   Polly/    │         │
│  │  (설정/로그) │  │  (오디오)   │  │ Transcribe  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                          │                                  │
│                          ▼                                  │
│                 ┌─────────────────┐                         │
│                 │   AgentCore     │ ← NEW!                  │
│                 │    Memory       │                         │
│                 │ (사용자 메모리) │                         │
│                 └─────────────────┘                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 핵심 리소스

| 리소스 | 값 |
|--------|-----|
| DynamoDB 테이블 | `eng-learning-conversations` |
| AgentCore Memory | `ai-english-call-memory` |
| S3 버킷 | `eng-learning-audio` |
| AI 모델 | `claude-3-haiku` (Bedrock) |
| 리전 | `us-east-1` |

---

## 파일명 규칙

```
YYYY-MM-DD_문서명.md

예: 2026-02-13_CURRENT_ARCHITECTURE.md
```

---

## 관련 문서

- [01-architecture](../01-architecture/) - 시스템 설계 문서
- [02-features](../02-features/) - 기능 명세
- [04-database](../04-database/) - 데이터베이스 상세 설계
