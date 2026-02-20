#!/bin/bash
# DynamoDB 소셜 기능 테이블 생성 스크립트
# eng-learning-social 테이블 생성

TABLE_NAME="learning-test"
REGION="us-east-1"

echo "Creating DynamoDB table: $TABLE_NAME"

aws dynamodb create-table \
    --table-name $TABLE_NAME \
    --attribute-definitions \
        AttributeName=PK,AttributeType=S \
        AttributeName=SK,AttributeType=S \
        AttributeName=GSI1PK,AttributeType=S \
        AttributeName=GSI1SK,AttributeType=S \
        AttributeName=GSI2PK,AttributeType=S \
        AttributeName=GSI2SK,AttributeType=S \
    --key-schema \
        AttributeName=PK,KeyType=HASH \
        AttributeName=SK,KeyType=RANGE \
    --global-secondary-indexes \
        "[
            {
                \"IndexName\": \"GSI1\",
                \"KeySchema\": [
                    {\"AttributeName\": \"GSI1PK\", \"KeyType\": \"HASH\"},
                    {\"AttributeName\": \"GSI1SK\", \"KeyType\": \"RANGE\"}
                ],
                \"Projection\": {\"ProjectionType\": \"ALL\"}
            },
            {
                \"IndexName\": \"GSI2\",
                \"KeySchema\": [
                    {\"AttributeName\": \"GSI2PK\", \"KeyType\": \"HASH\"},
                    {\"AttributeName\": \"GSI2SK\", \"KeyType\": \"RANGE\"}
                ],
                \"Projection\": {\"ProjectionType\": \"ALL\"}
            }
        ]" \
    --billing-mode PAY_PER_REQUEST \
    --region $REGION

echo "Waiting for table to be created..."
aws dynamodb wait table-exists --table-name $TABLE_NAME --region $REGION

echo "Enabling TTL on 'ttl' attribute..."
aws dynamodb update-time-to-live \
    --table-name $TABLE_NAME \
    --time-to-live-specification "Enabled=true, AttributeName=ttl" \
    --region $REGION

echo ""
echo "=============================================="
echo "Done! Table $TABLE_NAME created successfully."
echo "=============================================="
echo ""
echo "Table Schema:"
echo "  PK/SK: 복합 키 (Single Table Design)"
echo "  GSI1: 역방향 조회용 (친구, 그룹, 챌린지)"
echo "  GSI2: 랭킹/인기순 조회용"
echo "  TTL: 초대코드 자동 삭제용"
echo ""
echo "엔티티 종류:"
echo "  - USER#{userId}/PROFILE: 사용자 프로필"
echo "  - USER#{userId}/FRIEND#{friendId}: 친구 관계"
echo "  - GROUP#{groupId}/META: 그룹 정보"
echo "  - GROUP#{groupId}/MEMBER#{userId}: 그룹 멤버"
echo "  - CHALLENGE#{challengeId}/META: 챌린지 정보"
echo "  - CHALLENGE#{challengeId}/PARTICIPANT#{userId}: 챌린지 참여"
echo "  - RANKING#{period}/RANK#{rank}: 주간/월간 랭킹"
echo "  - INVITE#{code}/META: 초대 코드"
