"""
퀴즈 관리 핸들러
Quiz generation, storage, and retrieval handlers
"""

import json
import re
import uuid
from datetime import datetime, timezone, timedelta
from decimal import Decimal

from boto3.dynamodb.conditions import Key

from config import CLAUDE_MODEL
from utils.aws_clients import get_dynamodb_table, get_bedrock
from utils.response import success_response, error_response

KST = timezone(timedelta(hours=9))


def handle_generate_and_save_quiz(body):
    """대화 내용 기반 퀴즈 생성 및 저장"""
    device_id = body.get('deviceId', '')
    user_id = body.get('userId', '')
    session_ids = body.get('sessionIds', [])  # 기반이 되는 세션 ID들
    count = body.get('count', 4)

    if not device_id and not user_id:
        return error_response('deviceId or userId required')

    table = get_dynamodb_table()
    pk = f'USER#{user_id}' if user_id else f'DEVICE#{device_id}'

    # 최근 세션에서 메시지 가져오기
    messages = []
    try:
        if session_ids:
            # 지정된 세션들에서 메시지 로드
            for sid in session_ids[:3]:
                response = table.query(
                    KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with(f'SESSION#{sid}')
                )
                for item in response.get('Items', []):
                    if 'messages' in item:
                        messages.extend(item['messages'])
        else:
            # 최근 세션들에서 메시지 로드
            response = table.query(
                KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with('SESSION#'),
                ScanIndexForward=False,
                Limit=20
            )
            for item in response.get('Items', []):
                if 'messages' in item:
                    messages.extend(item['messages'])
            session_ids = list(set(item.get('sessionId', '') for item in response.get('Items', []) if item.get('sessionId')))
    except Exception as e:
        print(f"[Quiz] Error loading messages: {e}")

    # 메시지가 충분하지 않으면 기본 퀴즈
    if len(messages) < 4:
        questions = _get_default_quiz_questions()
        source = 'default'
    else:
        # AI로 퀴즈 생성
        questions = _generate_quiz_from_messages(messages[-30:], count)
        source = 'conversation' if questions else 'default'
        if not questions:
            questions = _get_default_quiz_questions()

    # 퀴즈 저장
    quiz_id = str(uuid.uuid4())[:8]
    now = datetime.now(KST)
    date_str = now.strftime('%Y-%m-%d')

    quiz_item = {
        'PK': pk,
        'SK': f'QUIZ#{date_str}#{quiz_id}',
        'quizId': quiz_id,
        'questions': questions,
        'sourceSessionIds': session_ids[:3],
        'source': source,
        'questionCount': len(questions),
        'createdAt': now.isoformat(),
        'status': 'pending',  # pending, solved
        'score': None,
        'wrongAnswerIndices': [],
        'ttl': int((now + timedelta(days=90)).timestamp())
    }

    try:
        table.put_item(Item=_convert_to_dynamodb(quiz_item))
        print(f"[Quiz] Saved quiz {quiz_id} with {len(questions)} questions")
    except Exception as e:
        print(f"[Quiz] Error saving quiz: {e}")
        return error_response(str(e), 500)

    return success_response({
        'quizId': quiz_id,
        'questions': questions,
        'source': source,
        'createdAt': now.isoformat(),
        'success': True
    })


def handle_get_quizzes(body):
    """저장된 퀴즈 목록 조회"""
    device_id = body.get('deviceId', '')
    user_id = body.get('userId', '')
    status = body.get('status', None)  # 'pending', 'solved', or None for all
    limit = body.get('limit', 10)

    if not device_id and not user_id:
        return error_response('deviceId or userId required')

    table = get_dynamodb_table()
    pk = f'USER#{user_id}' if user_id else f'DEVICE#{device_id}'

    try:
        response = table.query(
            KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with('QUIZ#'),
            ScanIndexForward=False,  # 최신순
            Limit=limit * 2  # 필터링 여유분
        )

        quizzes = []
        for item in response.get('Items', []):
            if status and item.get('status') != status:
                continue
            quizzes.append({
                'quizId': item.get('quizId'),
                'questionCount': item.get('questionCount', 0),
                'source': item.get('source', 'default'),
                'createdAt': item.get('createdAt'),
                'status': item.get('status', 'pending'),
                'score': item.get('score'),
            })
            if len(quizzes) >= limit:
                break

        return success_response({
            'quizzes': quizzes,
            'count': len(quizzes),
            'success': True
        })
    except Exception as e:
        print(f"[Quiz] Error getting quizzes: {e}")
        return error_response(str(e), 500)


