"""
소셜 기능 핸들러 (그룹, 친구, 챌린지)
테이블: learning-test
"""

import json
import uuid
import random
import string
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Key, Attr

from utils.response import success_response as success, error_response as error

# 한국 시간대
KST = timezone(timedelta(hours=9))

# DynamoDB 테이블
_social_table = None

def get_social_table():
    """learning-test 테이블 가져오기"""
    global _social_table
    if _social_table is None:
        dynamodb = boto3.resource('dynamodb', region_name='us-east-1')
        _social_table = dynamodb.Table('learning-test')
    return _social_table


def _now_iso():
    """현재 시간 ISO 문자열"""
    return datetime.now(KST).isoformat()


def _generate_id(prefix=''):
    """UUID 생성"""
    return f"{prefix}{uuid.uuid4().hex[:12]}"


def _generate_invite_code():
    """6자리 초대 코드 생성"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))


def _get_week_number():
    """현재 주차 (예: 2026-W07)"""
    now = datetime.now(KST)
    return now.strftime('%Y-W%W')


def _get_month():
    """현재 월 (예: 2026-02)"""
    return datetime.now(KST).strftime('%Y-%m')


# ============================================================
# 사용자 프로필
# ============================================================

def handle_get_profile(body):
    """사용자 프로필 조회"""
    try:
        user_id = body.get('userId')
        if not user_id:
            return error('userId is required')

        table = get_social_table()
        response = table.get_item(
            Key={'PK': f'USER#{user_id}', 'SK': 'PROFILE'}
        )

        item = response.get('Item')
        if not item:
            # 프로필이 없으면 기본 프로필 생성
            return handle_create_profile(body)

        return success({
            'profile': {
                'userId': item.get('userId'),
                'nickname': item.get('nickname'),
                'profileImage': item.get('profileImage'),
                'level': item.get('level', 'Starter'),
                'currentStreak': int(item.get('currentStreak', 0)),
                'totalStreak': int(item.get('totalStreak', 0)),
                'totalMinutes': int(item.get('totalMinutes', 0)),
                'totalSessions': int(item.get('totalSessions', 0)),
                'status': item.get('status', 'offline'),
                'joinedAt': item.get('joinedAt'),
            }
        })
    except Exception as e:
        print(f"Error in handle_get_profile: {e}")
        return error(str(e))


def handle_create_profile(body):
    """사용자 프로필 생성"""
    try:
        user_id = body.get('userId')
        nickname = body.get('nickname', f'User{random.randint(1000, 9999)}')

        if not user_id:
            return error('userId is required')

        now = _now_iso()
        table = get_social_table()

        item = {
            'PK': f'USER#{user_id}',
            'SK': 'PROFILE',
            'GSI1PK': 'USERS',
            'GSI1SK': f'STREAK#0000#{user_id}',
            'userId': user_id,
            'nickname': nickname,
            'profileImage': None,
            'level': 'Starter',
            'currentStreak': 0,
            'totalStreak': 0,
            'totalMinutes': 0,
            'totalSessions': 0,
            'status': 'online',
            'joinedAt': now,
            'lastActiveAt': now,
            'createdAt': now,
            'updatedAt': now,
        }

        table.put_item(Item=item)

        return success({
            'message': 'Profile created',
            'profile': {
                'userId': user_id,
                'nickname': nickname,
                'level': 'Starter',
                'currentStreak': 0,
            }
        })
    except Exception as e:
        print(f"Error in handle_create_profile: {e}")
        return error(str(e))


def handle_update_profile(body):
    """사용자 프로필 업데이트"""
    try:
        user_id = body.get('userId')
        if not user_id:
            return error('userId is required')

        updates = {}
        if 'nickname' in body:
            updates['nickname'] = body['nickname']
        if 'profileImage' in body:
            updates['profileImage'] = body['profileImage']
        if 'status' in body:
            updates['status'] = body['status']

        if not updates:
            return error('No fields to update')

        updates['updatedAt'] = _now_iso()
        updates['lastActiveAt'] = _now_iso()

        # UpdateExpression 생성
        update_expr = 'SET ' + ', '.join(f'#{k} = :{k}' for k in updates.keys())
        expr_names = {f'#{k}': k for k in updates.keys()}
        expr_values = {f':{k}': v for k, v in updates.items()}

        table = get_social_table()
        table.update_item(
            Key={'PK': f'USER#{user_id}', 'SK': 'PROFILE'},
            UpdateExpression=update_expr,
            ExpressionAttributeNames=expr_names,
            ExpressionAttributeValues=expr_values,
        )

        return success({'message': 'Profile updated'})
    except Exception as e:
        print(f"Error in handle_update_profile: {e}")
        return error(str(e))


def handle_update_streak(body):
    """스트릭 업데이트 (세션 완료 시 호출)"""
    try:
        user_id = body.get('userId')
        session_minutes = body.get('minutes', 0)

        if not user_id:
            return error('userId is required')

        table = get_social_table()

        # 현재 프로필 조회
        response = table.get_item(
            Key={'PK': f'USER#{user_id}', 'SK': 'PROFILE'}
        )

        item = response.get('Item')
        if not item:
            # 프로필이 없으면 생성
            handle_create_profile(body)
            item = {'currentStreak': 0, 'totalStreak': 0, 'totalMinutes': 0, 'totalSessions': 0}

        # 스트릭 계산
        current_streak = int(item.get('currentStreak', 0)) + 1
        total_streak = max(int(item.get('totalStreak', 0)), current_streak)
        total_minutes = int(item.get('totalMinutes', 0)) + session_minutes
        total_sessions = int(item.get('totalSessions', 0)) + 1

        # 레벨 계산
        level = 'Starter'
        if total_streak >= 30:
            level = 'Diamond'
        elif total_streak >= 14:
            level = 'Gold'
        elif total_streak >= 7:
            level = 'Silver'
        elif total_streak >= 3:
            level = 'Bronze'

        now = _now_iso()

        # GSI1SK 업데이트 (스트릭 랭킹용)
        streak_padded = str(current_streak).zfill(4)

        table.update_item(
            Key={'PK': f'USER#{user_id}', 'SK': 'PROFILE'},
            UpdateExpression='SET currentStreak = :cs, totalStreak = :ts, totalMinutes = :tm, totalSessions = :tsn, #lvl = :lvl, GSI1SK = :gsi1sk, lastActiveAt = :la, updatedAt = :ua',
            ExpressionAttributeNames={'#lvl': 'level'},
            ExpressionAttributeValues={
                ':cs': current_streak,
                ':ts': total_streak,
                ':tm': total_minutes,
                ':tsn': total_sessions,
                ':lvl': level,
                ':gsi1sk': f'STREAK#{streak_padded}#{user_id}',
                ':la': now,
                ':ua': now,
            }
        )

        return success({
            'currentStreak': current_streak,
            'totalStreak': total_streak,
            'level': level,
            'totalMinutes': total_minutes,
        })
    except Exception as e:
        print(f"Error in handle_update_streak: {e}")
        return error(str(e))


# ============================================================
# 친구 기능
# ============================================================

def handle_add_friend(body):
    """친구 요청 보내기"""
    try:
        user_id = body.get('userId')
        friend_id = body.get('friendId')

        if not user_id or not friend_id:
            return error('userId and friendId are required')

        if user_id == friend_id:
            return error('Cannot add yourself as friend')

        table = get_social_table()
        now = _now_iso()

        # 친구 관계 생성 (양방향)
        # 요청 보낸 쪽
        table.put_item(Item={
            'PK': f'USER#{user_id}',
            'SK': f'FRIEND#{friend_id}',
            'GSI1PK': f'USER#{friend_id}',
            'GSI1SK': f'FRIEND#{user_id}',
            'status': 'pending_sent',
            'friendId': friend_id,
            'createdAt': now,
        })

        # 요청 받은 쪽
        table.put_item(Item={
            'PK': f'USER#{friend_id}',
            'SK': f'FRIEND#{user_id}',
            'GSI1PK': f'USER#{user_id}',
            'GSI1SK': f'FRIEND#{friend_id}',
            'status': 'pending_received',
            'friendId': user_id,
            'createdAt': now,
        })

        return success({'message': 'Friend request sent'})
    except Exception as e:
        print(f"Error in handle_add_friend: {e}")
        return error(str(e))


def handle_accept_friend(body):
    """친구 요청 수락"""
    try:
        user_id = body.get('userId')
        friend_id = body.get('friendId')

        if not user_id or not friend_id:
            return error('userId and friendId are required')

        table = get_social_table()
        now = _now_iso()

        # 양쪽 모두 accepted로 업데이트
        table.update_item(
            Key={'PK': f'USER#{user_id}', 'SK': f'FRIEND#{friend_id}'},
            UpdateExpression='SET #status = :s, acceptedAt = :at',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={':s': 'accepted', ':at': now}
        )

        table.update_item(
            Key={'PK': f'USER#{friend_id}', 'SK': f'FRIEND#{user_id}'},
            UpdateExpression='SET #status = :s, acceptedAt = :at',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={':s': 'accepted', ':at': now}
        )

        return success({'message': 'Friend request accepted'})
    except Exception as e:
        print(f"Error in handle_accept_friend: {e}")
        return error(str(e))


def handle_reject_friend(body):
    """친구 요청 거절"""
    try:
        user_id = body.get('userId')
        friend_id = body.get('friendId')

        if not user_id or not friend_id:
            return error('userId and friendId are required')

        table = get_social_table()

        # 양쪽 모두 삭제
        table.delete_item(Key={'PK': f'USER#{user_id}', 'SK': f'FRIEND#{friend_id}'})
        table.delete_item(Key={'PK': f'USER#{friend_id}', 'SK': f'FRIEND#{user_id}'})

        return success({'message': 'Friend request rejected'})
    except Exception as e:
        print(f"Error in handle_reject_friend: {e}")
        return error(str(e))


def handle_remove_friend(body):
    """친구 삭제"""
    return handle_reject_friend(body)  # 동일한 로직


def handle_get_friends(body):
    """친구 목록 조회"""
    try:
        user_id = body.get('userId')
        status_filter = body.get('status', 'accepted')  # accepted, pending_received, all

        if not user_id:
            return error('userId is required')

        table = get_social_table()

        response = table.query(
            KeyConditionExpression=Key('PK').eq(f'USER#{user_id}') & Key('SK').begins_with('FRIEND#')
        )

        friends = []
        for item in response.get('Items', []):
            if status_filter != 'all' and item.get('status') != status_filter:
                continue

            friend_id = item.get('friendId')

            # 친구 프로필 조회
            friend_profile = table.get_item(
                Key={'PK': f'USER#{friend_id}', 'SK': 'PROFILE'}
            ).get('Item', {})

            friends.append({
                'friendId': friend_id,
                'nickname': friend_profile.get('nickname', '알 수 없음'),
                'profileImage': friend_profile.get('profileImage'),
                'level': friend_profile.get('level', 'Starter'),
                'currentStreak': int(friend_profile.get('currentStreak', 0)),
                'status': item.get('status'),
                'userStatus': friend_profile.get('status', 'offline'),
                'createdAt': item.get('createdAt'),
            })

        return success({'friends': friends})
    except Exception as e:
        print(f"Error in handle_get_friends: {e}")
        return error(str(e))


# ============================================================
# 챌린지 기능
# ============================================================

def handle_get_challenges(body):
    """챌린지 목록 조회"""
    try:
        table = get_social_table()

        # 활성 챌린지 조회 (GSI1 사용)
        response = table.query(
            IndexName='GSI1',
            KeyConditionExpression=Key('GSI1PK').eq('CHALLENGES') & Key('GSI1SK').begins_with('ACTIVE#'),
            ScanIndexForward=True,  # 마감순 정렬
        )

        challenges = []
        for item in response.get('Items', []):
            challenges.append({
                'challengeId': item.get('challengeId'),
                'title': item.get('title'),
                'description': item.get('description'),
                'category': item.get('category'),
                'type': item.get('type'),
                'targetValue': int(item.get('targetValue', 0)),
                'unit': item.get('unit'),
                'reward': item.get('reward'),
                'difficulty': item.get('difficulty'),
                'gradient': item.get('gradient'),
                'iconName': item.get('iconName'),
                'participantCount': int(item.get('participantCount', 0)),
                'startDate': item.get('startDate'),
                'endDate': item.get('endDate'),
            })

        return success({'challenges': challenges})
    except Exception as e:
        print(f"Error in handle_get_challenges: {e}")
        return error(str(e))


def handle_join_challenge(body):
    """챌린지 참여"""
    try:
        user_id = body.get('userId')
        challenge_id = body.get('challengeId')
        nickname = body.get('nickname', 'User')

        if not user_id or not challenge_id:
            return error('userId and challengeId are required')

        table = get_social_table()
        now = _now_iso()

        # 챌린지 정보 조회
        challenge_response = table.get_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': 'META'}
        )
        challenge = challenge_response.get('Item')
        if not challenge:
            return error('Challenge not found')

        target_value = int(challenge.get('targetValue', 0))

        # 참여 기록 생성
        table.put_item(Item={
            'PK': f'CHALLENGE#{challenge_id}',
            'SK': f'PARTICIPANT#{user_id}',
            'GSI1PK': f'USER#{user_id}',
            'GSI1SK': f'CHALLENGE#{challenge_id}',
            'GSI2PK': f'CHALLENGE#{challenge_id}#RANKING',
            'GSI2SK': 'PROGRESS#0000',
            'userId': user_id,
            'nickname': nickname,
            'progress': 0,
            'targetValue': target_value,
            'progressPercent': 0,
            'status': 'in_progress',
            'completedAt': None,
            'joinedAt': now,
            'lastUpdatedAt': now,
        })

        # 참여자 수 증가
        table.update_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': 'META'},
            UpdateExpression='SET participantCount = participantCount + :inc',
            ExpressionAttributeValues={':inc': 1}
        )

        return success({'message': 'Joined challenge successfully'})
    except Exception as e:
        print(f"Error in handle_join_challenge: {e}")
        return error(str(e))


def handle_leave_challenge(body):
    """챌린지 탈퇴"""
    try:
        user_id = body.get('userId')
        challenge_id = body.get('challengeId')

        if not user_id or not challenge_id:
            return error('userId and challengeId are required')

        table = get_social_table()

        # 참여 기록 삭제
        table.delete_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': f'PARTICIPANT#{user_id}'}
        )

        # 참여자 수 감소
        table.update_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': 'META'},
            UpdateExpression='SET participantCount = participantCount - :dec',
            ExpressionAttributeValues={':dec': 1}
        )

        return success({'message': 'Left challenge successfully'})
    except Exception as e:
        print(f"Error in handle_leave_challenge: {e}")
        return error(str(e))


def handle_update_challenge_progress(body):
    """챌린지 진행도 업데이트"""
    try:
        user_id = body.get('userId')
        challenge_id = body.get('challengeId')
        increment = body.get('increment', 1)

        if not user_id or not challenge_id:
            return error('userId and challengeId are required')

        table = get_social_table()
        now = _now_iso()

        # 현재 참여 정보 조회
        response = table.get_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': f'PARTICIPANT#{user_id}'}
        )

        item = response.get('Item')
        if not item:
            return error('Not participating in this challenge')

        current_progress = int(item.get('progress', 0))
        target_value = int(item.get('targetValue', 100))
        new_progress = min(current_progress + increment, target_value)
        progress_percent = int((new_progress / target_value) * 100)

        # 완료 여부 확인
        status = 'completed' if new_progress >= target_value else 'in_progress'
        completed_at = now if status == 'completed' else None

        # 랭킹용 GSI2SK 업데이트
        progress_padded = str(new_progress).zfill(4)

        table.update_item(
            Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': f'PARTICIPANT#{user_id}'},
            UpdateExpression='SET progress = :p, progressPercent = :pp, #status = :s, completedAt = :ca, GSI2SK = :gsi2sk, lastUpdatedAt = :la',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={
                ':p': new_progress,
                ':pp': progress_percent,
                ':s': status,
                ':ca': completed_at,
                ':gsi2sk': f'PROGRESS#{progress_padded}',
                ':la': now,
            }
        )

        return success({
            'progress': new_progress,
            'targetValue': target_value,
            'progressPercent': progress_percent,
            'status': status,
        })
    except Exception as e:
        print(f"Error in handle_update_challenge_progress: {e}")
        return error(str(e))


def handle_get_my_challenges(body):
    """내 챌린지 목록 조회"""
    try:
        user_id = body.get('userId')

        if not user_id:
            return error('userId is required')

        table = get_social_table()

        # 내가 참여 중인 챌린지 조회 (GSI1 사용)
        response = table.query(
            IndexName='GSI1',
            KeyConditionExpression=Key('GSI1PK').eq(f'USER#{user_id}') & Key('GSI1SK').begins_with('CHALLENGE#')
        )

        my_challenges = []
        for item in response.get('Items', []):
            challenge_id = item.get('GSI1SK').replace('CHALLENGE#', '')

            # 챌린지 메타 정보 조회
            challenge_meta = table.get_item(
                Key={'PK': f'CHALLENGE#{challenge_id}', 'SK': 'META'}
            ).get('Item', {})

            my_challenges.append({
                'challengeId': challenge_id,
                'title': challenge_meta.get('title'),
                'description': challenge_meta.get('description'),
                'category': challenge_meta.get('category'),
                'gradient': challenge_meta.get('gradient'),
                'iconName': challenge_meta.get('iconName'),
                'progress': int(item.get('progress', 0)),
                'targetValue': int(item.get('targetValue', 0)),
                'progressPercent': int(item.get('progressPercent', 0)),
                'status': item.get('status'),
                'reward': challenge_meta.get('reward'),
                'endDate': challenge_meta.get('endDate'),
            })

        return success({'challenges': my_challenges})
    except Exception as e:
        print(f"Error in handle_get_my_challenges: {e}")
        return error(str(e))


def handle_get_challenge_ranking(body):
    """챌린지 내 랭킹 조회"""
    try:
        challenge_id = body.get('challengeId')
        limit = body.get('limit', 20)

        if not challenge_id:
            return error('challengeId is required')

        table = get_social_table()

        # GSI2로 랭킹 조회 (진행도 내림차순)
        response = table.query(
            IndexName='GSI2',
            KeyConditionExpression=Key('GSI2PK').eq(f'CHALLENGE#{challenge_id}#RANKING'),
            ScanIndexForward=False,  # 내림차순
            Limit=limit,
        )

        rankings = []
        for idx, item in enumerate(response.get('Items', []), start=1):
            rankings.append({
                'rank': idx,
                'userId': item.get('userId'),
                'nickname': item.get('nickname'),
                'progress': int(item.get('progress', 0)),
                'targetValue': int(item.get('targetValue', 0)),
                'progressPercent': int(item.get('progressPercent', 0)),
                'status': item.get('status'),
            })

        return success({'rankings': rankings})
    except Exception as e:
        print(f"Error in handle_get_challenge_ranking: {e}")
        return error(str(e))


# ============================================================
# 전체 랭킹
# ============================================================

def handle_get_streak_ranking(body):
    """스트릭 랭킹 조회"""
    try:
        limit = body.get('limit', 20)

        table = get_social_table()

        # GSI1로 스트릭 랭킹 조회
        response = table.query(
            IndexName='GSI1',
            KeyConditionExpression=Key('GSI1PK').eq('USERS'),
            ScanIndexForward=False,  # 내림차순 (스트릭 높은 순)
            Limit=limit,
        )

        rankings = []
        for idx, item in enumerate(response.get('Items', []), start=1):
            rankings.append({
                'rank': idx,
                'userId': item.get('userId'),
                'nickname': item.get('nickname'),
                'profileImage': item.get('profileImage'),
                'level': item.get('level'),
                'currentStreak': int(item.get('currentStreak', 0)),
                'totalMinutes': int(item.get('totalMinutes', 0)),
            })

        return success({'rankings': rankings})
    except Exception as e:
        print(f"Error in handle_get_streak_ranking: {e}")
        return error(str(e))


# ============================================================
# 그룹 기능
# ============================================================

def handle_create_group(body):
    """그룹 생성"""
    try:
        user_id = body.get('userId')
        name = body.get('name')
        description = body.get('description', '')
        max_members = body.get('maxMembers', 20)
        is_public = body.get('isPublic', True)
        weekly_goal = body.get('weeklyGoal', 5)
        tags = body.get('tags', [])

        if not user_id or not name:
            return error('userId and name are required')

        table = get_social_table()
        now = _now_iso()
        group_id = _generate_id('grp_')

        # 그룹 생성
        table.put_item(Item={
            'PK': f'GROUP#{group_id}',
            'SK': 'META',
            'GSI1PK': 'GROUPS',
            'GSI1SK': f'MEMBERS#0001#{group_id}',
            'groupId': group_id,
            'name': name,
            'description': description,
            'coverImage': None,
            'ownerId': user_id,
            'memberCount': 1,
            'maxMembers': max_members,
            'isPublic': is_public,
            'tags': tags,
            'weeklyGoal': weekly_goal,
            'createdAt': now,
            'updatedAt': now,
        })

        # 생성자를 멤버로 추가
        table.put_item(Item={
            'PK': f'GROUP#{group_id}',
            'SK': f'MEMBER#{user_id}',
            'GSI1PK': f'USER#{user_id}',
            'GSI1SK': f'GROUP#{group_id}',
            'userId': user_id,
            'role': 'owner',
            'weeklyProgress': 0,
            'totalContribution': 0,
            'joinedAt': now,
        })

        return success({
            'message': 'Group created',
            'groupId': group_id,
        })
    except Exception as e:
        print(f"Error in handle_create_group: {e}")
        return error(str(e))


def handle_get_group(body):
    """그룹 상세 조회"""
    try:
        group_id = body.get('groupId')

        if not group_id:
            return error('groupId is required')

        table = get_social_table()

        # 그룹 메타 정보
        response = table.get_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': 'META'}
        )

        item = response.get('Item')
        if not item:
            return error('Group not found')

        # 멤버 목록
        members_response = table.query(
            KeyConditionExpression=Key('PK').eq(f'GROUP#{group_id}') & Key('SK').begins_with('MEMBER#')
        )

        members = []
        for member in members_response.get('Items', []):
            # 멤버 프로필 조회
            user_id = member.get('userId')
            profile = table.get_item(
                Key={'PK': f'USER#{user_id}', 'SK': 'PROFILE'}
            ).get('Item', {})

            members.append({
                'userId': user_id,
                'nickname': profile.get('nickname', '알 수 없음'),
                'profileImage': profile.get('profileImage'),
                'level': profile.get('level'),
                'role': member.get('role'),
                'weeklyProgress': int(member.get('weeklyProgress', 0)),
                'joinedAt': member.get('joinedAt'),
            })

        return success({
            'group': {
                'groupId': item.get('groupId'),
                'name': item.get('name'),
                'description': item.get('description'),
                'coverImage': item.get('coverImage'),
                'ownerId': item.get('ownerId'),
                'memberCount': int(item.get('memberCount', 0)),
                'maxMembers': int(item.get('maxMembers', 20)),
                'isPublic': item.get('isPublic', True),
                'tags': item.get('tags', []),
                'weeklyGoal': int(item.get('weeklyGoal', 5)),
                'createdAt': item.get('createdAt'),
            },
            'members': members,
        })
    except Exception as e:
        print(f"Error in handle_get_group: {e}")
        return error(str(e))


def handle_get_groups(body):
    """그룹 목록 조회 (공개 그룹)"""
    try:
        limit = body.get('limit', 20)

        table = get_social_table()

        # 인기순 (멤버 수 순)
        response = table.query(
            IndexName='GSI1',
            KeyConditionExpression=Key('GSI1PK').eq('GROUPS'),
            ScanIndexForward=False,
            Limit=limit,
        )

        groups = []
        for item in response.get('Items', []):
            if item.get('isPublic', True):
                groups.append({
                    'groupId': item.get('groupId'),
                    'name': item.get('name'),
                    'description': item.get('description'),
                    'coverImage': item.get('coverImage'),
                    'memberCount': int(item.get('memberCount', 0)),
                    'maxMembers': int(item.get('maxMembers', 20)),
                    'tags': item.get('tags', []),
                    'weeklyGoal': int(item.get('weeklyGoal', 5)),
                })

        return success({'groups': groups})
    except Exception as e:
        print(f"Error in handle_get_groups: {e}")
        return error(str(e))


def handle_get_my_groups(body):
    """내 그룹 목록 조회"""
    try:
        user_id = body.get('userId')

        if not user_id:
            return error('userId is required')

        table = get_social_table()

        # 내가 속한 그룹 조회 (GSI1)
        response = table.query(
            IndexName='GSI1',
            KeyConditionExpression=Key('GSI1PK').eq(f'USER#{user_id}') & Key('GSI1SK').begins_with('GROUP#')
        )

        my_groups = []
        for item in response.get('Items', []):
            group_id = item.get('GSI1SK').replace('GROUP#', '')

            # 그룹 메타 정보 조회
            group_meta = table.get_item(
                Key={'PK': f'GROUP#{group_id}', 'SK': 'META'}
            ).get('Item', {})

            my_groups.append({
                'groupId': group_id,
                'name': group_meta.get('name'),
                'description': group_meta.get('description'),
                'coverImage': group_meta.get('coverImage'),
                'memberCount': int(group_meta.get('memberCount', 0)),
                'weeklyGoal': int(group_meta.get('weeklyGoal', 5)),
                'myRole': item.get('role'),
                'myWeeklyProgress': int(item.get('weeklyProgress', 0)),
            })

        return success({'groups': my_groups})
    except Exception as e:
        print(f"Error in handle_get_my_groups: {e}")
        return error(str(e))


def handle_join_group(body):
    """그룹 가입"""
    try:
        user_id = body.get('userId')
        group_id = body.get('groupId')

        if not user_id or not group_id:
            return error('userId and groupId are required')

        table = get_social_table()
        now = _now_iso()

        # 그룹 정보 확인
        group_response = table.get_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': 'META'}
        )
        group = group_response.get('Item')
        if not group:
            return error('Group not found')

        member_count = int(group.get('memberCount', 0))
        max_members = int(group.get('maxMembers', 20))

        if member_count >= max_members:
            return error('Group is full')

        # 멤버 추가
        table.put_item(Item={
            'PK': f'GROUP#{group_id}',
            'SK': f'MEMBER#{user_id}',
            'GSI1PK': f'USER#{user_id}',
            'GSI1SK': f'GROUP#{group_id}',
            'userId': user_id,
            'role': 'member',
            'weeklyProgress': 0,
            'totalContribution': 0,
            'joinedAt': now,
        })

        # 멤버 수 증가 및 GSI1SK 업데이트
        new_count = member_count + 1
        count_padded = str(new_count).zfill(4)

        table.update_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': 'META'},
            UpdateExpression='SET memberCount = :mc, GSI1SK = :gsi1sk, updatedAt = :ua',
            ExpressionAttributeValues={
                ':mc': new_count,
                ':gsi1sk': f'MEMBERS#{count_padded}#{group_id}',
                ':ua': now,
            }
        )

        return success({'message': 'Joined group successfully'})
    except Exception as e:
        print(f"Error in handle_join_group: {e}")
        return error(str(e))


def handle_leave_group(body):
    """그룹 탈퇴"""
    try:
        user_id = body.get('userId')
        group_id = body.get('groupId')

        if not user_id or not group_id:
            return error('userId and groupId are required')

        table = get_social_table()
        now = _now_iso()

        # 멤버 삭제
        table.delete_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': f'MEMBER#{user_id}'}
        )

        # 멤버 수 감소
        response = table.get_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': 'META'}
        )
        group = response.get('Item', {})
        new_count = max(0, int(group.get('memberCount', 1)) - 1)
        count_padded = str(new_count).zfill(4)

        table.update_item(
            Key={'PK': f'GROUP#{group_id}', 'SK': 'META'},
            UpdateExpression='SET memberCount = :mc, GSI1SK = :gsi1sk, updatedAt = :ua',
            ExpressionAttributeValues={
                ':mc': new_count,
                ':gsi1sk': f'MEMBERS#{count_padded}#{group_id}',
                ':ua': now,
            }
        )

        return success({'message': 'Left group successfully'})
    except Exception as e:
        print(f"Error in handle_leave_group: {e}")
        return error(str(e))


# ============================================================
# 초대 코드
# ============================================================

def handle_create_invite_code(body):
    """초대 코드 생성"""
    try:
        user_id = body.get('userId')
        invite_type = body.get('type', 'friend')  # friend, group
        target_id = body.get('targetId', user_id)  # groupId or userId
        max_uses = body.get('maxUses', 10)
        expires_days = body.get('expiresDays', 7)

        if not user_id:
            return error('userId is required')

        table = get_social_table()
        now = _now_iso()
        code = _generate_invite_code()

        # TTL 계산 (만료일)
        expires_at = datetime.now(KST) + timedelta(days=expires_days)
        ttl = int(expires_at.timestamp())

        table.put_item(Item={
            'PK': f'INVITE#{code}',
            'SK': 'META',
            'code': code,
            'type': invite_type,
            'targetId': target_id,
            'createdBy': user_id,
            'usedCount': 0,
            'maxUses': max_uses,
            'expiresAt': expires_at.isoformat(),
            'ttl': ttl,
            'createdAt': now,
        })

        return success({
            'code': code,
            'expiresAt': expires_at.isoformat(),
        })
    except Exception as e:
        print(f"Error in handle_create_invite_code: {e}")
        return error(str(e))


def handle_use_invite_code(body):
    """초대 코드 사용"""
    try:
        user_id = body.get('userId')
        code = body.get('code', '').upper()

        if not user_id or not code:
            return error('userId and code are required')

        table = get_social_table()

        # 초대 코드 조회
        response = table.get_item(
            Key={'PK': f'INVITE#{code}', 'SK': 'META'}
        )

        item = response.get('Item')
        if not item:
            return error('Invalid invite code')

        # 사용 횟수 확인
        used_count = int(item.get('usedCount', 0))
        max_uses = int(item.get('maxUses', 10))

        if used_count >= max_uses:
            return error('Invite code has reached maximum uses')

        invite_type = item.get('type')
        target_id = item.get('targetId')

        # 초대 타입에 따른 처리
        if invite_type == 'friend':
            # 친구 추가
            handle_add_friend({'userId': target_id, 'friendId': user_id})
            # 자동 수락
            handle_accept_friend({'userId': target_id, 'friendId': user_id})
            result_message = 'Friend added successfully'
        elif invite_type == 'group':
            # 그룹 가입
            handle_join_group({'userId': user_id, 'groupId': target_id})
            result_message = 'Joined group successfully'
        else:
            return error('Unknown invite type')

        # 사용 횟수 증가
        table.update_item(
            Key={'PK': f'INVITE#{code}', 'SK': 'META'},
            UpdateExpression='SET usedCount = usedCount + :inc',
            ExpressionAttributeValues={':inc': 1}
        )

        return success({
            'message': result_message,
            'type': invite_type,
            'targetId': target_id,
        })
    except Exception as e:
        print(f"Error in handle_use_invite_code: {e}")
        return error(str(e))


# ============================================================
# 커스텀 챌린지 생성
# ============================================================

def handle_create_custom_challenge(body):
    """사용자 커스텀 챌린지 생성"""
    try:
        user_id = body.get('userId')
        title = body.get('title', '')
        description = body.get('description', '')
        target_value = body.get('targetValue', 7)
        unit = body.get('unit', '일')
        difficulty = body.get('difficulty', 'easy')

        if not user_id or not title:
            return error('userId and title are required')

        table = get_social_table()
        now = _now_iso()
        challenge_id = _generate_id('cust_')

        # 이번 달 마지막 날
        today = datetime.now(KST)
        end_of_month = (today.replace(day=1) + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        end_date = end_of_month.strftime('%Y-%m-%d')

        # 난이도별 아이콘 및 색상
        difficulty_configs = {
            'easy': {'iconName': 'Target', 'gradient': '#10b981'},
            'medium': {'iconName': 'Flame', 'gradient': '#f59e0b'},
            'hard': {'iconName': 'Trophy', 'gradient': '#ef4444'},
        }
        config = difficulty_configs.get(difficulty, difficulty_configs['easy'])

        # 챌린지 생성
        table.put_item(Item={
            'PK': f'CHALLENGE#{challenge_id}',
            'SK': 'META',
            'GSI1PK': 'CHALLENGES',
            'GSI1SK': f'ACTIVE#{end_date}#{challenge_id}',
            'GSI2PK': 'CHALLENGES#POPULAR',
            'GSI2SK': 'PARTICIPANTS#0001',
            'challengeId': challenge_id,
            'title': title,
            'description': description,
            'category': '커스텀',
            'type': 'count',
            'targetValue': target_value,
            'unit': unit,
            'reward': f'🎯 {title} 달성!',
            'difficulty': difficulty,
            'gradient': config['gradient'],
            'iconName': config['iconName'],
            'participantCount': 1,
            'startDate': today.strftime('%Y-%m-%d'),
            'endDate': end_date,
            'isActive': True,
            'isCustom': True,
            'createdBy': user_id,
            'createdAt': now,
        })

        # 생성자를 자동 참여
        table.put_item(Item={
            'PK': f'CHALLENGE#{challenge_id}',
            'SK': f'PARTICIPANT#{user_id}',
            'GSI1PK': f'USER#{user_id}',
            'GSI1SK': f'CHALLENGE#{challenge_id}',
            'GSI2PK': f'CHALLENGE#{challenge_id}#RANKING',
            'GSI2SK': 'PROGRESS#0000',
            'userId': user_id,
            'nickname': body.get('nickname', 'User'),
            'progress': 0,
            'targetValue': target_value,
            'progressPercent': 0,
            'status': 'in_progress',
            'completedAt': None,
            'joinedAt': now,
            'lastUpdatedAt': now,
        })

        return success({
            'message': 'Custom challenge created',
            'challengeId': challenge_id,
            'title': title,
        })
    except Exception as e:
        print(f"Error in handle_create_custom_challenge: {e}")
        return error(str(e))


# ============================================================
# 초기 챌린지 데이터 생성
# ============================================================

def handle_seed_challenges(body):
    """기본 챌린지 데이터 생성 (관리자용)"""
    try:
        table = get_social_table()
        now = _now_iso()

        # 이번 달 마지막 날
        today = datetime.now(KST)
        end_of_month = (today.replace(day=1) + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        end_date = end_of_month.strftime('%Y-%m-%d')

        challenges = [
            {
                'challengeId': 'ch_7day_streak',
                'title': '7일 연속 AI 전화하기',
                'description': '매일 AI 튜터와 영어로 대화하기',
                'category': '습관형성',
                'type': 'streak',
                'targetValue': 7,
                'unit': '일',
                'reward': '🔥 불타는 학습자',
                'difficulty': 'easy',
                'gradient': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                'iconName': 'Flame',
            },
            {
                'challengeId': 'ch_1000_words',
                'title': '이번 주 1000단어 말하기',
                'description': '일주일 동안 총 1000단어 달성',
                'category': '실력향상',
                'type': 'count',
                'targetValue': 1000,
                'unit': '단어',
                'reward': '💬 수다쟁이',
                'difficulty': 'medium',
                'gradient': 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                'iconName': 'MessageCircle',
            },
            {
                'challengeId': 'ch_30day_master',
                'title': '30일 연속 학습 챌린지',
                'description': '한 달간 매일 AI와 대화하기',
                'category': '마스터',
                'type': 'streak',
                'targetValue': 30,
                'unit': '일',
                'reward': '🏆 마스터 학습자',
                'difficulty': 'hard',
                'gradient': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                'iconName': 'Trophy',
            },
            {
                'challengeId': 'ch_morning',
                'title': '아침 영어 습관',
                'description': '오전 9시 전 AI 전화하기 (5일)',
                'category': '생활습관',
                'type': 'count',
                'targetValue': 5,
                'unit': '회',
                'reward': '🌅 얼리버드',
                'difficulty': 'medium',
                'gradient': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                'iconName': 'Clock',
            },
            {
                'challengeId': 'ch_pronunciation',
                'title': '발음 마스터',
                'description': 'AI 발음 점수 90점 이상 달성하기',
                'category': '스킬업',
                'type': 'count',
                'targetValue': 10,
                'unit': '회',
                'reward': '🎤 발음왕',
                'difficulty': 'hard',
                'gradient': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                'iconName': 'Mic',
            },
            {
                'challengeId': 'ch_expressions',
                'title': '새 표현 50개 배우기',
                'description': '새로운 영어 표현 습득하기',
                'category': '어휘력',
                'type': 'count',
                'targetValue': 50,
                'unit': '개',
                'reward': '📚 표현왕',
                'difficulty': 'medium',
                'gradient': 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
                'iconName': 'BookOpen',
            },
        ]

        for ch in challenges:
            table.put_item(Item={
                'PK': f"CHALLENGE#{ch['challengeId']}",
                'SK': 'META',
                'GSI1PK': 'CHALLENGES',
                'GSI1SK': f"ACTIVE#{end_date}#{ch['challengeId']}",
                'GSI2PK': 'CHALLENGES#POPULAR',
                'GSI2SK': 'PARTICIPANTS#0000',
                **ch,
                'participantCount': 0,
                'startDate': today.strftime('%Y-%m-%d'),
                'endDate': end_date,
                'isActive': True,
                'createdBy': 'system',
                'createdAt': now,
            })

        return success({
            'message': f'Created {len(challenges)} challenges',
            'challenges': [c['title'] for c in challenges],
        })
    except Exception as e:
        print(f"Error in handle_seed_challenges: {e}")
        return error(str(e))
