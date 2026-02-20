#!/bin/bash

# ==============================================
# 버전 자동화 스크립트
# 사용법: ./scripts/bump-version.sh [major|minor|patch]
# ==============================================

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 프로젝트 루트로 이동
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_ROOT"

# 현재 버전 가져오기
CURRENT_VERSION=$(grep '"version"' frontend/package.json | sed 's/.*"version": "\(.*\)".*/\1/')
CURRENT_VERSION_CODE=$(grep 'versionCode' frontend/android/app/build.gradle | sed 's/.*versionCode \([0-9]*\).*/\1/')

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}           버전 자동화 스크립트${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "현재 버전: ${YELLOW}$CURRENT_VERSION${NC} (versionCode: $CURRENT_VERSION_CODE)"
echo ""

# 버전 파싱
IFS='.' read -r MAJOR MINOR PATCH <<< "$CURRENT_VERSION"

# 버전 타입 결정
BUMP_TYPE=${1:-"patch"}

case $BUMP_TYPE in
    major)
        NEW_MAJOR=$((MAJOR + 1))
        NEW_MINOR=0
        NEW_PATCH=0
        ;;
    minor)
        NEW_MAJOR=$MAJOR
        NEW_MINOR=$((MINOR + 1))
        NEW_PATCH=0
        ;;
    patch)
        NEW_MAJOR=$MAJOR
        NEW_MINOR=$MINOR
        NEW_PATCH=$((PATCH + 1))
        ;;
    *)
        echo -e "${RED}오류: 올바른 버전 타입을 입력하세요 [major|minor|patch]${NC}"
        exit 1
        ;;
esac

NEW_VERSION="$NEW_MAJOR.$NEW_MINOR.$NEW_PATCH"
NEW_VERSION_CODE=$((CURRENT_VERSION_CODE + 1))

echo -e "새 버전: ${GREEN}$NEW_VERSION${NC} (versionCode: $NEW_VERSION_CODE)"
echo ""

# 확인
read -p "계속하시겠습니까? (y/n): " CONFIRM
if [[ $CONFIRM != "y" && $CONFIRM != "Y" ]]; then
    echo -e "${YELLOW}취소되었습니다.${NC}"
    exit 0
fi

echo ""
echo -e "${BLUE}[1/5] package.json 업데이트...${NC}"
sed -i '' "s/\"version\": \"$CURRENT_VERSION\"/\"version\": \"$NEW_VERSION\"/" frontend/package.json
echo -e "${GREEN}✓ frontend/package.json${NC}"

echo ""
echo -e "${BLUE}[2/5] build.gradle 업데이트...${NC}"
sed -i '' "s/versionCode $CURRENT_VERSION_CODE/versionCode $NEW_VERSION_CODE/" frontend/android/app/build.gradle
sed -i '' "s/versionName \"$CURRENT_VERSION\"/versionName \"$NEW_VERSION\"/" frontend/android/app/build.gradle
echo -e "${GREEN}✓ frontend/android/app/build.gradle${NC}"

echo ""
echo -e "${BLUE}[3/5] CHANGELOG.md 업데이트...${NC}"

# 오늘 날짜
TODAY=$(date +%Y-%m-%d)

# CHANGELOG 템플릿
CHANGELOG_ENTRY="## [$NEW_VERSION] - $TODAY

### Added
-

### Changed
-

### Fixed
-

"

# CHANGELOG.md 상단에 새 버전 추가 (헤더 다음에)
sed -i '' "/^## \[/i\\
$CHANGELOG_ENTRY
" CHANGELOG.md 2>/dev/null || {
    # sed 실패 시 수동으로 처리
    TEMP_FILE=$(mktemp)
    head -7 CHANGELOG.md > "$TEMP_FILE"
    echo "" >> "$TEMP_FILE"
    echo "## [$NEW_VERSION] - $TODAY" >> "$TEMP_FILE"
    echo "" >> "$TEMP_FILE"
    echo "### Added" >> "$TEMP_FILE"
    echo "- " >> "$TEMP_FILE"
    echo "" >> "$TEMP_FILE"
    echo "### Changed" >> "$TEMP_FILE"
    echo "- " >> "$TEMP_FILE"
    echo "" >> "$TEMP_FILE"
    echo "### Fixed" >> "$TEMP_FILE"
    echo "- " >> "$TEMP_FILE"
    echo "" >> "$TEMP_FILE"
    tail -n +8 CHANGELOG.md >> "$TEMP_FILE"
    mv "$TEMP_FILE" CHANGELOG.md
}
echo -e "${GREEN}✓ CHANGELOG.md (새 섹션 추가됨 - 내용을 채워주세요)${NC}"

echo ""
echo -e "${BLUE}[4/5] Git 커밋...${NC}"
git add frontend/package.json frontend/android/app/build.gradle CHANGELOG.md
git commit -m "chore: bump version to $NEW_VERSION (versionCode $NEW_VERSION_CODE)"
echo -e "${GREEN}✓ 커밋 완료${NC}"

echo ""
echo -e "${BLUE}[5/5] Git 태그 생성...${NC}"
git tag -a "v$NEW_VERSION" -m "Release v$NEW_VERSION"
echo -e "${GREEN}✓ 태그 v$NEW_VERSION 생성${NC}"

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}버전 업데이트 완료!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "새 버전: ${GREEN}$NEW_VERSION${NC}"
echo -e "Version Code: ${GREEN}$NEW_VERSION_CODE${NC}"
echo ""
echo -e "${YELLOW}다음 단계:${NC}"
echo "1. CHANGELOG.md 내용 작성"
echo "2. git push origin develop --tags"
echo "3. cd frontend/android && ./gradlew bundleRelease"
echo ""