def handle_get_quiz_detail(body):
    """특정 퀴즈 상세 조회"""
    device_id = body.get('deviceId', '')
    user_id = body.get('userId', '')
    quiz_id = body.get('quizId', '')

    if not quiz_id:
        return error_response('quizId required')
    if not device_id and not user_id:
        return error_response('deviceId or userId required')

    table = get_dynamodb_table()
    pk = f'USER#{user_id}' if user_id else f'DEVICE#{device_id}'

    try:
        # SK 패턴으로 검색 (날짜 모름)
        response = table.query(
            KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with('QUIZ#'),
            ScanIndexForward=False
        )

        for item in response.get('Items', []):
            if item.get('quizId') == quiz_id:
                return success_response({
                    'quiz': {
                        'quizId': item.get('quizId'),
                        'questions': item.get('questions', []),
                        'source': item.get('source', 'default'),
                        'createdAt': item.get('createdAt'),
                        'status': item.get('status', 'pending'),
                        'score': item.get('score'),
                        'wrongAnswerIndices': item.get('wrongAnswerIndices', []),
                        'solvedAt': item.get('solvedAt'),
                    },
                    'success': True
                })

        return error_response('Quiz not found', 404)
    except Exception as e:
        print(f"[Quiz] Error getting quiz detail: {e}")
        return error_response(str(e), 500)


def handle_get_pending_quiz(body):
    """오늘 풀지 않은 퀴즈 조회 (또는 가장 최근 pending 퀴즈)"""
    device_id = body.get('deviceId', '')
    user_id = body.get('userId', '')

    if not device_id and not user_id:
        return error_response('deviceId or userId required')

    table = get_dynamodb_table()
    pk = f'USER#{user_id}' if user_id else f'DEVICE#{device_id}'
    today = datetime.now(KST).strftime('%Y-%m-%d')

    try:
        response = table.query(
            KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with('QUIZ#'),
            ScanIndexForward=False,
            Limit=10
        )

        # 오늘 생성된 pending 퀴즈 우선
        for item in response.get('Items', []):
            if item.get('status') == 'pending':
                created = item.get('createdAt', '')
                if created.startswith(today):
                    return success_response({
                        'quiz': {
                            'quizId': item.get('quizId'),
                            'questions': item.get('questions', []),
                            'source': item.get('source', 'default'),
                            'createdAt': item.get('createdAt'),
                        },
                        'isToday': True,
                        'success': True
                    })

        # 오늘 퀴즈 없으면 가장 최근 pending
        for item in response.get('Items', []):
            if item.get('status') == 'pending':
                return success_response({
                    'quiz': {
                        'quizId': item.get('quizId'),
                        'questions': item.get('questions', []),
                        'source': item.get('source', 'default'),
                        'createdAt': item.get('createdAt'),
                    },
                    'isToday': False,
                    'success': True
                })

        # pending 퀴즈 없음
        return success_response({
            'quiz': None,
            'success': True
        })
    except Exception as e:
        print(f"[Quiz] Error getting pending quiz: {e}")
        return error_response(str(e), 500)


