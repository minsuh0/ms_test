/**
 * @file components/GroupTab.jsx
 * @description 그룹 챌린지 탭 - 실제 API 연동
 */

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Target,
  Users,
  ChevronRight,
  ChevronDown,
  Trophy,
  Flame,
  Clock,
  MessageCircle,
  Plus,
  Share2,
  Crown,
  BookOpen,
  Mic,
  Star,
  Zap,
  Loader2,
  CheckCircle,
  RefreshCw,
  X,
  Copy,
  Check,
  Award
} from 'lucide-react'
import { haptic } from '../utils/capacitor'
import { getFromStorage, setToStorage } from '../utils/helpers'
import { useUserSettings } from '../context'
import {
  getProfile,
  createProfile,
  getChallenges,
  getMyChallenges,
  joinChallenge,
  leaveChallenge,
  getFriends,
  getStreakRanking,
  createInviteCode,
  updateStreak,
  createCustomChallenge
} from '../utils/api'
import './GroupTab.css'

// 아이콘 매핑
const ICON_MAP = {
  Flame,
  MessageCircle,
  Trophy,
  Clock,
  Mic,
  BookOpen,
  Star,
  Zap,
  Target,
  Users
}

// 난이도 라벨
const DIFFICULTY_LABELS = {
  easy: '쉬움',
  medium: '보통',
  hard: '어려움'
}

