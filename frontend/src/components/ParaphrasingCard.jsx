/**
 * @file components/ParaphrasingCard.jsx
 * @description 실시간 패러프레이징/교정 카드 컴포넌트
 *
 * 사용자 발화에 대한 AI 교정을 실시간으로 표시합니다.
 * - 원본 텍스트 (취소선)
 * - 교정된 텍스트 (강조)
 * - 간단한 한국어 설명
 *
 * @example
 * <ParaphrasingCard
 *   paraphrase={{
 *     original: "I go to school yesterday",
 *     corrected: "I went to school yesterday",
 *     explanation: "과거 시제 사용",
 *     type: "grammar"
 *   }}
 *   onDismiss={() => setShowCard(false)}
 * />
 */

import { X, Sparkles, AlertCircle, BookOpen, MessageSquare } from 'lucide-react'

// 교정 타입별 아이콘 및 색상
const TYPE_CONFIG = {
  grammar: {
    icon: AlertCircle,
    label: '문법',
    color: '#ef4444', // red
    bgColor: 'rgba(239, 68, 68, 0.1)',
  },
  expression: {
    icon: MessageSquare,
    label: '표현',
    color: '#8b5cf6', // purple
    bgColor: 'rgba(139, 92, 246, 0.1)',
  },
  vocabulary: {
    icon: BookOpen,
    label: '어휘',
    color: '#3b82f6', // blue
    bgColor: 'rgba(59, 130, 246, 0.1)',
  },
}

/**
 * 패러프레이징 카드 컴포넌트
 *
 * @param {Object} props
 * @param {Object} props.paraphrase - 패러프레이징 데이터
 * @param {string} props.paraphrase.original - 원본 텍스트
 * @param {string} props.paraphrase.corrected - 교정된 텍스트
 * @param {string} props.paraphrase.explanation - 한국어 설명
 * @param {string} props.paraphrase.type - 교정 유형 (grammar/expression/vocabulary)
 * @param {Function} props.onDismiss - 닫기 버튼 클릭 시 콜백
 * @param {boolean} props.visible - 표시 여부
 * @returns {JSX.Element|null}
 */
function ParaphrasingCard({ paraphrase, onDismiss, visible = true }) {
  if (!visible || !paraphrase || !paraphrase.corrected) {
    return null
  }

  const { original, corrected, explanation, type = 'expression' } = paraphrase
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.expression
  const TypeIcon = config.icon

  return (
    <div className="paraphrasing-card">
      {/* 헤더 */}
      <div className="card-header">
        <div className="card-title">
          <Sparkles size={16} color="#f59e0b" />
          <span>Better Expression</span>
        </div>
        <button className="dismiss-btn" onClick={onDismiss}>
          <X size={18} color="#9ca3af" />
        </button>
      </div>

      {/* 타입 뱃지 */}
      <div
        className="type-badge"
        style={{ backgroundColor: config.bgColor, color: config.color }}
      >
        <TypeIcon size={12} />
        <span>{config.label}</span>
      </div>

      {/* 교정 내용 */}
      <div className="correction-content">
        {/* 원본 (취소선) */}
        <p className="original-text">
          <span className="strikethrough">{original}</span>
        </p>

        {/* 화살표 */}
        <div className="arrow-down">↓</div>

        {/* 교정문 */}
        <p className="corrected-text">{corrected}</p>
      </div>

      {/* 설명 */}
      {explanation && (
        <p className="explanation">{explanation}</p>
      )}

      <style>{`
        .paraphrasing-card {
          position: fixed;
          bottom: 220px;
          left: 50%;
          transform: translateX(-50%);
          width: calc(100% - 32px);
          max-width: 400px;
          background: rgba(30, 30, 30, 0.95);
          backdrop-filter: blur(10px);
          border-radius: 16px;
          padding: 16px;
          z-index: 200;
          animation: cardSlideUp 0.3s ease-out;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }

        @keyframes cardSlideUp {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .card-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          font-weight: 600;
          color: #f59e0b;
        }

        .dismiss-btn {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 50%;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }

        .dismiss-btn:active {
          background: rgba(255, 255, 255, 0.2);
        }

        .type-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .correction-content {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 10px;
        }

        .original-text {
          color: rgba(255, 255, 255, 0.5);
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 8px;
        }

        .strikethrough {
          text-decoration: line-through;
          text-decoration-color: rgba(239, 68, 68, 0.6);
        }

        .arrow-down {
          text-align: center;
          color: rgba(255, 255, 255, 0.3);
          font-size: 12px;
          margin: 4px 0;
        }

        .corrected-text {
          color: #22c55e;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.5;
        }

        .explanation {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.6);
          background: rgba(255, 255, 255, 0.05);
          padding: 8px 12px;
          border-radius: 8px;
          border-left: 3px solid #f59e0b;
        }
      `}</style>
    </div>
  )
}

export default ParaphrasingCard
