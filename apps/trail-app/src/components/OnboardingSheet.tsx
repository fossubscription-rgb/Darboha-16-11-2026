import { useEffect, useId, useState } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { hasSeenOnboarding, markOnboardingSeen } from '../lib/onboarding'

const STEPS = 4
export const ONBOARDING_REPLAY_EVENT = 'darboha:replay-onboarding'

/**
 * First-run mobile sheet for the private trail companion.
 * Dismiss with Skip / Done — persisted like saved trails (localStorage).
 */
export function OnboardingSheet() {
  const { t, lang } = useLocale()
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!hasSeenOnboarding()) setOpen(true)
    const onReplay = () => {
      setStep(0)
      setOpen(true)
    }
    window.addEventListener(ONBOARDING_REPLAY_EVENT, onReplay)
    return () => window.removeEventListener(ONBOARDING_REPLAY_EVENT, onReplay)
  }, [])

  if (!open) return null

  const slides = [
    {
      title: t.onboarding.slide1Title,
      body: t.onboarding.slide1Body,
    },
    {
      title: t.onboarding.slide2Title,
      body: t.onboarding.slide2Body,
    },
    {
      title: t.onboarding.slide3Title,
      body: t.onboarding.slide3Body,
    },
    {
      title: t.onboarding.slide4Title,
      body: t.onboarding.slide4Body,
    },
  ] as const

  const current = slides[step]
  const last = step >= STEPS - 1

  const dismiss = () => {
    markOnboardingSeen()
    setOpen(false)
  }

  const next = () => {
    if (last) dismiss()
    else setStep((s) => Math.min(STEPS - 1, s + 1))
  }

  return (
    <div
      className="onboard"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      lang={lang}
    >
      <button
        type="button"
        className="onboard-backdrop"
        aria-label={t.onboarding.skip}
        onClick={dismiss}
      />
      <div className="onboard-sheet">
        <div className="onboard-glow" aria-hidden="true" />
        <header className="onboard-top">
          <p className="onboard-brand">Darboha · {t.brandTrail}</p>
          <button type="button" className="onboard-skip" onClick={dismiss}>
            {t.onboarding.skip}
          </button>
        </header>

        <div key={step} className="onboard-slide">
          <p className="onboard-step">
            {t.onboarding.stepOf(step + 1, STEPS)}
          </p>
          <h2 id={titleId}>{current.title}</h2>
          <p>{current.body}</p>
        </div>

        <div className="onboard-dots" role="tablist" aria-label={t.onboarding.dots}>
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === step}
              className={`onboard-dot${i === step ? ' is-active' : ''}`}
              onClick={() => setStep(i)}
            >
              <span className="visually-hidden">
                {t.onboarding.stepOf(i + 1, STEPS)}
              </span>
            </button>
          ))}
        </div>

        <div className="onboard-actions">
          {step > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              {t.onboarding.back}
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-primary" onClick={next}>
            {last ? t.onboarding.done : t.onboarding.next}
          </button>
        </div>
      </div>
    </div>
  )
}