function GroupTab() {
  const navigate = useNavigate()
  const { settings } = useUserSettings()
  const [activeSubTab, setActiveSubTab] = useState('challenge')

  // API 데이터 상태
  const [profile, setProfile] = useState(null)
  const [challenges, setChallenges] = useState([])
  const [myChallenges, setMyChallenges] = useState([])
  const [friends, setFriends] = useState([])
  const [streakRanking, setStreakRanking] = useState([])

  // 로딩 상태
  const [loading, setLoading] = useState(true)
  const [joiningChallengeId, setJoiningChallengeId] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  // 에러 상태
  const [error, setError] = useState(null)

  // 모달 상태
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showCompletedModal, setShowCompletedModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [inviteCode, setInviteCode] = useState('')
  const [codeCopied, setCodeCopied] = useState(false)
  const [creatingChallenge, setCreatingChallenge] = useState(false)
  const [newChallenge, setNewChallenge] = useState({
    title: '',
    description: '',
    targetValue: 7,
    unit: '일',
    difficulty: 'easy'
  })

  // 커스텀 드롭다운 상태
  const [showUnitDropdown, setShowUnitDropdown] = useState(false)
  const [showDifficultyDropdown, setShowDifficultyDropdown] = useState(false)

  // 단위 옵션
  const UNIT_OPTIONS = [
    { value: '일', label: '일' },
    { value: '회', label: '회' },
    { value: '분', label: '분' },
    { value: '단어', label: '단어' }
  ]

  // 난이도 옵션
  const DIFFICULTY_OPTIONS = [
    { value: 'easy', label: '쉬움', color: '#059669', bg: '#ecfdf5' },
    { value: 'medium', label: '보통', color: '#d97706', bg: '#fef3c7' },
    { value: 'hard', label: '어려움', color: '#dc2626', bg: '#fef2f2' }
  ]

  // 드롭다운 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.custom-dropdown')) {
        setShowUnitDropdown(false)
        setShowDifficultyDropdown(false)
      }
    }

    if (showUnitDropdown || showDifficultyDropdown) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [showUnitDropdown, showDifficultyDropdown])

  // 사용자 스트릭 데이터 (로컬)
  const userStreak = useMemo(() => {
    const streakData = getFromStorage('streak_data', { currentStreak: 0, totalSessions: 0 })
    return streakData.currentStreak || 0
  }, [])

  // 총 학습 시간 (분)
  const totalMinutes = useMemo(() => {
    const sessions = getFromStorage('session_history', [])
    return sessions.reduce((acc, s) => acc + (s.duration || 0), 0)
  }, [])

  // 프로필 초기화 (없으면 생성)
  const initializeProfile = useCallback(async () => {
    try {
      const result = await getProfile()
      if (result.profile) {
        setProfile(result.profile)
        return result.profile
      }
    } catch (err) {
      // 프로필이 없으면 생성
      if (err.message?.includes('not found') || err.message?.includes('Profile')) {
        try {
          const nickname = settings?.name || '학습자'
          const createResult = await createProfile(nickname)
          if (createResult.profile) {
            setProfile(createResult.profile)
            return createResult.profile
          }
        } catch (createErr) {
          console.error('Profile creation failed:', createErr)
        }
      }
    }
    return null
  }, [settings?.name])

  // 데이터 로드
  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // 병렬로 데이터 로드
      const [challengesResult, myChallengesResult, friendsResult, rankingResult] = await Promise.allSettled([
        getChallenges(),
        getMyChallenges(),
        getFriends('accepted'),
        getStreakRanking(10)
      ])

      // 챌린지 목록
      if (challengesResult.status === 'fulfilled' && challengesResult.value.challenges) {
        setChallenges(challengesResult.value.challenges)
      }

      // 내 챌린지
      if (myChallengesResult.status === 'fulfilled' && myChallengesResult.value.challenges) {
        setMyChallenges(myChallengesResult.value.challenges)
      }

      // 친구 목록
      if (friendsResult.status === 'fulfilled' && friendsResult.value.friends) {
        setFriends(friendsResult.value.friends)
      }

      // 스트릭 랭킹
      if (rankingResult.status === 'fulfilled' && rankingResult.value.rankings) {
        setStreakRanking(rankingResult.value.rankings)
      }

      // 프로필 초기화
      await initializeProfile()

    } catch (err) {
      console.error('Failed to load data:', err)
      setError('데이터를 불러오는데 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }, [initializeProfile])

  // 초기 로드
  useEffect(() => {
    loadData()
  }, [loadData])

  // 새로고침
  const handleRefresh = async () => {
    haptic.medium()
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  // 친구 초대 핸들러 - 모달 열기
  const handleInviteFriend = async () => {
    haptic.medium()
    setShowInviteModal(true)
    setCodeCopied(false)

    try {
      // 초대 코드 생성
      const result = await createInviteCode('friend')
      setInviteCode(result.code)
    } catch (err) {
      console.error('Failed to create invite code:', err)
      // 실패 시 랜덤 코드 생성 (폴백)
      setInviteCode('INVITE' + Math.random().toString(36).substring(2, 6).toUpperCase())
    }
  }

  // 초대 코드 복사
  const handleCopyCode = async () => {
    haptic.success()
    try {
      await navigator.clipboard.writeText(inviteCode)
      setCodeCopied(true)
      setTimeout(() => setCodeCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  // 초대 링크 공유
  const handleShareInvite = async () => {
    haptic.medium()
    const shareText = `함께 영어 공부해요!\n초대코드: ${inviteCode}`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI 영어 전화 앱',
          text: shareText,
          url: window.location.origin,
        })
      } catch (err) {
        console.log('Share cancelled')
      }
    }
  }

  // 완료된 챌린지 목록
  const completedChallenges = useMemo(() => {
    return myChallenges.filter(c => c.status === 'completed')
  }, [myChallenges])

  // 완료 챌린지 모달 열기
  const handleShowCompleted = () => {
    haptic.light()
    setShowCompletedModal(true)
  }

  // 챌린지 생성 모달 열기
  const handleShowCreateChallenge = () => {
    haptic.medium()
    setShowCreateModal(true)
    setNewChallenge({
      title: '',
      description: '',
      targetValue: 7,
      unit: '일',
      difficulty: 'easy'
    })
  }

  // 챌린지 생성 핸들러
  const handleCreateChallenge = async () => {
    if (!newChallenge.title.trim()) {
      return
    }

    haptic.success()
    setCreatingChallenge(true)

    try {
      await createCustomChallenge(newChallenge)
      setShowCreateModal(false)
      // 데이터 리프레시
      await loadData()
    } catch (err) {
      console.error('Failed to create challenge:', err)
      alert('챌린지 생성에 실패했습니다.')
    } finally {
      setCreatingChallenge(false)
    }
  }

  // 챌린지 참여 핸들러
  const handleJoinChallenge = async (challengeId) => {
    haptic.success()
    setJoiningChallengeId(challengeId)

    try {
      const nickname = profile?.nickname || settings?.name || '학습자'
      await joinChallenge(challengeId, nickname)

      // 데이터 리프레시
      const [challengesResult, myChallengesResult] = await Promise.all([
        getChallenges(),
        getMyChallenges()
      ])

      if (challengesResult.challenges) {
        setChallenges(challengesResult.challenges)
      }
      if (myChallengesResult.challenges) {
        setMyChallenges(myChallengesResult.challenges)
      }
    } catch (err) {
      console.error('Failed to join challenge:', err)
      alert('챌린지 참여에 실패했습니다.')
    } finally {
      setJoiningChallengeId(null)
    }
  }

  // 챌린지 나가기 핸들러
  const handleLeaveChallenge = async (challengeId) => {
    haptic.medium()

    try {
      await leaveChallenge(challengeId)

      // 데이터 리프레시
      const [challengesResult, myChallengesResult] = await Promise.all([
        getChallenges(),
        getMyChallenges()
      ])

      if (challengesResult.challenges) {
        setChallenges(challengesResult.challenges)
      }
      if (myChallengesResult.challenges) {
        setMyChallenges(myChallengesResult.challenges)
      }
    } catch (err) {
      console.error('Failed to leave challenge:', err)
    }
  }

  // 참여 중인 챌린지 ID 목록
  const joinedChallengeIds = useMemo(() => {
    return myChallenges.map(c => c.challengeId)
  }, [myChallenges])

  // 참여 가능한 챌린지 (아직 참여하지 않은 것)
  const availableChallenges = useMemo(() => {
    return challenges.filter(c => !joinedChallengeIds.includes(c.challengeId))
  }, [challenges, joinedChallengeIds])

  // 리워드 진행률
  const rewardProgress = useMemo(() => {
    const completedCount = myChallenges.filter(c => c.status === 'completed').length
    return { current: completedCount + myChallenges.length, total: 10 }
  }, [myChallenges])

  // 랭킹에 나 추가
  const friendRankings = useMemo(() => {
    const rankings = [...streakRanking]

    // 내 정보 추가 (프로필이 있으면)
    if (profile) {
      const myRanking = rankings.find(r => r.isMe)
      if (!myRanking) {
        rankings.push({
          rank: rankings.length + 1,
          nickname: profile.nickname || '나',
          streak: profile.currentStreak || userStreak,
          isMe: true
        })
      }
    } else {
      rankings.push({
        rank: rankings.length + 1,
        nickname: settings?.name || '나',
        streak: userStreak,
        isMe: true
      })
    }

    return rankings.sort((a, b) => b.streak - a.streak).map((r, idx) => ({
      ...r,
      rank: idx + 1
    }))
  }, [streakRanking, profile, userStreak, settings?.name])

  // 지금 공부 중인 친구들
  const studyingFriends = useMemo(() => {
    return friends.filter(f => f.status === 'studying')
  }, [friends])

  // 온라인 친구들
  const onlineFriends = useMemo(() => {
    return friends.filter(f => f.status === 'online')
  }, [friends])

  // 아이콘 컴포넌트 가져오기
  const getIconComponent = (iconName) => {
    return ICON_MAP[iconName] || Flame
  }

  // 로딩 상태
  if (loading) {
    return (
      <div className="group-tab loading-state">
        <Loader2 className="spin" size={32} color="#667eea" />
        <p>데이터를 불러오는 중...</p>
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="group-tab error-state">
        <p>{error}</p>
        <button onClick={loadData}>다시 시도</button>
      </div>
    )
  }

  return (
    <div className="group-tab">
      {/* 리워드 진행률 */}
      <div className="reward-card">
        <div className="reward-icon">
          <Target size={18} />
        </div>
        <span className="reward-label">나의 리워드</span>
        <div className="reward-progress-bar">
          <div
            className="reward-progress-fill"
            style={{ width: `${(rewardProgress.current / rewardProgress.total) * 100}%` }}
          />
        </div>
        <span className="reward-count">
          {rewardProgress.current}<span className="reward-total">/{rewardProgress.total}</span>
        </span>
      </div>

      {/* 서브 탭 */}
      <div className="group-sub-tabs">
        <button
          className={`group-sub-tab ${activeSubTab === 'friends' ? 'active' : ''}`}
          onClick={() => { haptic.selection(); setActiveSubTab('friends') }}
        >
          친구
        </button>
        <button
          className={`group-sub-tab ${activeSubTab === 'challenge' ? 'active' : ''}`}
          onClick={() => { haptic.selection(); setActiveSubTab('challenge') }}
        >
          챌린지
        </button>
      </div>

      {/* 친구 탭 컨텐츠 */}
      {activeSubTab === 'friends' && (
        <div className="friends-content">
          {/* 친구 초대 버튼 */}
          <button className="invite-btn" onClick={handleInviteFriend}>
            <Share2 size={20} />
            <span>친구 초대하기</span>
          </button>

          {/* 친구 랭킹 */}
          <div className="ranking-section">
            <h3 className="section-label">이번 주 스트릭 랭킹</h3>
            <div className="ranking-list">
              {friendRankings.length > 0 ? (
                friendRankings.map((friend) => (
                  <div
                    key={friend.rank}
                    className={`ranking-item ${friend.isMe ? 'is-me' : ''}`}
                  >
                    <div className="ranking-rank">
                      {friend.rank === 1 ? (
                        <Crown size={16} color="#FFD700" fill="#FFD700" />
                      ) : (
                        <span>{friend.rank}</span>
                      )}
                    </div>
                    <div className="ranking-avatar">
                      {friend.profileImage ? (
                        <img src={friend.profileImage} alt="" />
                      ) : (
                        <span>{(friend.nickname || friend.name || '?')[0]}</span>
                      )}
                    </div>
                    <span className="ranking-name">
                      {friend.nickname || friend.name}
                      {friend.isMe && <span className="me-badge">나</span>}
                    </span>
                    <div className="ranking-streak">
                      <Flame size={14} color="#ff6b35" fill="#ff6b35" />
                      <span>{friend.streak || 0}일</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <p>아직 랭킹 데이터가 없어요</p>
                </div>
              )}
            </div>
          </div>

          {/* 함께 공부 중 */}
          <div className="studying-section">
            <h3 className="section-label">지금 공부 중인 친구</h3>
            {studyingFriends.length > 0 ? (
              <div className="studying-friends-list">
                {studyingFriends.map(friend => (
                  <div key={friend.friendId} className="studying-friend-item">
                    <div className="friend-avatar">
                      {friend.friendNickname?.[0] || '?'}
                    </div>
                    <span>{friend.friendNickname}</span>
                    <div className="studying-indicator" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="studying-empty">
                <Users size={32} color="#ddd" />
                <p>아직 함께 공부 중인 친구가 없어요</p>
                <span>친구를 초대해서 함께 공부해보세요!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 챌린지 탭 컨텐츠 */}
      {activeSubTab === 'challenge' && (
        <div className="challenge-content">
          {/* 나의 챌린지 현황 */}
          <div className="challenge-section">
            <h3 className="section-label">나의 챌린지 현황</h3>

            {myChallenges.length > 0 ? (
              <div
                className="challenge-card"
                style={{
                  background: myChallenges[0]?.gradient || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
                onClick={() => haptic.light()}
              >
                <div className="challenge-category">
                  <span className="category-dot" />
                  진행중
                </div>
                <h4 className="challenge-title">
                  진행중인 챌린지 {myChallenges.length}
                </h4>
                <p className="challenge-items">
                  {myChallenges.map(c => c.title).join(', ')}
                </p>
                <div className="my-challenges-list">
                  {myChallenges.map(challenge => (
                    <div key={challenge.challengeId} className="my-challenge-progress">
                      <span className="progress-title">{challenge.title}</span>
                      <div className="progress-bar-container">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${challenge.progressPercent || 0}%` }}
                        />
                      </div>
                      <span className="progress-text">
                        {challenge.progress || 0}/{challenge.targetValue || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-challenges">
                <Trophy size={32} color="#ddd" />
                <p>아직 참여 중인 챌린지가 없어요</p>
                <span>아래에서 챌린지에 참여해보세요!</span>
              </div>
            )}

            <button className="completed-link" onClick={handleShowCompleted}>
              완료 챌린지 {completedChallenges.length > 0 && `(${completedChallenges.length})`}
              <ChevronRight size={18} />
            </button>
          </div>

          {/* 참여 가능한 챌린지 */}
          <div className="challenge-section">
            <h3 className="section-label">참여 가능한 챌린지</h3>

            <div className="available-challenges">
              {availableChallenges.length > 0 ? (
                availableChallenges.map(challenge => {
                  const IconComponent = getIconComponent(challenge.iconName)
                  const isJoining = joiningChallengeId === challenge.challengeId

                  return (
                    <div key={challenge.challengeId} className="available-challenge-card">
                      <div
                        className="challenge-icon-box"
                        style={{ background: challenge.iconBg || '#f5f5f5' }}
                      >
                        <IconComponent size={20} color={challenge.iconColor || '#667eea'} />
                      </div>
                      <div className="challenge-info">
                        <h4>{challenge.title}</h4>
                        <p>{challenge.description}</p>
                        <div className="challenge-meta">
                          <span><Users size={12} /> {challenge.participantCount || 0}명 참여중</span>
                          {challenge.difficulty && (
                            <span className={`difficulty ${challenge.difficulty}`}>
                              {DIFFICULTY_LABELS[challenge.difficulty]}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        className="join-btn"
                        onClick={() => handleJoinChallenge(challenge.challengeId)}
                        disabled={isJoining}
                      >
                        {isJoining ? (
                          <Loader2 size={14} className="spin" />
                        ) : (
                          '참여'
                        )}
                      </button>
                    </div>
                  )
                })
              ) : (
                <div className="empty-state">
                  <CheckCircle size={32} color="#22c55e" />
                  <p>모든 챌린지에 참여 중이에요!</p>
                </div>
              )}
            </div>
          </div>

          {/* 챌린지 만들기 */}
          <button className="create-challenge-btn" onClick={handleShowCreateChallenge}>
            <Plus size={20} />
            <span>나만의 챌린지 만들기</span>
          </button>
        </div>
      )}

      {/* 친구 초대 모달 */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal-content invite-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowInviteModal(false)}>
              <X size={20} />
            </button>

            <div className="modal-header">
              <Share2 size={24} />
              <h3>친구 초대하기</h3>
            </div>

            <p className="modal-desc">
              아래 초대 코드를 친구에게 공유해주세요
            </p>

            <div className="invite-code-box">
              {inviteCode ? (
                <span className="invite-code">{inviteCode}</span>
              ) : (
                <Loader2 size={20} className="spin" />
              )}
            </div>

            <div className="invite-actions">
              <button
                className="copy-btn"
                onClick={handleCopyCode}
                disabled={!inviteCode}
              >
                {codeCopied ? <Check size={18} /> : <Copy size={18} />}
                {codeCopied ? '복사됨' : '코드 복사'}
              </button>

              {navigator.share && (
                <button
                  className="share-btn"
                  onClick={handleShareInvite}
                  disabled={!inviteCode}
                >
                  <Share2 size={18} />
                  공유하기
                </button>
              )}
            </div>

            <p className="invite-note">
              초대 코드는 7일간 유효합니다
            </p>
          </div>
        </div>
      )}

      {/* 완료 챌린지 모달 */}
      {showCompletedModal && (
        <div className="modal-overlay" onClick={() => setShowCompletedModal(false)}>
          <div className="modal-content completed-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowCompletedModal(false)}>
              <X size={20} />
            </button>

            <div className="modal-header">
              <Award size={24} />
              <h3>완료한 챌린지</h3>
            </div>

            {completedChallenges.length > 0 ? (
              <div className="completed-list">
                {completedChallenges.map(challenge => (
                  <div key={challenge.challengeId} className="completed-item">
                    <div className="completed-icon">
                      <CheckCircle size={20} color="#10b981" />
                    </div>
                    <div className="completed-info">
                      <h4>{challenge.title}</h4>
                      <p>{challenge.reward}</p>
                    </div>
                    <div className="completed-badge">
                      <Trophy size={14} color="#f59e0b" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-completed">
                <Trophy size={40} color="#ddd" />
                <p>아직 완료한 챌린지가 없어요</p>
                <span>챌린지에 참여해서 리워드를 받아보세요!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 챌린지 만들기 모달 */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content create-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowCreateModal(false)}>
              <X size={20} />
            </button>

            <div className="modal-header">
              <Plus size={24} />
              <h3>나만의 챌린지</h3>
            </div>

            <div className="create-form">
              <div className="form-group">
                <label>챌린지 이름</label>
                <input
                  type="text"
                  placeholder="예: 매일 10분 영어 말하기"
                  value={newChallenge.title}
                  onChange={e => setNewChallenge(prev => ({ ...prev, title: e.target.value }))}
                  maxLength={30}
                />
              </div>

              <div className="form-group">
                <label>설명 (선택)</label>
                <input
                  type="text"
                  placeholder="챌린지 설명"
                  value={newChallenge.description}
                  onChange={e => setNewChallenge(prev => ({ ...prev, description: e.target.value }))}
                  maxLength={50}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>목표</label>
                  <div className="target-input">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newChallenge.targetValue}
                      onChange={e => setNewChallenge(prev => ({ ...prev, targetValue: parseInt(e.target.value) || 1 }))}
                    />
                    <div className="custom-dropdown">
                      <button
                        type="button"
                        className="dropdown-trigger"
                        onClick={() => { haptic.selection(); setShowUnitDropdown(!showUnitDropdown) }}
                      >
                        <span>{newChallenge.unit}</span>
                        <ChevronDown size={14} className={showUnitDropdown ? 'rotate' : ''} />
                      </button>
                      {showUnitDropdown && (
                        <div className="dropdown-menu">
                          {UNIT_OPTIONS.map(option => (
                            <button
                              key={option.value}
                              type="button"
                              className={`dropdown-item ${newChallenge.unit === option.value ? 'selected' : ''}`}
                              onClick={() => {
                                haptic.selection()
                                setNewChallenge(prev => ({ ...prev, unit: option.value }))
                                setShowUnitDropdown(false)
                              }}
                            >
                              {option.label}
                              {newChallenge.unit === option.value && <Check size={14} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label>난이도</label>
                  <div className="custom-dropdown difficulty-dropdown">
                    <button
                      type="button"
                      className="dropdown-trigger"
                      onClick={() => { haptic.selection(); setShowDifficultyDropdown(!showDifficultyDropdown) }}
                    >
                      <span
                        className="difficulty-badge"
                        style={{
                          background: DIFFICULTY_OPTIONS.find(d => d.value === newChallenge.difficulty)?.bg,
                          color: DIFFICULTY_OPTIONS.find(d => d.value === newChallenge.difficulty)?.color
                        }}
                      >
                        {DIFFICULTY_OPTIONS.find(d => d.value === newChallenge.difficulty)?.label}
                      </span>
                      <ChevronDown size={14} className={showDifficultyDropdown ? 'rotate' : ''} />
                    </button>
                    {showDifficultyDropdown && (
                      <div className="dropdown-menu">
                        {DIFFICULTY_OPTIONS.map(option => (
                          <button
                            key={option.value}
                            type="button"
                            className={`dropdown-item ${newChallenge.difficulty === option.value ? 'selected' : ''}`}
                            onClick={() => {
                              haptic.selection()
                              setNewChallenge(prev => ({ ...prev, difficulty: option.value }))
                              setShowDifficultyDropdown(false)
                            }}
                          >
                            <span
                              className="difficulty-badge"
                              style={{ background: option.bg, color: option.color }}
                            >
                              {option.label}
                            </span>
                            {newChallenge.difficulty === option.value && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button
              className="create-submit-btn"
              onClick={handleCreateChallenge}
              disabled={!newChallenge.title.trim() || creatingChallenge}
            >
              {creatingChallenge ? (
                <Loader2 size={18} className="spin" />
              ) : (
                '챌린지 만들기'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default GroupTab
