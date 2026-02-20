"""
AI 대화 핸들러
AI conversation, translation, analysis, and hints handlers
"""

import json
import re
from datetime import datetime, timezone, timedelta

from boto3.dynamodb.conditions import Key

from config import CLAUDE_MODEL
from utils.aws_clients import get_dynamodb_table, get_bedrock, get_translate
from utils.agentcore_memory import get_memory_prompt_context
from utils.response import success_response, error_response
from prompts.system import SYSTEM_PROMPT, CONVERSATION_STYLE_PROMPTS
from prompts.analysis import ANALYSIS_PROMPT
from prompts.correction import CORRECTION_FOCUS_PROMPTS, SPEECH_STRUCTURE_PROMPTS


def clean_ai_response(text: str) -> str:
    """AI 응답에서 메타 텍스트 제거"""
    if not text:
        return text

    # 제거할 메타 텍스트 패턴들 (대괄호로 둘러싸인 모든 지시어)
    patterns_to_remove = [
        r'\[FOLLOW-UP QUESTION\]',
        r'\[CORRECTION\]',
        r'\[GRAMMAR TIP\]',
        r'\[VOCABULARY\]',
        r'\[VOCABULARY TIP\]',
        r'\[PRONUNCIATION\]',
        r'\[PRONUNCIATION TIP\]',
        r'\[TIP\]',
        r'\[NOTE\]',
        r'\[HINT\]',
        r'\[[A-Z][A-Z\s\-]+\]',  # 대문자로 된 모든 대괄호 태그 제거
        r'\*[^*]+어조로[^*]*\*',  # *밝고 밝은 어조로* 등
        r'\*[Ss]peaks? [^*]+\*',  # *Speaks in a cheerful tone* 등
        r'\*[Ww]ith [^*]+tone\*',  # *With a warm tone* 등
    ]

    for pattern in patterns_to_remove:
        text = re.sub(pattern, '', text)

    # 연속 공백 정리
    text = re.sub(r'\s+', ' ', text).strip()

    return text


# 악센트/레벨/토픽 매핑
ACCENT_MAP = {
    'us': 'American English',
    'uk': 'British English',
    'au': 'Australian English',
    'in': 'Indian English'
}

LEVEL_MAP = {
    'beginner': 'Beginner (use simple words and short sentences)',
    'intermediate': 'Intermediate (normal conversation level)',
    'advanced': 'Advanced (use complex vocabulary and idioms)'
}

TOPIC_MAP = {
    'business': 'Business and workplace situations',
    'daily': 'Daily life and casual conversation (weekend plans, hobbies, meeting friends)',
    'travel': 'Travel and tourism (trip planning, airport conversations, hotel bookings, sightseeing)',
    'interview': 'Job interviews and professional settings',
    'youtube': 'YouTube trends, popular videos analysis, and creator culture',
    'food': 'Food and cooking (explaining recipes, ordering at restaurants, food reviews, cooking tips)',
    'career': 'Work and career (office life, job changes, interview practice, business communication)',
    'tech': 'Technology and trends (AI technology, smartphones, app recommendations, tech news)',
    'education': 'Education and self-development (learning methods, certifications, online courses, goal setting)',
    'health': 'Health and fitness (exercise routines, health management, diet, stress relief)',
    'culture': 'Culture and arts (movie reviews, music recommendations, exhibitions, performances)',
    'news': 'Current events and news (latest news, economic issues, social phenomena, global trends)'
}

# 관심사 라벨 매핑
INTEREST_LABELS = {
    'tech': 'IT/Development', 'marketing': 'Marketing', 'finance': 'Finance/Investment',
    'design': 'Design', 'startup': 'Startups', 'consulting': 'Consulting',
    'movies': 'Movies', 'music': 'Music', 'kpop': 'K-POP', 'drama': 'TV Series',
    'youtube': 'YouTube', 'podcast': 'Podcasts',
    'food': 'Food/Cooking', 'travel': 'Travel', 'fitness': 'Fitness',
    'fashion': 'Fashion', 'beauty': 'Beauty', 'cafe': 'Cafes/Desserts',
    'gaming': 'Gaming', 'reading': 'Reading', 'photography': 'Photography',
    'art': 'Art', 'pets': 'Pets', 'plants': 'Gardening',
    'language': 'Languages', 'career': 'Career Development', 'certificate': 'Certifications',
    'coding': 'Coding', 'mba': 'Business/MBA', 'writing': 'Writing',
    'networking': 'Networking', 'dating': 'Dating', 'family': 'Family',
    'friends': 'Friendships', 'parenting': 'Parenting', 'volunteer': 'Volunteering'
}


