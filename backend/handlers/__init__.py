"""
핸들러 모듈
Request handlers for all API endpoints
"""

from .chat import handle_chat, handle_translate, handle_analyze, handle_generate_hints, handle_generate_quiz, handle_paraphrase, handle_preprocess_text
from .tts_stt import (
    handle_tts,
    handle_stt,
    handle_get_transcribe_url,
    handle_clone_voice,
    handle_tts_custom_voice
)
from .session import (
    handle_start_session,
    handle_end_session,
    handle_save_message,
    handle_get_sessions,
    handle_get_session_detail,
    handle_delete_session,
    handle_get_session_summaries
)
from .settings import handle_save_settings, handle_get_settings
# memory.py 삭제됨 - AgentCore Memory로 대체
# from .memory import handle_save_user_memory, handle_get_user_memory, handle_extract_user_info
from .pet import (
    handle_upload_pet_image,
    handle_save_pet,
    handle_get_pet,
    handle_delete_pet
)
from .tutor import (
    handle_save_custom_tutor,
    handle_get_custom_tutor,
    handle_delete_custom_tutor
)
from .scenario import (
    handle_save_custom_scenario,
    handle_get_custom_scenarios,
    handle_delete_custom_scenario
)
from .schedule import (
    handle_schedule_call,
    handle_get_scheduled_calls,
    handle_cancel_scheduled_call
)
from .usage import handle_get_usage, handle_increment_usage
from .quiz import (
    handle_generate_and_save_quiz,
    handle_get_quizzes,
    handle_get_quiz_detail,
    handle_get_pending_quiz,
    handle_save_quiz_result
)
from .social import (
    # 프로필
    handle_get_profile,
    handle_create_profile,
    handle_update_profile,
    handle_update_streak,
    # 친구
    handle_add_friend,
    handle_accept_friend,
    handle_reject_friend,
    handle_remove_friend,
    handle_get_friends,
    # 챌린지
    handle_get_challenges,
    handle_join_challenge,
    handle_leave_challenge,
    handle_update_challenge_progress,
    handle_get_my_challenges,
    handle_get_challenge_ranking,
    handle_create_custom_challenge,
    # 랭킹
    handle_get_streak_ranking,
    # 그룹
    handle_create_group,
    handle_get_group,
    handle_get_groups,
    handle_get_my_groups,
    handle_join_group,
    handle_leave_group,
    # 초대
    handle_create_invite_code,
    handle_use_invite_code,
    # 초기 데이터
    handle_seed_challenges,
)

# 액션 → 핸들러 매핑
ACTION_HANDLERS = {
    'chat': handle_chat,
    'tts': handle_tts,
    'stt': handle_stt,
    'translate': handle_translate,
    'analyze': handle_analyze,
    'generate_hints': handle_generate_hints,
    'generate_quiz': handle_generate_quiz,
    'paraphrase': handle_paraphrase,
    'save_settings': handle_save_settings,
    'get_settings': handle_get_settings,
    'start_session': handle_start_session,
    'end_session': handle_end_session,
    'save_message': handle_save_message,
    'get_sessions': handle_get_sessions,
    'get_session_detail': handle_get_session_detail,
    'delete_session': handle_delete_session,
    'get_session_summaries': handle_get_session_summaries,
    'get_transcribe_url': handle_get_transcribe_url,
    'upload_pet_image': handle_upload_pet_image,
    'save_pet': handle_save_pet,
    'get_pet': handle_get_pet,
    'delete_pet': handle_delete_pet,
    'save_custom_tutor': handle_save_custom_tutor,
    'get_custom_tutor': handle_get_custom_tutor,
    'delete_custom_tutor': handle_delete_custom_tutor,
    'clone_voice': handle_clone_voice,
    'tts_custom_voice': handle_tts_custom_voice,
    # memory API 삭제됨 - AgentCore Memory가 자동 처리
    # 'save_user_memory': handle_save_user_memory,
    # 'get_user_memory': handle_get_user_memory,
    # 'extract_user_info': handle_extract_user_info,
    'get_usage': handle_get_usage,
    'increment_usage': handle_increment_usage,
    'save_custom_scenario': handle_save_custom_scenario,
    'get_custom_scenarios': handle_get_custom_scenarios,
    'delete_custom_scenario': handle_delete_custom_scenario,
    'schedule_call': handle_schedule_call,
    'get_scheduled_calls': handle_get_scheduled_calls,
    'cancel_scheduled_call': handle_cancel_scheduled_call,
    # 퀴즈 관리
    'generate_and_save_quiz': handle_generate_and_save_quiz,
    'get_quizzes': handle_get_quizzes,
    'get_quiz_detail': handle_get_quiz_detail,
    'get_pending_quiz': handle_get_pending_quiz,
    'save_quiz_result': handle_save_quiz_result,
    # 텍스트 전처리
    'preprocess_text': handle_preprocess_text,
    # ===== 소셜 기능 (learning-test 테이블) =====
    # 프로필
    'get_profile': handle_get_profile,
    'create_profile': handle_create_profile,
    'update_profile': handle_update_profile,
    'update_streak': handle_update_streak,
    # 친구
    'add_friend': handle_add_friend,
    'accept_friend': handle_accept_friend,
    'reject_friend': handle_reject_friend,
    'remove_friend': handle_remove_friend,
    'get_friends': handle_get_friends,
    # 챌린지
    'get_challenges': handle_get_challenges,
    'join_challenge': handle_join_challenge,
    'leave_challenge': handle_leave_challenge,
    'update_challenge_progress': handle_update_challenge_progress,
    'get_my_challenges': handle_get_my_challenges,
    'get_challenge_ranking': handle_get_challenge_ranking,
    'create_custom_challenge': handle_create_custom_challenge,
    # 랭킹
    'get_streak_ranking': handle_get_streak_ranking,
    # 그룹
    'create_group': handle_create_group,
    'get_group': handle_get_group,
    'get_groups': handle_get_groups,
    'get_my_groups': handle_get_my_groups,
    'join_group': handle_join_group,
    'leave_group': handle_leave_group,
    # 초대
    'create_invite_code': handle_create_invite_code,
    'use_invite_code': handle_use_invite_code,
    # 관리자
    'seed_challenges': handle_seed_challenges,
}
