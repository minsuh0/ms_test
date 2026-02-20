#!/bin/bash

# 백엔드 배포 스크립트
# 사용법: ./deploy-backend.sh

echo "🚀 백엔드 배포 시작..."

# backend 폴더로 이동
cd backend

# 1. Lambda 함수 압축 (모든 Python 파일 및 모듈 포함)
echo "📦 Lambda 함수 압축 중..."
zip -r lambda_function.zip lambda_function.py config.py handlers/ utils/ prompts/ -x "*.pyc" -x "*__pycache__*"

if [ $? -ne 0 ]; then
  echo "❌ 압축 실패"
  exit 1
fi

# 2. Lambda 업데이트
echo "☁️  Lambda 업데이트 중..."
aws lambda update-function-code \
  --function-name eng-learning-api \
  --zip-file fileb://lambda_function.zip \
  --region us-east-1

if [ $? -ne 0 ]; then
  echo "❌ Lambda 업데이트 실패"
  rm lambda_function.zip
  exit 1
fi

# 3. 임시 파일 삭제
rm lambda_function.zip

echo "✅ 백엔드 배포 완료!"