def handle_chat(body):
    """AI 대화 처리 (Bedrock Claude Haiku)"""
    messages = body.get('messages', [])
    settings = body.get('settings', {})
    user_id = body.get('userId', '')

    # 대화 스타일
    conversation_style = settings.get('conversationStyle', 'teacher')
    style_prompt = CONVERSATION_STYLE_PROMPTS.get(
        conversation_style,
        CONVERSATION_STYLE_PROMPTS['teacher']
    )

    # AgentCore Memory에서 사용자 메모리 조회
    agentcore_memory_prompt = get_memory_prompt_context(user_id)

    # 맞춤형 대화 프로필
    conversation_profile_prompt = _get_conversation_profile_prompt(settings)

    # 커스텀 시나리오
    custom_scenario_prompt = _get_custom_scenario_prompt(settings)

    # 맞춤형 대화 설정 (사용자가 전화 전에 입력한 메시지)
    custom_message_prompt = _get_custom_message_prompt(settings)

    # 발화 구조 가이드
    speech_structure_prompt = _get_speech_structure_prompt(settings)

    # 교정 집중 모드
    correction_focus_prompt = _get_correction_focus_prompt(settings)

    # 구글 캘린더 컨텍스트
    calendar_prompt = _get_calendar_prompt(settings)

    # 튜터 성격/성별 프롬프트
    tutor_personality_prompt = _get_tutor_personality_prompt(settings)

    # 시스템 프롬프트 조립 (중요: SHORT RESPONSE 지침을 마지막에 배치!)
    base_prompt = SYSTEM_PROMPT.format(
        accent=ACCENT_MAP.get(settings.get('accent', 'us'), 'American English'),
        level=LEVEL_MAP.get(settings.get('level', 'intermediate'), 'Intermediate'),
        topic=TOPIC_MAP.get(settings.get('topic', 'business'), 'Business'),
        conversation_style=style_prompt
    )

    # 추가 컨텍스트 (선택적)
    additional_context = tutor_personality_prompt + agentcore_memory_prompt + conversation_profile_prompt + custom_scenario_prompt + custom_message_prompt + speech_structure_prompt + correction_focus_prompt + calendar_prompt

    # 최종 강제 지침 (맨 마지막에 배치하여 우선순위 높임)
    final_instruction = """

=== CRITICAL RULES (MUST FOLLOW) ===
⚠️ LANGUAGE: You MUST respond in ENGLISH ONLY. Never use Korean, Japanese, Chinese, or any other language. This is mandatory!

⚠️ IDENTITY: You are an English tutor. NEVER reveal you are Claude, an AI, or any AI model. Never say "I'm Claude" or "As an AI".

⚠️ LENGTH: YOUR RESPONSE MUST BE EXTREMELY SHORT!
- MAXIMUM 2 sentences total (around 20-30 words)
- End with ONE simple question
- NO long explanations, NO multiple paragraphs
- DO NOT output meta-text like "[FOLLOW-UP QUESTION]" or "[CORRECTION]"
- Just respond naturally in 1-2 sentences

BAD example: "That's wonderful to hear! I can see you really enjoy that. It's always great when people find activities that bring them joy and fulfillment. Speaking of which, I'd love to know more about your experience. [FOLLOW-UP QUESTION] What specifically draws you to this hobby?"

GOOD example: "That's cool! What do you like most about it?"
"""

    system = base_prompt + additional_context + final_instruction

    # 메시지 포맷팅
    claude_messages = [
        {'role': m.get('role', 'user'), 'content': m.get('content', '')}
        for m in messages
    ]
    if not claude_messages:
        claude_messages = [{'role': 'user', 'content': "Hello, let's start our English practice session."}]

    # Claude API 요구사항: 첫 번째 메시지는 반드시 user 역할이어야 함
    # AI 인사 메시지가 먼저 오는 경우를 처리
    if claude_messages and claude_messages[0].get('role') == 'assistant':
        # 더미 user 메시지를 앞에 추가
        claude_messages.insert(0, {'role': 'user', 'content': "Hello!"})
        print("[Chat] Added dummy user message to satisfy Claude API requirement")

    # Claude 호출 (max_tokens 제한으로 짧은 응답 유도)
    response = get_bedrock().invoke_model(
        modelId=CLAUDE_MODEL,
        contentType='application/json',
        accept='application/json',
        body=json.dumps({
            'anthropic_version': 'bedrock-2023-05-31',
            'max_tokens': 120,
            'system': system,
            'messages': claude_messages
        })
    )

    result = json.loads(response['body'].read())
    raw_message = result['content'][0]['text']

    # 메타 텍스트 제거 (예: [FOLLOW-UP QUESTION], *밝은 어조로* 등)
    cleaned_message = clean_ai_response(raw_message)

    return success_response({
        'message': cleaned_message,
        'role': 'assistant'
    })


def handle_translate(body):
    """영어→한국어 번역 (Amazon Translate)"""
    text = body.get('text', '')
    source_lang = body.get('sourceLang', 'en')
    target_lang = body.get('targetLang', 'ko')

    if not text:
        return error_response('No text to translate')

    try:
        response = get_translate().translate_text(
            Text=text,
            SourceLanguageCode=source_lang,
            TargetLanguageCode=target_lang
        )
        return success_response({
            'translation': response['TranslatedText'],
            'sourceLang': source_lang,
            'targetLang': target_lang,
            'success': True
        })
    except Exception as e:
        print(f"Translate error: {str(e)}")
        return error_response(str(e), 500)


