#!/bin/bash

# 프론트엔드 배포 스크립트
# 사용법: ./deploy-frontend.sh

set -e  # 에러 발생 시 중단

# 설정
S3_BUCKET="eng-call"
S3_REGION="ap-northeast-2"
CLOUDFRONT_DISTRIBUTION_ID="E2EPS9DBLFD0FM"
CLOUDFRONT_URL="https://d3pw62uy753kuv.cloudfront.net"

echo "🚀 프론트엔드 배포 시작..."
echo "   S3 버킷: $S3_BUCKET"
echo "   CloudFront: $CLOUDFRONT_URL"
echo ""

# 1. 빌드
echo "📦 빌드 중..."
cd frontend
npm run build
cd ..

if [ $? -ne 0 ]; then
  echo "❌ 빌드 실패"
  exit 1
fi
echo "✅ 빌드 완료"
echo ""

# 2. S3 업로드
echo "☁️  S3 업로드 중..."
aws s3 sync frontend/dist/ s3://$S3_BUCKET --delete --region $S3_REGION

if [ $? -ne 0 ]; then
  echo "❌ S3 업로드 실패"
  exit 1
fi
echo "✅ S3 업로드 완료"
echo ""

# 3. CloudFront 캐시 무효화
echo "🔄 CloudFront 캐시 무효화 중..."
INVALIDATION_ID=$(aws cloudfront create-invalidation \
  --distribution-id $CLOUDFRONT_DISTRIBUTION_ID \
  --paths "/*" \
  --query "Invalidation.Id" \
  --output text)

if [ $? -ne 0 ]; then
  echo "❌ CloudFront 캐시 무효화 실패"
  exit 1
fi
echo "✅ 캐시 무효화 시작 (ID: $INVALIDATION_ID)"
echo ""

# 4. 캐시 무효화 완료 대기 (선택사항)
echo "⏳ 캐시 무효화 완료 대기 중... (최대 2분)"
aws cloudfront wait invalidation-completed \
  --distribution-id $CLOUDFRONT_DISTRIBUTION_ID \
  --id $INVALIDATION_ID 2>/dev/null

echo ""
echo "=========================================="
echo "✅ 프론트엔드 배포 완료!"
echo "🌐 URL: $CLOUDFRONT_URL"
echo "=========================================="
