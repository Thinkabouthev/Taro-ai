import React, { useState, useEffect } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';

export default function SettingsModal({
  isOpen,
  onClose,
  spreadType,
  positionTheme,
  onSave
}) {
  const { t } = useI18n();
  const [defaultSpread, setDefaultSpread] = useState(spreadType);
  const [defaultTheme, setDefaultTheme] = useState(positionTheme);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDefaultSpread(spreadType);
      setDefaultTheme(positionTheme);
    }
  }, [isOpen, spreadType, positionTheme]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        default_spread_type: defaultSpread,
        default_position_theme: defaultTheme,
        preferred_theme: 'light'
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />

      <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div className="bg-white border border-gray-200 rounded-2xl max-w-md w-full p-6 shadow-2xl pointer-events-auto relative">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900">{t('settings.title')}</h2>
              <p className="text-xs text-gray-500 mt-0.5">{t('settings.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                {t('settings.defaultSpread')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'one_card', label: t('questionInput.spreads.one_card.label') },
                  { id: 'three_card', label: t('questionInput.spreads.three_card_ppf.label') },
                  { id: 'celtic_cross', label: t('questionInput.spreads.celtic_cross.label') }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDefaultSpread(opt.id)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      defaultSpread === opt.id
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                {t('settings.defaultPositions')}
              </label>
              <div className="space-y-2">
                {[
                  { id: 'past_present_future', label: t('questionInput.themes.past_present_future'), desc: t('settings.ppfDesc') },
                  { id: 'situation_action_outcome', label: t('questionInput.themes.situation_action_outcome'), desc: t('settings.saoDesc') }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDefaultTheme(opt.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      defaultTheme === opt.id
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 bg-white hover:border-gray-400'
                    }`}
                  >
                    <div className="text-xs font-semibold text-gray-900">{opt.label}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-gray-600 hover:text-gray-900 rounded-xl cursor-pointer"
              >
                {t('settings.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-black hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{t('settings.save')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