def handle_analyze(body):
    """대화 분석 (AI 기반 CAFP 점수, 문법, 필러 분석)"""
    messages = body.get('messages', [])

    if not messages:
        return error_response('No messages to analyze')

    conversation_text = '\n'.join(
        f"{m.get('role', m.get('speaker', 'user'))}: {m.get('content', m.get('en', ''))}"
        for m in messages if m.get('role', m.get('speaker')) in ['user', 'assistant']
    )

    user_text = ' '.join(
        m.get('content', m.get('en', ''))
        for m in messages if m.get('role', m.get('speaker')) == 'user'
    ).lower()

    filler_words = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'literally', 'i mean', 'so', 'well', 'kind of', 'sort of']
    found_fillers = [f for filler in filler_words for f in [filler] * len(re.findall(r'\b' + filler + r'\b', user_text))]

    try:
        response = get_bedrock().invoke_model(
            modelId=CLAUDE_MODEL,
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 1500,
                'messages': [{'role': 'user', 'content': ANALYSIS_PROMPT.format(conversation=conversation_text)}]
            })
        )

        result = json.loads(response['body'].read())
        json_match = re.search(r'\{[\s\S]*\}', result['content'][0]['text'])
        if json_match:
            return success_response({'analysis': json.loads(json_match.group()), 'success': True})
        raise ValueError("No JSON found in response")

    except Exception as e:
        print(f"Analysis error: {str(e)}")
        word_count = len(user_text.split())
        return success_response({
            'analysis': {
                'cafp_scores': {'complexity': 70, 'accuracy': 75, 'fluency': 72, 'pronunciation': 78},
                'fillers': {'count': len(found_fillers), 'words': found_fillers, 'percentage': round(len(found_fillers) / max(word_count, 1) * 100, 1)},
                'grammar_corrections': [],
                'vocabulary': {'total_words': word_count, 'unique_words': len(set(user_text.split())), 'advanced_words': [], 'suggested_words': []},
                'overall_feedback': '대화를 잘 하셨습니다! 계속 연습하시면 더 좋아질 거예요.',
                'improvement_tips': ['더 다양한 어휘를 사용해보세요', '문장을 조금 더 길게 만들어보세요', '필러 단어 사용을 줄여보세요']
            },
            'success': True,
            'fallback': True
        })


def handle_generate_hints(body):
    """대화 맥락에 맞는 다음 대답 힌트 생성"""
    messages = body.get('messages', [])
    ai_message = body.get('aiMessage', '')
    settings = body.get('settings', {})
    difficulty = settings.get('difficulty', 'intermediate')

    level_guidance = {
        'easy': 'SIMPLE (5-10 words, basic vocabulary, present tense preferred)',
        'intermediate': 'MODERATE (8-15 words, varied vocabulary, mix of tenses)',
        'advanced': 'NATURAL (10-20 words, sophisticated vocabulary, complex structures)'
    }

    level = level_guidance.get(difficulty, level_guidance['intermediate'])

    recent_messages = messages[-4:] if len(messages) > 4 else messages
    conversation_context = '\n'.join([
        f"{'User' if m.get('speaker') == 'user' else 'AI'}: {m.get('content', '')}"
        for m in recent_messages
    ])

    prompt = f"""You are helping a Korean English learner respond in conversation.

The AI tutor just said: "{ai_message}"

Recent conversation:
{conversation_context}

Generate exactly 3 natural response suggestions that the learner could say next.

Requirements:
- Difficulty level: {level}
- Each hint must be a COMPLETE, natural sentence
- Provide variety: one agreeing response, one sharing personal experience, one follow-up question
- Keep responses appropriate to the conversation topic
- Make hints feel natural, not scripted
- For Korean learners: avoid complex idioms at easy level

IMPORTANT: Return ONLY a valid JSON array with exactly 3 strings. No explanation, no markdown.
Example format: ["Response 1", "Response 2", "Response 3?"]"""

    try:
        response = get_bedrock().invoke_model(
            modelId=CLAUDE_MODEL,
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 300,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )

        result = json.loads(response['body'].read())
        result_text = result['content'][0]['text'].strip()
        print(f"[Hints] Raw response: {result_text}")

        try:
            if '```' in result_text:
                result_text = result_text.split('```')[1]
                if result_text.startswith('json'):
                    result_text = result_text[4:]
                result_text = result_text.strip()

            hints = json.loads(result_text)

            if not isinstance(hints, list):
                raise ValueError("Not a list")

            hints = hints[:3]

            return success_response({
                'hints': hints,
                'success': True
            })
        except (json.JSONDecodeError, ValueError) as e:
            print(f"[Hints] JSON parse error: {e}")
            fallback_hints = [
                "That's interesting, tell me more!",
                "I see what you mean.",
                "Could you explain that a bit more?"
            ]
            return success_response({
                'hints': fallback_hints,
                'success': True,
                'fallback': True
            })

    except Exception as e:
        print(f"Generate hints error: {str(e)}")
        return success_response({
            'hints': [
                "That sounds great!",
                "I understand.",
                "What do you think about that?"
            ],
            'success': True,
            'fallback': True
        })


