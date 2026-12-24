import React from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';

export default function QuestionInput({
  question,
  setQuestion,
  disabled,
  onDrawCards,
  isDrawing,
  spreadType = 'three_card',
  onSelectSpreadType,
  positionTheme = 'past_present_future',
  onSelectPositionTheme
}) {
  const { t } = useI18n();

  const SPREAD_OPTIONS = [
    { id: 'one_card', label: t('questionInput.spreads.one_card.label'), desc: t('questionInput.spreads.one_card.desc') },
    {
      id: 'three_card',
      label: positionTheme === 'situation_action_outcome'
        ? t('questionInput.spreads.three_card_sao.label')
        : t('questionInput.spreads.three_card_ppf.label'),
      desc: positionTheme === 'situation_action_outcome'
        ? t('questionInput.spreads.three_card_sao.desc')
        : t('questionInput.spreads.three_card_ppf.desc')
    },
    { id: 'celtic_cross', label: t('questionInput.spreads.celtic_cross.label'), desc: t('questionInput.spreads.celtic_cross.desc') }
  ];

  const drawLabel = spreadType === 'one_card'
    ? t('questionInput.drawOne')
    : spreadType === 'celtic_cross'
    ? t('questionInput.drawTen')
    : t('questionInput.drawThree');

  return (
    <div className="w-full">
      {/* Title & Subtitle */}
      <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
        {t('questionInput.title')}
      </h1>
      <p className="text-sm text-gray-500 mt-2">
        {t('questionInput.subtitle')}
      </p>

      {/* Spread Type Selector */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-2.5">
          <label className="block text-xs font-semibold text-gray-700">
            {t('questionInput.spreadTypeLabel')}
          </label>
          <span className="text-[11px] text-gray-400">
            {SPREAD_OPTIONS.find(s => s.id === spreadType)?.desc}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 max-w-lg">
          {SPREAD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectSpreadType && onSelectSpreadType(opt.id)}
              disabled={disabled || isDrawing}
              className={`py-3 px-3 rounded-xl text-xs sm:text-sm font-medium border text-center transition-all cursor-pointer ${
                spreadType === opt.id
                  ? 'bg-black text-white border-black shadow-sm'
                  : 'bg-white border-gray-200 text-gray-800 hover:border-gray-400 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 3-card Theme Switcher */}
        {spreadType === 'three_card' && onSelectPositionTheme && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[11px] text-gray-400">{t('questionInput.positionsLabel')}</span>
            <button
              type="button"
              disabled={disabled || isDrawing}
              onClick={() => onSelectPositionTheme('past_present_future')}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                positionTheme === 'past_present_future'
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
            >
              {t('questionInput.themes.past_present_future')}
            </button>
            <button
              type="button"
              disabled={disabled || isDrawing}
              onClick={() => onSelectPositionTheme('situation_action_outcome')}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                positionTheme === 'situation_action_outcome'
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
            >
              {t('questionInput.themes.situation_action_outcome')}
            </button>
          </div>
        )}
      </div>

      {/* Your Question Input */}
      <div className="mt-6">
        <label className="block text-xs font-semibold text-gray-700 mb-2">
          {t('questionInput.questionLabel')}
        </label>
        <div className="relative">
          <textarea
            name="user_question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={disabled || isDrawing}
            rows={4}
            placeholder={t('questionInput.questionPlaceholder')}
            className="w-full p-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900 transition-all resize-y"
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">
          {t('questionInput.questionHint')}
        </p>
      </div>

      {/* Draw Cards Button */}
      {onDrawCards && (
        <div className="mt-8">
          <button
            type="button"
            onClick={onDrawCards}
            disabled={disabled || isDrawing}
            className="bg-black hover:bg-neutral-800 disabled:opacity-50 text-white font-medium px-8 py-3.5 rounded-xl text-sm transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-2"
          >
            {isDrawing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('questionInput.drawingButton')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-gray-300" />
                <span>{drawLabel}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
