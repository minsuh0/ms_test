/**
 * @file pages/Onboarding.jsx
 * @description 앱 첫 실행 시 온보딩 화면
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setToStorage } from '../utils/helpers'
import './Onboarding.css'

const slides = [
  {
    id: 1,
    icon: 'phone',
    title: 'AI 튜터가 직접 전화해요',
    description: '원하는 시간에 영어 전화가 와요',
  },
  {
    id: 2,
    icon: 'feedback',
    title: '실시간 피드백',
    description: '발음, 문법, 표현을 바로 교정받아요',
  },
  {
    id: 3,
    icon: 'start',
    title: '지금 바로 시작하세요',
    description: '매일 10분, 영어가 편해져요',
  },
]

// Simple SVG Icons
const PhoneIcon = () => (
  <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
    <circle cx="60" cy="60" r="50" fill="#F0F4FF" />
    <path
      d="M75 65.5c-2.5 0-4.9-.4-7.2-1.1-.7-.2-1.5-.1-2 .5l-3.2 4c-5.7-2.7-11.1-7.9-14-14l3.9-3.3c.6-.6.7-1.4.5-2.1-.8-2.2-1.1-4.6-1.1-7.1 0-1.1-.9-2-2-2H40c-1.1 0-2 .5-2 1.5 0 19 14.9 36.5 37 36.5 1 0 2-1.3 2-2.4v-7c0-1.1-.9-2-2-2z"
      fill="#3B82F6"
    />
    {/* Ringing effect */}
    <path
      d="M82 35c2.8 2.8 4.5 6.7 4.5 11"
      stroke="#3B82F6"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M76 41c1.6 1.6 2.5 3.8 2.5 6.2"
      stroke="#3B82F6"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
)

const FeedbackIcon = () => (
  <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
    <circle cx="60" cy="60" r="50" fill="#F0FDF4" />
    {/* Chat bubble */}
    <rect x="30" y="35" width="60" height="40" rx="8" fill="#22C55E" />
    <polygon points="45,75 55,75 45,88" fill="#22C55E" />
    {/* Check marks */}
    <path
      d="M42 52l6 6 12-12"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M62 55l4 4 8-8"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.7"
    />
  </svg>
)

const StartIcon = () => (
  <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
    <circle cx="60" cy="60" r="50" fill="#FFF7ED" />
    {/* Play button */}
    <circle cx="60" cy="60" r="30" fill="#F97316" />
    <polygon points="52,45 52,75 78,60" fill="white" />
  </svg>
)

const iconComponents = {
  phone: PhoneIcon,
  feedback: FeedbackIcon,
  start: StartIcon,
}

export default function Onboarding() {
  const navigate = useNavigate()
  const [currentSlide, setCurrentSlide] = useState(0)

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1)
    } else {
      completeOnboarding()
    }
  }

  const handleSkip = () => {
    completeOnboarding()
  }

  const completeOnboarding = () => {
    setToStorage('hasSeenOnboarding', true)
    navigate('/', { replace: true })
  }

  const slide = slides[currentSlide]
  const IconComponent = iconComponents[slide.icon]
  const isLastSlide = currentSlide === slides.length - 1

  return (
    <div className="onboarding">
      {/* Skip button */}
      {!isLastSlide && (
        <button className="onboarding-skip" onClick={handleSkip}>
          건너뛰기
        </button>
      )}

      {/* Content */}
      <div className="onboarding-content">
        <div className="onboarding-icon">
          <IconComponent />
        </div>
        <h1 className="onboarding-title">{slide.title}</h1>
        <p className="onboarding-description">{slide.description}</p>
      </div>

      {/* Dots indicator */}
      <div className="onboarding-dots">
        {slides.map((_, index) => (
          <span
            key={index}
            className={`onboarding-dot ${index === currentSlide ? 'active' : ''}`}
            onClick={() => setCurrentSlide(index)}
          />
        ))}
      </div>

      {/* Button */}
      <button className="onboarding-button" onClick={handleNext}>
        {isLastSlide ? '시작하기' : '다음'}
      </button>
    </div>
  )
}