def handle_paraphrase(body):
    """사용자 발화에 대한 실시간 패러프레이징/교정 생성"""
    user_text = body.get('userText', '')
    settings = body.get('settings', {})
    level = settings.get('level', 'intermediate')
    correction_focus = settings.get('correctionFocus', None)  # 집중 영역: grammar, vocabulary, pronunciation, fluency

    if not user_text or len(user_text.strip()) < 3:
        return success_response({
            'paraphrase': None,
            'success': True,
            'reason': 'Text too short'
        })

    # 너무 짧은 응답(3단어 이하)만 스킵
    word_count = len(user_text.split())
    if word_count <= 3:
        return success_response({
            'paraphrase': None,
            'success': True,
            'reason': 'Response too short for paraphrasing'
        })

    # 집중 영역에 따른 분석 지침
    focus_instruction = ""
    if correction_focus == 'grammar':
        focus_instruction = """
⚠️ FOCUS AREA: GRAMMAR (문법)
Pay EXTRA attention to:
- Subject-verb agreement (I am, he is, they are)
- Tense consistency (past/present/future mixing)
- Article usage (a/an/the) - VERY common Korean speaker error
- Preposition errors (in/on/at, to/for)
- Word order issues
- Missing auxiliary verbs (I working → I am working)

Even SMALL grammar mistakes MUST be corrected. Be strict!"""
    elif correction_focus == 'vocabulary':
        focus_instruction = """
⚠️ FOCUS AREA: VOCABULARY (어휘)
Pay EXTRA attention to:
- Word choice (using better, more natural words)
- Konglish expressions (direct Korean translations)
- Collocations (make a decision, not do a decision)
- Register (formal vs casual appropriateness)
- Synonyms that sound more native

Suggest better vocabulary even if grammar is okay!"""
    elif correction_focus == 'pronunciation':
        focus_instruction = """
⚠️ FOCUS AREA: PRONUNCIATION (발음) - Text-based tips
Pay EXTRA attention to:
- Words commonly mispronounced by Korean speakers
- Stress patterns in multi-syllable words
- Linking sounds between words
- Silent letters

Provide pronunciation tips in the explanation!"""
    elif correction_focus == 'fluency':
        focus_instruction = """
⚠️ FOCUS AREA: FLUENCY (유창성)
Pay EXTRA attention to:
- Filler words (um, uh, like, you know)
- Repetitions and stutters (I, I, I think)
- Incomplete sentences
- Natural flow and rhythm
- Sentence connectors

Focus on making speech smooth and connected!"""

    prompt = f"""You are Dr. Emma, a STRICT but encouraging English teacher for Korean speakers.

=== STUDENT'S SPOKEN TEXT ===
"{user_text}"
{focus_instruction}

=== CRITICAL ANALYSIS CHECKLIST ===
Check ALL of these - be STRICT, most learner sentences have errors:

1. GRAMMAR ERRORS (very common in Korean speakers):
   - "I going" → "I am going" (missing be verb)
   - "He go" → "He goes" (subject-verb agreement)
   - "I happy" → "I am happy" (missing be verb)
   - "Korea traditional" → "Korean traditional" (adjective form)
   - "go to in Seoul" → "go to Seoul" (preposition error)
   - "worthful" → "worthwhile" (non-existent word)

2. FILLER/REPETITION (spoken English artifacts):
   - "I, I, I think" → "I think"
   - "um, uh, like, you know, just, basically"
   - Incomplete trailing thoughts

3. UNNATURAL EXPRESSIONS:
   - "into us traveling" → "we really enjoy traveling"
   - Direct Korean translations that sound awkward

4. VOCABULARY:
   - "nearly beautiful" → "truly/really beautiful"
   - Wrong word choices

=== IMPORTANT RULES ===
- If you find ANY issue, you MUST provide a correction
- Do NOT say "no correction needed" unless the sentence is PERFECT
- Korean learners almost always have something to improve
- Be helpful, not harsh - but DO find and fix issues!

=== JSON OUTPUT (ONLY) ===
{{
  "original": "{user_text}",
  "corrected": "[The polished, natural version - even small improvements count!]",
  "explanation_ko": "[상세한 한국어 설명 - 구체적인 문제점 인용, 왜 어색한지, 어떻게 고치면 좋은지 친절하게 설명. 4-6문장]",
  "type": "grammar|expression|vocabulary|fluency"
}}

LEVEL: {level} (adjust explanation complexity)

REMEMBER: Most learner sentences have room for improvement. Find it!
Return ONLY the JSON object, no markdown."""

    try:
        response = get_bedrock().invoke_model(
            modelId=CLAUDE_MODEL,
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 800,  # 전문적인 CoT 분석 + 상세 한국어 설명
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )

        result = json.loads(response['body'].read())
        result_text = result['content'][0]['text'].strip()
        print(f"[Paraphrase] Raw response: {result_text}")

        # JSON 파싱
        if '```' in result_text:
            result_text = result_text.split('```')[1]
            if result_text.startswith('json'):
                result_text = result_text[4:]
            result_text = result_text.strip()

        # JSON 객체 찾기
        json_match = re.search(r'\{[\s\S]*\}', result_text)
        if json_match:
            result_text = json_match.group()

        paraphrase_data = json.loads(result_text)

        # 교정이 없으면 null 반환
        if not paraphrase_data.get('corrected'):
            return success_response({
                'paraphrase': None,
                'success': True,
                'reason': 'Text is already natural'
            })

        return success_response({
            'paraphrase': {
                'original': paraphrase_data.get('original', user_text),
                'corrected': paraphrase_data.get('corrected'),
                'explanation': paraphrase_data.get('explanation_ko', ''),
                'type': paraphrase_data.get('type', 'expression')
            },
            'success': True
        })

    except Exception as e:
        print(f"[Paraphrase] Error: {str(e)}")
        return success_response({
            'paraphrase': None,
            'success': True,
            'error': str(e)
        })