def handle_save_quiz_result(body):
    """퀴즈 결과 저장"""
    device_id = body.get('deviceId', '')
    user_id = body.get('userId', '')
    quiz_id = body.get('quizId', '')
    score = body.get('score', 0)  # 정답 개수
    total = body.get('total', 0)  # 총 문제 수
    wrong_indices = body.get('wrongAnswerIndices', [])  # 틀린 문제 인덱스

    if not quiz_id:
        return error_response('quizId required')
    if not device_id and not user_id:
        return error_response('deviceId or userId required')

    table = get_dynamodb_table()
    pk = f'USER#{user_id}' if user_id else f'DEVICE#{device_id}'
    now = datetime.now(KST)

    try:
        # 퀴즈 찾기
        response = table.query(
            KeyConditionExpression=Key('PK').eq(pk) & Key('SK').begins_with('QUIZ#'),
            ScanIndexForward=False
        )

        target_sk = None
        for item in response.get('Items', []):
            if item.get('quizId') == quiz_id:
                target_sk = item.get('SK')
                break

        if not target_sk:
            return error_response('Quiz not found', 404)

        # 결과 업데이트
        table.update_item(
            Key={'PK': pk, 'SK': target_sk},
            UpdateExpression='SET #status = :status, score = :score, wrongAnswerIndices = :wrong, solvedAt = :solved, accuracy = :acc',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={
                ':status': 'solved',
                ':score': score,
                ':wrong': wrong_indices,
                ':solved': now.isoformat(),
                ':acc': round(score / total * 100, 1) if total > 0 else 0
            }
        )

        # 틀린 문제 있으면 복습 퀴즈 데이터로 저장
        if wrong_indices:
            _save_wrong_questions_for_review(table, pk, quiz_id, wrong_indices, response.get('Items', []))

        print(f"[Quiz] Saved result for {quiz_id}: {score}/{total}")

        return success_response({
            'quizId': quiz_id,
            'score': score,
            'total': total,
            'accuracy': round(score / total * 100, 1) if total > 0 else 0,
            'success': True
        })
    except Exception as e:
        print(f"[Quiz] Error saving result: {e}")
        return error_response(str(e), 500)


def _save_wrong_questions_for_review(table, pk, quiz_id, wrong_indices, items):
    """틀린 문제를 복습용으로 저장"""
    try:
        # 원본 퀴즈 찾기
        quiz_item = None
        for item in items:
            if item.get('quizId') == quiz_id:
                quiz_item = item
                break

        if not quiz_item or not quiz_item.get('questions'):
            return

        questions = quiz_item['questions']
        wrong_questions = [questions[i] for i in wrong_indices if i < len(questions)]

        if not wrong_questions:
            return

        # 복습 문제로 저장
        now = datetime.now(KST)
        review_id = str(uuid.uuid4())[:8]

        review_item = {
            'PK': pk,
            'SK': f'REVIEW#{now.strftime("%Y-%m-%d")}#{review_id}',
            'reviewId': review_id,
            'questions': wrong_questions,
            'sourceQuizId': quiz_id,
            'createdAt': now.isoformat(),
            'status': 'pending',
            'ttl': int((now + timedelta(days=30)).timestamp())
        }

        table.put_item(Item=_convert_to_dynamodb(review_item))
        print(f"[Quiz] Saved {len(wrong_questions)} wrong questions for review")
    except Exception as e:
        print(f"[Quiz] Error saving review questions: {e}")


