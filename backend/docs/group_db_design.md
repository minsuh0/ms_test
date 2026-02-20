# 그룹 기능 DynamoDB 테이블 설계

## 테이블명: `learning-test`

### 1. 테이블 스키마

```
테이블명: eng-learning-social
Region: us-east-1

키 구조:
├── PK (Partition Key): String
├── SK (Sort Key): String
├── GSI1PK, GSI1SK (Global Secondary Index 1)
├── GSI2PK, GSI2SK (Global Secondary Index 2)
└── TTL: Number (선택적)
```

---

## 2. 엔티티 설계

### 2.1 사용자 프로필 (User Profile)
```json
{
  "PK": "USER#{userId}",
  "SK": "PROFILE",
  "GSI1PK": "USERS",
  "GSI1SK": "STREAK#{streak}#{userId}",  // 스트릭 랭킹용
  "userId": "device_xxx",
  "nickname": "영어왕",
  "profileImage": "s3://...",
  "level": "Gold",
  "totalStreak": 15,
  "currentStreak": 8,
  "totalMinutes": 1250,
  "totalSessions": 45,
  "joinedAt": "2026-01-15T09:00:00+09:00",
  "lastActiveAt": "2026-02-14T18:30:00+09:00",
  "status": "online",  // online, studying, offline
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2.2 친구 관계 (Friendship)
```json
{
  "PK": "USER#{userId}",
  "SK": "FRIEND#{friendId}",
  "GSI1PK": "USER#{friendId}",
  "GSI1SK": "FRIEND#{userId}",
  "status": "accepted",  // pending, accepted, blocked
  "friendNickname": "민준",
  "friendLevel": "Silver",
  "createdAt": "2026-02-01T10:00:00+09:00"
}
```

### 2.3 그룹/스터디 (Group)
```json
{
  "PK": "GROUP#{groupId}",
  "SK": "META",
  "GSI1PK": "GROUPS",
  "GSI1SK": "MEMBERS#{memberCount}#{groupId}",  // 인기순 정렬
  "groupId": "grp_xxx",
  "name": "매일 영어 스터디",
  "description": "매일 30분씩 AI와 영어 대화하는 모임",
  "coverImage": "s3://...",
  "ownerId": "device_xxx",
  "memberCount": 12,
  "maxMembers": 20,
  "isPublic": true,
  "tags": ["매일학습", "30분", "초중급"],
  "weeklyGoal": 5,  // 주 5회 학습 목표
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 2.4 그룹 멤버 (Group Member)
```json
{
  "PK": "GROUP#{groupId}",
  "SK": "MEMBER#{userId}",
  "GSI1PK": "USER#{userId}",
  "GSI1SK": "GROUP#{groupId}",
  "userId": "device_xxx",
  "nickname": "영어왕",
  "role": "member",  // owner, admin, member
  "weeklyProgress": 3,  // 이번 주 학습 횟수
  "totalContribution": 45,
  "joinedAt": "2026-02-01T10:00:00+09:00"
}
```

### 2.5 챌린지 (Challenge)
```json
{
  "PK": "CHALLENGE#{challengeId}",
  "SK": "META",
  "GSI1PK": "CHALLENGES",
  "GSI1SK": "ACTIVE#{endDate}#{challengeId}",  // 마감순 정렬
  "GSI2PK": "CHALLENGES#POPULAR",
  "GSI2SK": "PARTICIPANTS#{participantCount}",  // 인기순
  "challengeId": "ch_xxx",
  "title": "7일 연속 AI 전화하기",
  "description": "매일 AI 튜터와 영어로 대화하기",
  "category": "습관형성",  // 습관형성, 실력향상, 스킬업, 생활습관
  "type": "streak",  // streak, count, time, score
  "targetValue": 7,
  "unit": "일",  // 일, 단어, 분, 점
  "reward": "🔥 불타는 학습자",
  "difficulty": "easy",  // easy, medium, hard
  "gradient": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "iconName": "Flame",
  "participantCount": 247,
  "startDate": "2026-02-01",
  "endDate": "2026-02-28",
  "isActive": true,
  "createdBy": "system",  // system 또는 userId
  "createdAt": "..."
}
```

### 2.6 챌린지 참여 (Challenge Participant)
```json
{
  "PK": "CHALLENGE#{challengeId}",
  "SK": "PARTICIPANT#{userId}",
  "GSI1PK": "USER#{userId}",
  "GSI1SK": "CHALLENGE#{challengeId}",
  "GSI2PK": "CHALLENGE#{challengeId}#RANKING",
  "GSI2SK": "PROGRESS#{progress}",
  "userId": "device_xxx",
  "nickname": "영어왕",
  "progress": 5,  // 현재 진행도
  "targetValue": 7,  // 목표값
  "progressPercent": 71,
  "status": "in_progress",  // in_progress, completed, failed
  "completedAt": null,
  "joinedAt": "2026-02-05T10:00:00+09:00",
  "lastUpdatedAt": "2026-02-14T18:30:00+09:00"
}
```

### 2.7 주간/월간 랭킹 (Weekly/Monthly Ranking)
```json
{
  "PK": "RANKING#{period}",  // RANKING#2026-W07, RANKING#2026-02
  "SK": "RANK#{rank}",
  "userId": "device_xxx",
  "nickname": "민준",
  "profileImage": "...",
  "level": "Gold",
  "score": 1250,  // 스트릭 일수 또는 학습 분
  "rank": 1,
  "previousRank": 3,
  "createdAt": "..."
}
```

### 2.8 초대 코드 (Invite Code)
```json
{
  "PK": "INVITE#{code}",
  "SK": "META",
  "code": "ABC123",
  "type": "friend",  // friend, group
  "targetId": "device_xxx",  // userId 또는 groupId
  "createdBy": "device_xxx",
  "usedCount": 0,
  "maxUses": 10,
  "expiresAt": "2026-02-21T00:00:00+09:00",
  "ttl": 1708473600,  // 자동 삭제용
  "createdAt": "..."
}
```

---

## 3. GSI (Global Secondary Index) 설계

### GSI1: 역방향 조회용
```
GSI1PK           │ GSI1SK                        │ 용도
───────────────────────────────────────────────────────────
USERS            │ STREAK#{streak}#{userId}      │ 전체 유저 스트릭 랭킹
USER#{friendId}  │ FRIEND#{userId}               │ 역방향 친구 조회
USER#{userId}    │ GROUP#{groupId}               │ 유저의 그룹 목록
USER#{userId}    │ CHALLENGE#{challengeId}       │ 유저의 챌린지 목록
GROUPS           │ MEMBERS#{count}#{groupId}     │ 인기 그룹 목록
CHALLENGES       │ ACTIVE#{endDate}#{id}         │ 활성 챌린지 마감순
```

### GSI2: 추가 조회용
```
GSI2PK                        │ GSI2SK                    │ 용도
───────────────────────────────────────────────────────────
CHALLENGES#POPULAR            │ PARTICIPANTS#{count}      │ 인기 챌린지
CHALLENGE#{id}#RANKING        │ PROGRESS#{progress}       │ 챌린지 내 랭킹
```

---

## 4. 접근 패턴 (Access Patterns)

| 패턴 | 쿼리 방법 |
|-----|---------|
| 내 프로필 조회 | PK=USER#{userId}, SK=PROFILE |
| 내 친구 목록 | PK=USER#{userId}, SK begins_with FRIEND# |
| 친구 요청 목록 | PK=USER#{userId}, SK begins_with FRIEND#, filter status=pending |
| 그룹 상세 | PK=GROUP#{groupId}, SK=META |
| 그룹 멤버 목록 | PK=GROUP#{groupId}, SK begins_with MEMBER# |
| 내가 속한 그룹 | GSI1: GSI1PK=USER#{userId}, GSI1SK begins_with GROUP# |
| 인기 그룹 목록 | GSI1: GSI1PK=GROUPS, GSI1SK begins_with MEMBERS# (역순) |
| 챌린지 상세 | PK=CHALLENGE#{id}, SK=META |
| 활성 챌린지 목록 | GSI1: GSI1PK=CHALLENGES, GSI1SK begins_with ACTIVE# |
| 인기 챌린지 | GSI2: GSI2PK=CHALLENGES#POPULAR |
| 내 챌린지 목록 | GSI1: GSI1PK=USER#{userId}, GSI1SK begins_with CHALLENGE# |
| 챌린지 참여자 목록 | PK=CHALLENGE#{id}, SK begins_with PARTICIPANT# |
| 챌린지 내 랭킹 | GSI2: GSI2PK=CHALLENGE#{id}#RANKING (역순) |
| 전체 스트릭 랭킹 | GSI1: GSI1PK=USERS, GSI1SK begins_with STREAK# (역순) |
| 주간 랭킹 | PK=RANKING#2026-W07, SK begins_with RANK# |
| 초대 코드 검증 | PK=INVITE#{code}, SK=META |

---

## 5. 비용 최적화

### Capacity Mode
- **개발/테스트**: On-demand (PAY_PER_REQUEST)
- **프로덕션**: Provisioned (5 RCU, 5 WCU) + Auto Scaling

### TTL 설정
- 초대 코드: 7일 후 자동 삭제
- 완료된 챌린지 참여 기록: 90일 후 삭제 (선택)

---

## 6. 예상 월 비용

| 항목 | 비용 |
|-----|-----|
| DynamoDB (On-demand) | ~$5-15/월 |
| GSI 추가 | 포함 |
| 백업 (Point-in-time) | ~$2/월 |
| **합계** | ~$7-17/월 |

---

## 7. 다음 단계

1. [ ] CloudFormation/Terraform으로 테이블 생성
2. [ ] 백엔드 핸들러 구현 (handlers/social.py)
3. [ ] 프론트엔드 API 연동
4. [ ] 테스트 및 배포