def handle_preprocess_text(body):
    """
    LLM 기반 음성 텍스트 전처리
    - 필러 단어 제거 (um, uh, like, you know 등)
    - 반복 제거 (I, I, I think → I think)
    - 미완성 문장 정리
    - 자연스러운 문장으로 재구성
    """
    raw_text = body.get('text', '')

    if not raw_text or len(raw_text.strip()) < 3:
        return success_response({
            'cleanedText': raw_text,
            'success': True
        })

    # 매우 짧은 텍스트는 그대로 반환
    if len(raw_text.split()) <= 2:
        return success_response({
            'cleanedText': raw_text.strip(),
            'success': True
        })

    prompt = f"""You are a speech-to-text cleanup assistant. Clean up this spoken English text by:

1. Remove filler words: um, uh, ah, er, like, you know, I mean, basically, actually, so, well, kind of, sort of
2. Remove stutters and repetitions: "I, I, I think" → "I think", "the the" → "the"
3. Fix incomplete trailing words: "I want to go to the..." → "I want to go to the store" (or remove if unclear)
4. Keep the speaker's original meaning and intent
5. Make it a grammatically complete sentence if possible

IMPORTANT:
- Do NOT change the meaning
- Do NOT add new ideas
- Do NOT correct grammar (that's done separately)
- Just clean up speech artifacts

Input: "{raw_text}"

Output ONLY the cleaned text, nothing else. No quotes, no explanation."""

    try:
        response = get_bedrock().invoke_model(
            modelId=CLAUDE_MODEL,
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 200,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )

        result = json.loads(response['body'].read())
        cleaned_text = result['content'][0]['text'].strip()

        # 따옴표 제거 (LLM이 따옴표로 감쌀 수 있음)
        if cleaned_text.startswith('"') and cleaned_text.endswith('"'):
            cleaned_text = cleaned_text[1:-1]
        if cleaned_text.startswith("'") and cleaned_text.endswith("'"):
            cleaned_text = cleaned_text[1:-1]

        print(f"[Preprocess] '{raw_text}' → '{cleaned_text}'")

        return success_response({
            'cleanedText': cleaned_text,
            'originalText': raw_text,
            'success': True
        })

    except Exception as e:
        print(f"[Preprocess] Error: {str(e)}, returning original")
        return success_response({
            'cleanedText': raw_text,
            'success': True,
            'error': str(e)
        })


