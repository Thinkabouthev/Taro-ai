import React from 'react';
import { Layers, SlidersHorizontal } from 'lucide-react';
import { useI18n, SUPPORTED_LANGS } from '../i18n/index.jsx';

export default function Header({
  positionTheme,
  setPositionTheme,
  onOpenHistory,
  historyCount = 0,
  onOpenGallery,
  isHistoryOpen = false,
  onNewReading,
  onOpenSettings
}) {
  const { lang, setLang, t } = useI18n();

  return (
    <header className="border-b border-gray-100 bg-white sticky top-0 z-30 transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNewReading || (() => onOpenHistory && onOpenHistory(false))}
            className="text-left group cursor-pointer"
          >
            <h1 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-gray-900">
              {t('brand')}
            </h1>
          </button>
        </div>

        {/* Right Navigation Pills & Language Switcher */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onNewReading || (() => onOpenHistory && onOpenHistory(false))}
            className={`px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl transition-all cursor-pointer ${
              !isHistoryOpen
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {t('nav.newReading')}
          </button>

          <button
            type="button"
            onClick={() => onOpenHistory && onOpenHistory(true)}
            className={`px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              isHistoryOpen
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>{t('nav.history')}</span>
            {historyCount > 0 && (
              <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-gray-200/80 text-gray-700 font-semibold">
                {historyCount}
              </span>
            )}
          </button>

          {onOpenGallery && (
            <button
              type="button"
              onClick={onOpenGallery}
              className="px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer flex items-center gap-1.5"
              title={t('gallery.title')}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('nav.deck')}</span>
              <span className="sm:hidden">{t('nav.deckShort')}</span>
            </button>
          )}

          {/* Minimalist Language Switcher (EN | RU | KK) */}
          <div
            className="flex items-center border border-gray-200 rounded-xl p-0.5 bg-gray-50/70 ml-1"
            role="group"
            aria-label="Language"
          >
            {SUPPORTED_LANGS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2 py-1 text-[11px] font-semibold uppercase rounded-lg transition-all cursor-pointer ${
                  lang === code
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
              title={t('nav.settingsTitle')}
              aria-label={t('nav.settingsTitle')}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
