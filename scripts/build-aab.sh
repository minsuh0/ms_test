#!/bin/bash

# ==============================================
# Android AAB 빌드 스크립트
# 사용법: ./scripts/build-aab.sh
# ==============================================

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 프로젝트 루트로 이동
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_ROOT"

# 현재 버전 가져오기
VERSION=$(grep '"version"' frontend/package.json | sed 's/.*"version": "\(.*\)".*/\1/')
VERSION_CODE=$(grep 'versionCode' frontend/android/app/build.gradle | sed 's/.*versionCode \([0-9]*\).*/\1/')

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}           Android AAB 빌드${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "버전: ${YELLOW}$VERSION${NC} (versionCode: $VERSION_CODE)"
echo ""

# 1. 웹 빌드
echo -e "${BLUE}[1/4] 웹 앱 빌드...${NC}"
cd frontend
npm run build
echo -e "${GREEN}✓ 웹 빌드 완료${NC}"

# 2. Capacitor Sync
echo -e ""
echo -e "${BLUE}[2/4] Capacitor Sync...${NC}"
npx cap sync android
echo -e "${GREEN}✓ Sync 완료${NC}"

# 3. AAB 빌드
echo -e ""
echo -e "${BLUE}[3/4] AAB 빌드...${NC}"
cd android
./gradlew bundleRelease
echo -e "${GREEN}✓ AAB 빌드 완료${NC}"

# 4. 파일 복사
echo -e ""
echo -e "${BLUE}[4/4] AAB 파일 복사...${NC}"
cd "$PROJECT_ROOT"
OUTPUT_NAME="aienglish-call-v${VERSION}-vc${VERSION_CODE}.aab"
cp frontend/android/app/build/outputs/bundle/release/app-release.aab "frontend/$OUTPUT_NAME"
echo -e "${GREEN}✓ frontend/$OUTPUT_NAME${NC}"

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}빌드 완료!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "파일: ${GREEN}frontend/$OUTPUT_NAME${NC}"
echo -e "크기: $(ls -lh "frontend/$OUTPUT_NAME" | awk '{print $5}')"
echo ""
echo -e "${YELLOW}Play Store Console에 업로드하세요.${NC}"
echo ""