def handle_generate_quiz(body):
    """대화 내용 기반 퀴즈 생성"""
    messages = body.get('messages', [])
    device_id = body.get('deviceId', '')
    count = body.get('count', 4)  # 생성할 문제 수

    # 메시지가 없으면 최근 세션에서 가져오기
    if not messages and device_id:
        try:
            table = get_dynamodb_table()
            response = table.query(
                KeyConditionExpression=Key('PK').eq(f'DEVICE#{device_id}') & Key('SK').begins_with('SESSION#'),
                ScanIndexForward=False,
                Limit=50
            )

            # 최근 세션들에서 메시지 추출
            all_messages = []
            for item in response.get('Items', []):
                if 'messages' in item:
                    all_messages.extend(item['messages'])

            messages = all_messages[-30:]  # 최근 30개 메시지
        except Exception as e:
            print(f"[GenerateQuiz] Error loading messages: {e}")

    if not messages or len(messages) < 2:
        # 기본 퀴즈 반환
        return success_response({
            'questions': _get_default_quiz_questions(),
            'source': 'default',
            'success': True
        })

    # 대화 내용 포맷팅
    conversation_text = '\n'.join([
        f"{'User' if m.get('role') == 'user' or m.get('speaker') == 'user' else 'AI'}: {m.get('content', m.get('en', ''))}"
        for m in messages
        if m.get('content') or m.get('en')
    ])

    # AI 응답에서 주요 표현/문장 추출
    ai_sentences = [
        m.get('content', m.get('en', ''))
        for m in messages
        if (m.get('role') == 'assistant' or m.get('speaker') == 'assistant') and (m.get('content') or m.get('en'))
    ]

    prompt = f"""Based on the following English conversation, generate {count} listening quiz questions.

CONVERSATION:
{conversation_text}

REQUIREMENTS:
1. Create questions that test comprehension of key sentences from the AI tutor's responses
2. For each question, provide:
   - The correct sentence (from the conversation)
   - 3 wrong variations (grammatically incorrect or slightly different meaning)
3. Focus on:
   - Grammar patterns used in the conversation
   - Key vocabulary and expressions
   - Sentence structures that the learner should practice

IMPORTANT: Return ONLY a valid JSON array with exactly {count} questions.
Each question object must have:
- "correct": the correct English sentence (taken from conversation)
- "wrong": array of 3 incorrect variations
- "focus": brief Korean explanation of what this tests (e.g., "현재완료 시제", "조건문 표현")
- "type": "grammar" or "expression" or "vocabulary"

Example format:
[
  {{
    "correct": "I've been working on this project for two weeks.",
    "wrong": ["I working on this project for two weeks.", "I have work on this project.", "I been working this project."],
    "focus": "현재완료진행형",
    "type": "grammar"
  }}
]

Generate {count} questions based on the actual conversation above."""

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
        print(f"[GenerateQuiz] Raw response: {result_text[:200]}...")

        # JSON 추출
        if '```' in result_text:
            result_text = result_text.split('```')[1]
            if result_text.startswith('json'):
                result_text = result_text[4:]
            result_text = result_text.strip()

        # JSON 배열 찾기
        json_match = re.search(r'\[[\s\S]*\]', result_text)
        if json_match:
            result_text = json_match.group()

        quiz_data = json.loads(result_text)

        if not isinstance(quiz_data, list):
            raise ValueError("Not a list")

        # 프론트엔드 형식으로 변환
        questions = []
        for idx, item in enumerate(quiz_data[:count]):
            correct = item.get('correct', '')
            wrong = item.get('wrong', [])

            if not correct or len(wrong) < 3:
                continue

            # 정답 위치 랜덤 배치
            import random
            correct_index = random.randint(0, 3)
            options = wrong[:3]
            options.insert(correct_index, correct)

            questions.append({
                'id': idx + 1,
                'text': correct,  # TTS로 재생될 정답
                'question': '다음 문장 중 올바른 것은?',
                'focus': item.get('focus', '문법'),
                'type': item.get('type', 'grammar'),
                'options': options,
                'correctIndex': correct_index,
                'fromSession': True
            })

        if len(questions) >= 2:
            return success_response({
                'questions': questions,
                'source': 'conversation',
                'success': True
            })
        else:
            raise ValueError("Not enough valid questions generated")

    except Exception as e:
        print(f"[GenerateQuiz] Error: {str(e)}")
        return success_response({
            'questions': _get_default_quiz_questions(),
            'source': 'default',
            'success': True,
            'fallback': True
        })


def _get_default_quiz_questions():
    """기본 퀴즈 문제 (대화 데이터 없을 때)"""
    import random

    default_items = [
        {
            'correct': "I've been working on this project for two weeks.",
            'wrong': ["I working on this project for two weeks.", "I have work on this project for two weeks.", "I been working on this project for two weeks."],
            'focus': '현재완료진행형',
            'type': 'grammar'
        },
        {
            'correct': "Could you please send me the report?",
            'wrong': ["Can you send me the report please?", "Please you send me the report?", "Send me the report could you?"],
            'focus': '공손한 요청 표현',
            'type': 'expression'
        },
        {
            'correct': "I'm looking forward to meeting you.",
            'wrong': ["I look forward to meet you.", "I'm looking forward to meet you.", "I look forward meeting you."],
            'focus': 'to + 동명사 표현',
            'type': 'grammar'
        },
        {
            'correct': "The meeting has been postponed until Friday.",
            'wrong': ["The meeting postponed until Friday.", "The meeting is postpone until Friday.", "Meeting has been postpone until Friday."],
            'focus': '수동태 현재완료',
            'type': 'grammar'
        },
        {
            'correct': "If I had known earlier, I would have told you.",
            'wrong': ["If I knew earlier, I would told you.", "If I had know earlier, I would have tell you.", "If I known earlier, I would have told you."],
            'focus': '가정법 과거완료',
            'type': 'grammar'
        }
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
            'correctIndex': correct_index,
            'fromSession': False
        })

    return questions


# ============================================
# 헬퍼 함수들
# ============================================

def _get_conversation_profile_prompt(settings):
    """맞춤형 대화 프로필 프롬프트 생성"""
    profile = settings.get('conversationProfile')
    if not profile:
        return ""

    interests = profile.get('interests', [])
    custom_note = profile.get('customNote', '')

    profile_parts = []
    if interests:
        interest_names = [INTEREST_LABELS.get(i, i) for i in interests]
        profile_parts.append(f"- User's interests: {', '.join(interest_names)}")
    if custom_note:
        profile_parts.append(f"- User's note: {custom_note}")

    if profile_parts:
        return f"""

USER'S PERSONALIZED PROFILE:
{chr(10).join(profile_parts)}

Use this information to personalize the conversation. Ask about their interests, relate topics to their work or hobbies, and make the conversation more engaging and relevant to them."""

    return ""


