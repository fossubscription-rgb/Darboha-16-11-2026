import { useLocale } from '../i18n/LocaleContext'

export function PrototypeBanner() {
  const { t } = useLocale()
  return (
    <div className="prototype-banner" role="status">
      <span>{t.prototype}</span>
      <span aria-hidden="true">·</span>
      {t.prototypePrivate}
      <span aria-hidden="true">·</span>
      {t.prototypeNoTip}
    </div>
  )
}