def _generate_quiz_from_messages(messages, count=4):
    """메시지에서 퀴즈 생성 (AI 사용)"""
    conversation_text = '\n'.join([
        f"{'User' if m.get('role') == 'user' or m.get('speaker') == 'user' else 'AI'}: {m.get('content', m.get('en', ''))}"
        for m in messages
        if m.get('content') or m.get('en')
    ])

    if len(conversation_text) < 100:
        return None

    prompt = f"""Based on the following English conversation, generate {count} listening quiz questions.

CONVERSATION:
{conversation_text}

REQUIREMENTS:
1. Create questions that test comprehension of key sentences from the AI tutor's responses
2. For each question, provide:
   - The correct sentence (from the conversation)
   - 3 wrong variations (grammatically incorrect or slightly different meaning)
3. Focus on: Grammar patterns, Key vocabulary, Sentence structures

IMPORTANT: Return ONLY a valid JSON array with exactly {count} questions.
Each question object must have:
- "correct": the correct English sentence
- "wrong": array of 3 incorrect variations
- "focus": brief Korean explanation (e.g., "현재완료 시제")
- "type": "grammar" or "expression" or "vocabulary"

Example: [{{"correct": "I've been working.", "wrong": ["I working.", "I been work.", "I have work."], "focus": "현재완료진행형", "type": "grammar"}}]"""

    try:
        response = get_bedrock().invoke_model(
            modelId=CLAUDE_MODEL,
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 2000,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )

        result = json.loads(response['body'].read())
        result_text = result['content'][0]['text'].strip()

        # JSON 추출
        if '```' in result_text:
            result_text = result_text.split('```')[1]
            if result_text.startswith('json'):
                result_text = result_text[4:]
            result_text = result_text.strip()

        json_match = re.search(r'\[[\s\S]*\]', result_text)
        if json_match:
            result_text = json_match.group()

        quiz_data = json.loads(result_text)

        if not isinstance(quiz_data, list):
            return None

        # 프론트엔드 형식으로 변환
        import random
        questions = []
        for idx, item in enumerate(quiz_data[:count]):
            correct = item.get('correct', '')
            wrong = item.get('wrong', [])

            if not correct or len(wrong) < 3:
                continue

            correct_index = random.randint(0, 3)
            options = wrong[:3]
            options.insert(correct_index, correct)

            questions.append({
                'id': idx + 1,
                'text': correct,
                'question': '다음 문장 중 올바른 것은?',
                'focus': item.get('focus', '문법'),
                'type': item.get('type', 'grammar'),
                'options': options,
                'correctIndex': correct_index
            })

        return questions if len(questions) >= 2 else None
    except Exception as e:
        print(f"[Quiz] AI generation error: {e}")
        return None


def _get_default_quiz_questions():
    """기본 퀴즈 문제"""
    import random

    default_items = [
        {'correct': "I've been working on this project for two weeks.", 'wrong': ["I working on this project for two weeks.", "I have work on this project.", "I been working this project."], 'focus': '현재완료진행형', 'type': 'grammar'},
        {'correct': "Could you please send me the report?", 'wrong': ["Can you send me the report please?", "Please you send me the report?", "Send me the report could you?"], 'focus': '공손한 요청', 'type': 'expression'},
        {'correct': "I'm looking forward to meeting you.", 'wrong': ["I look forward to meet you.", "I'm looking forward to meet you.", "I look forward meeting you."], 'focus': 'to + 동명사', 'type': 'grammar'},
        {'correct': "The meeting has been postponed until Friday.", 'wrong': ["The meeting postponed until Friday.", "The meeting is postpone until Friday.", "Meeting has been postpone."], 'focus': '수동태 현재완료', 'type': 'grammar'},
        {'correct': "If I had known earlier, I would have told you.", 'wrong': ["If I knew earlier, I would told you.", "If I had know, I would have tell.", "If I known, I would told."], 'focus': '가정법 과거완료', 'type': 'grammar'}
    ]

    random.shuffle(default_items)
    questions = []

    for idx, item in enumerate(default_items[:4]):
        correct_index = random.randint(0, 3)
        options = item['wrong'][:3]
        options.insert(correct_index, item['correct'])

        questions.append({
            'id': idx + 1,
            'text': item['correct'],
            'question': '다음 문장 중 올바른 것은?',
            'focus': item['focus'],
            'type': item['type'],
            'options': options,
            'correctIndex': correct_index
        })

    return questions


def _convert_to_dynamodb(item):
    """Python 타입을 DynamoDB 타입으로 변환"""
    if isinstance(item, dict):
        return {k: _convert_to_dynamodb(v) for k, v in item.items()}
    elif isinstance(item, list):
        return [_convert_to_dynamodb(v) for v in item]
    elif isinstance(item, float):
        return Decimal(str(item))
    return item