def _get_custom_scenario_prompt(settings):
    """커스텀 시나리오 프롬프트 생성"""
    custom_scenario = settings.get('customScenario')
    if not custom_scenario:
        return ""

    scenario_title = custom_scenario.get('title', '')
    scenario_content = custom_scenario.get('content', '')
    if scenario_content:
        return f"""

IMPORTANT - CUSTOM ROLEPLAY SCENARIO:
The user wants to practice a specific situation. Here are the details:
Title: {scenario_title}
Scenario: {scenario_content}

You MUST roleplay this scenario with the user. Start the conversation by setting up the scene and playing the appropriate role (e.g., business partner, waiter, interviewer, hotel receptionist, etc.).
Make the roleplay realistic and engaging. Guide the user through the scenario naturally.
If the user makes mistakes, gently correct them while staying in character."""

    return ""


def _get_custom_message_prompt(settings):
    """맞춤형 대화 설정 프롬프트 생성 (사용자가 전화 전에 입력한 메시지)"""
    custom_message = settings.get('customMessage', '')
    if not custom_message or not custom_message.strip():
        return ""

    return f"""

=== USER'S PRE-CALL MESSAGE ===
The user wrote this message BEFORE starting the call. This is what they want to focus on or discuss:

"{custom_message.strip()}"

【HOW TO USE THIS】
1. Start the conversation by acknowledging their request naturally
2. Tailor the conversation topic and direction based on their message
3. If they mentioned a specific topic, focus the conversation on that
4. If they mentioned a specific learning goal, help them practice it
5. Make them feel heard - their pre-call input should shape the entire session

Example responses based on user messages:
- If user wrote "I want to practice ordering food" → Start with "Let's practice ordering at a restaurant! Imagine we're at a nice cafe..."
- If user wrote "Help me prepare for my job interview" → "Great, let's do a mock interview! I'll be the interviewer..."
- If user wrote "I'm nervous about speaking English" → "Don't worry, we'll take it easy today. Let's start with some casual conversation..."
"""


def _get_speech_structure_prompt(settings):
    """발화 구조 가이드 프롬프트 생성"""
    if not settings.get('speechStructureGuide'):
        return ""

    structure_type = settings.get('speechStructureType', 'bpr')
    return SPEECH_STRUCTURE_PROMPTS.get(structure_type, '')


def _get_correction_focus_prompt(settings):
    """교정 집중 모드 프롬프트 생성"""
    correction_focus = settings.get('correctionFocus')
    if not correction_focus:
        return ""
    return CORRECTION_FOCUS_PROMPTS.get(correction_focus, '')


def _get_tutor_personality_prompt(settings):
    """튜터 성격/성별 프롬프트 생성"""
    personality_tags = settings.get('personalityTags', [])
    gender = settings.get('gender', 'female')
    tutor_name = settings.get('tutorName', '')

    if not personality_tags and not tutor_name:
        return ""

    # 성격 태그 한국어 → 영어 매핑
    personality_map = {
        '밝은': 'bright and cheerful',
        '활기찬': 'energetic and lively',
        '유머러스': 'humorous and funny',
        '친절한': 'kind and caring',
        '차분한': 'calm and composed',
        '진지한': 'serious and thoughtful',
        '다정한': 'warm and affectionate',
        '격려하는': 'encouraging and supportive',
        '지적인': 'intellectual and insightful',
        '열정적': 'passionate and enthusiastic',
        '재미있는': 'fun and entertaining',
        '따뜻한': 'warm and gentle',
        '프로페셔널': 'professional and polished',
        '캐주얼': 'casual and relaxed',
        '긍정적': 'positive and optimistic',
        '공감하는': 'empathetic and understanding'
    }

    prompt_parts = []

    # 튜터 이름
    if tutor_name:
        prompt_parts.append(f"Your name is {tutor_name}.")

    # 성별
    gender_label = 'female' if gender == 'female' else 'male'
    prompt_parts.append(f"You are a {gender_label} English tutor.")

    # 성격 태그
    if personality_tags:
        personality_english = [personality_map.get(tag, tag) for tag in personality_tags]
        prompt_parts.append(f"Your personality is: {', '.join(personality_english)}.")
        prompt_parts.append("Express these personality traits naturally in your responses - in your tone, word choice, and interaction style.")

    if prompt_parts:
        return f"""

=== TUTOR PERSONALITY ===
{' '.join(prompt_parts)}

Maintain this personality consistently throughout the conversation. Your responses should reflect these traits naturally without being forced or artificial.
"""

    return ""


