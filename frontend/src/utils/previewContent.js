/**
 * @file utils/previewContent.js
 * @description 통화 전 예습 콘텐츠 사전 로드 유틸리티
 *
 * 홈 화면 로드 시 백그라운드에서 미리 생성하여
 * CallPreview 진입 시 즉시 표시
 */

import { getSessions, getSessionDetail, getSessionSummaries } from './api'
import { getFromStorage, setToStorage } from './helpers'

const CACHE_KEY = 'preview_personalized_cache'
const CACHE_DURATION = 60 * 60 * 1000 // 1시간

/**
 * 캐시된 콘텐츠가 유효한지 확인
 */
export function hasValidCache() {
  const cached = getFromStorage(CACHE_KEY, null)
  return cached && Date.now() - cached.timestamp < CACHE_DURATION
}

/**
 * 캐시된 콘텐츠 가져오기
 */
export function getCachedContent() {
  const cached = getFromStorage(CACHE_KEY, null)
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.content
  }
  return null
}

/**
 * AI 메시지에서 교정 내용 추출
 */
function extractCorrections(text) {
  const corrections = []

  // 패턴 1: "You said X, but it should be Y" 형태
  const pattern1 = /(?:you said|you wrote|instead of)\s*["']([^"']+)["']\s*(?:,\s*)?(?:but|try|use|it should be)\s*["']([^"']+)["']/gi
  let match
  while ((match = pattern1.exec(text)) !== null) {
    corrections.push({
      original: match[1].trim(),
      corrected: match[2].trim(),
      type: 'correction'
    })
  }

  // 패턴 2: "Correction: X → Y" 형태
  const pattern2 = /(?:correction|fix|correct):\s*["']?([^"'\n→]+)["']?\s*→\s*["']?([^"'\n]+)["']?/gi
  while ((match = pattern2.exec(text)) !== null) {
    corrections.push({
      original: match[1].trim(),
      corrected: match[2].trim(),
      type: 'correction'
    })
  }

  // 패턴 3: "Better: X" 형태 (개선 제안)
  const pattern3 = /(?:better|improved|try saying):\s*["']([^"'\n]+)["']/gi
  while ((match = pattern3.exec(text)) !== null) {
    corrections.push({
      original: '',
      corrected: match[1].trim(),
      type: 'suggestion'
    })
  }

  return corrections
}

/**
 * 교정 내용 중복 제거
 */
function deduplicateCorrections(corrections) {
  const seen = new Set()
  return corrections.filter(c => {
    const key = (c.corrected || c.correct || '').toLowerCase()
    if (seen.has(key) || !key) return false
    seen.add(key)
    return true
  })
}

/**
 * 어휘 중복 제거
 */
function deduplicateVocabulary(vocabulary) {
  const seen = new Set()
  return vocabulary.filter(v => {
    const key = (v.word || '').toLowerCase()
    if (seen.has(key) || !key) return false
    seen.add(key)
    return true
  })
}

/**
 * 개인화된 예습 콘텐츠 미리 로드 (백그라운드)
 * Home.jsx에서 호출
 */
export async function preloadPersonalizedContent() {
  // 이미 유효한 캐시가 있으면 스킵
  if (hasValidCache()) {
    console.log('[PreviewContent] Valid cache exists, skipping preload')
    return getCachedContent()
  }

  console.log('[PreviewContent] Preloading personalized content...')

  try {
    // 최근 세션 3개 로드
    const { sessions = [] } = await getSessions(3)

    if (sessions.length === 0) {
      console.log('[PreviewContent] No sessions found')
      return null
    }

    const corrections = []
    const vocabulary = []
    const dialogueSamples = []
    const tips = []

    // 각 세션에서 데이터 추출
    for (const session of sessions) {
      try {
        const detail = await getSessionDetail(session.sessionId)

        if (detail?.messages?.length > 0) {
          for (const msg of detail.messages) {
            if (msg.role === 'assistant') {
              const correctionPatterns = extractCorrections(msg.content)
              corrections.push(...correctionPatterns)

              if (dialogueSamples.length < 4) {
                const userMsg = detail.messages.find(
                  (m, idx) => m.role === 'user' && detail.messages[idx + 1]?.role === 'assistant'
                )
                if (userMsg) {
                  dialogueSamples.push(
                    { role: 'user', text: userMsg.content.substring(0, 100) },
                    { role: 'tutor', text: msg.content.substring(0, 100) }
                  )
                }
              }
            }
          }
        }

        if (session.analysis) {
          if (session.analysis.grammar_corrections) {
            corrections.push(...session.analysis.grammar_corrections)
          }
          if (session.analysis.vocabulary) {
            const vocabItems = session.analysis.vocabulary.map(v => ({
              word: v.word || v,
              meaning: v.meaning || '',
              example: v.example || ''
            }))
            vocabulary.push(...vocabItems)
          }
        }
      } catch (e) {
        console.log('[PreviewContent] Error loading session:', e.message)
      }
    }

    // 세션 요약에서 추가 데이터 로드
    try {
      const { summaries = [] } = await getSessionSummaries(3)
      for (const summary of summaries) {
        if (summary.learnedExpressions) {
          corrections.push(...summary.learnedExpressions.map(exp => ({
            original: exp,
            corrected: exp,
            type: 'expression'
          })))
        }
        if (summary.topics) {
          tips.push(`이전 대화 주제: ${summary.topics.join(', ')}`)
        }
      }
    } catch (e) {
      console.log('[PreviewContent] Error loading summaries:', e.message)
    }

    // 중복 제거 및 정리
    const uniqueCorrections = deduplicateCorrections(corrections).slice(0, 6)
    const uniqueVocab = deduplicateVocabulary(vocabulary).slice(0, 4)

    if (uniqueCorrections.length === 0 && uniqueVocab.length === 0) {
      console.log('[PreviewContent] No personalized content found')
      return null
    }

    // 개인화된 콘텐츠 생성
    const personalizedContent = {
      isPersonalized: true,
      label: '나의 복습',
      expressions: uniqueCorrections.map(c => ({
        phrase: c.corrected || c.correct || c.original,
        translation: c.explanation || c.type || '이전 대화에서 배운 표현',
        original: c.original,
        isCorrection: c.original !== c.corrected
      })),
      vocabulary: uniqueVocab.length > 0 ? uniqueVocab : [
        { word: 'practice', meaning: '연습하다', example: 'Practice makes perfect!' }
      ],
      sampleDialogue: dialogueSamples.slice(0, 4),
      tips: [
        '이 내용은 이전 대화에서 교정받은 표현들입니다',
        '통화 중 이 표현들을 다시 사용해보세요',
        ...tips.slice(0, 2)
      ]
    }

    // 캐시 저장
    setToStorage(CACHE_KEY, {
      content: personalizedContent,
      timestamp: Date.now()
    })

    console.log('[PreviewContent] Preload complete:', {
      expressions: personalizedContent.expressions.length,
      vocabulary: personalizedContent.vocabulary.length
    })

    return personalizedContent
  } catch (error) {
    console.error('[PreviewContent] Preload error:', error)
    return null
  }
}

/**
 * 캐시 무효화
 */
export function invalidateCache() {
  setToStorage(CACHE_KEY, null)
  console.log('[PreviewContent] Cache invalidated')
}