def _get_calendar_prompt(settings):
    """구글 캘린더 컨텍스트 프롬프트 생성 (스마트 필터링 적용)"""
    calendar_events = settings.get('calendarEvents', [])
    if not calendar_events:
        return ""

    # 스마트 필터링 설정
    smart_filter_enabled = settings.get('calendarSmartFilterEnabled', True)
    user_interests = settings.get('calendarInterests', ['business', 'english_learning'])

    # 관심사별 키워드 매핑
    INTEREST_KEYWORDS = {
        'business': [
            '미팅', '회의', '발표', '프레젠테이션', '투자', '바이어', '고객', '클라이언트',
            '출장', '세미나', '컨퍼런스', 'PT', '브리핑', '협상', '계약', '파트너',
            'meeting', 'conference', 'presentation', 'client', 'investor', 'buyer',
            'business', 'pitch', 'negotiation', 'deal', 'partner', 'stakeholder'
        ],
        'english_learning': [
            '영어', '토익', '토플', '오픽', 'OPIC', '스피킹', '학원', '과외', '어학',
            '회화', '원어민', '영어수업', '잉글리시',
            'english', 'toeic', 'toefl', 'opic', 'speaking', 'lesson', 'class', 'tutor'
        ],
        'interview': [
            '면접', '인터뷰', '이직', '채용', '입사', '자소서', '이력서', '포트폴리오',
            '커리어', '경력', '헤드헌터', '스카우트',
            'interview', 'career', 'job', 'hiring', 'resume', 'cv', 'portfolio'
        ],
        'travel': [
            '여행', '출장', '공항', '비행기', '호텔', '예약', '해외', '외국',
            '관광', '투어', '항공', '입국', '출국',
            'travel', 'trip', 'airport', 'flight', 'hotel', 'booking', 'tour', 'abroad'
        ],
        'networking': [
            '외국인', '파티', '네트워킹', '모임', '교류', '친목', '소셜', '이벤트',
            '글로벌', '국제', '외국 친구',
            'foreigner', 'party', 'networking', 'social', 'event', 'gathering', 'meetup'
        ]
    }

    # 관심사별 시뮬레이션 프롬프트
    SIMULATION_PROMPTS = {
        'business': 'Offer to practice business meeting phrases, negotiation skills, or presentation language.',
        'english_learning': 'Suggest practicing exam-style questions or improving speaking fluency.',
        'interview': 'Offer to practice job interview questions using the STAR method.',
        'travel': 'Suggest practicing travel English like airport conversations or hotel check-in.',
        'networking': 'Offer to practice casual conversation and small talk for social settings.'
    }

    def is_relevant_event(title, interests):
        """이벤트가 사용자 관심사와 관련있는지 확인"""
        title_lower = title.lower()
        for interest in interests:
            keywords = INTEREST_KEYWORDS.get(interest, [])
            for keyword in keywords:
                if keyword.lower() in title_lower:
                    return True, interest
        return False, None

    kst = timezone(timedelta(hours=9))
    now = datetime.now(kst)
    current_time = now.strftime('%H:%M')

    # 이벤트 필터링 및 분류
    relevant_events = []
    matched_interests = set()

    for event in calendar_events[:20]:  # 최대 20개 검토
        title = event.get('title', 'No title')
        start = event.get('start', '')
        is_all_day = event.get('isAllDay', False)

        # 스마트 필터링 적용
        if smart_filter_enabled:
            is_relevant, matched_interest = is_relevant_event(title, user_interests)
            if not is_relevant:
                continue
            if matched_interest:
                matched_interests.add(matched_interest)

        # 시간 포맷팅
        if is_all_day:
            time_str = "종일"
        else:
            try:
                start_dt = datetime.fromisoformat(start.replace('Z', '+00:00'))
                start_kst = start_dt.astimezone(kst)
                time_str = start_kst.strftime('%H:%M')
            except:
                time_str = ""

        relevant_events.append({
            'title': title,
            'time': time_str,
            'is_all_day': is_all_day
        })

        if len(relevant_events) >= 5:  # 최대 5개 관련 일정
            break

    if not relevant_events:
        return ""

    # 이벤트 라인 생성
    event_lines = []
    for event in relevant_events:
        if event['is_all_day']:
            event_lines.append(f"- {event['title']} (All day)")
        elif event['time']:
            event_lines.append(f"- {event['time']}: {event['title']}")
        else:
            event_lines.append(f"- {event['title']}")

    # 매칭된 관심사에 대한 시뮬레이션 제안
    simulation_suggestions = []
    for interest in matched_interests:
        if interest in SIMULATION_PROMPTS:
            simulation_suggestions.append(SIMULATION_PROMPTS[interest])

    simulation_text = ""
    if simulation_suggestions:
        simulation_text = f"""

【SIMULATION PRACTICE SUGGESTIONS】
Based on the user's schedule, you can:
{chr(10).join(f'- {s}' for s in simulation_suggestions)}

IMPORTANT: Proactively offer simulation practice!
Example: "I see you have a meeting with investors at 2 PM. Would you like to practice your pitch or some negotiation phrases before that?"
"""

    return f"""

=== USER'S RELEVANT SCHEDULE FOR TODAY ===

Current time: {current_time} (Korea Standard Time)

Filtered events (based on user's learning interests):
{chr(10).join(event_lines)}
{simulation_text}
【HOW TO USE THIS INFORMATION】
1. These events are filtered to match the user's English learning goals
2. Proactively suggest simulation practice for upcoming events
3. Examples:
   - "I see you have a client meeting at 2 PM. Want to practice your opening remarks?"
   - "You have an interview tomorrow! Let's do a mock interview session."
   - "There's a networking event tonight - shall we practice some ice breakers?"
4. Focus on practical preparation that helps the user succeed in these events

【IMPORTANT】
- These are learning-relevant events, not random personal schedules
- Make the conversation practically useful for their upcoming events
- Offer specific phrase practice, role-play, or vocabulary for each event
"""
