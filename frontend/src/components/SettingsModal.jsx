import React, { useState, useEffect } from 'react';
import { X, Check, Loader2 } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  spreadType,
  positionTheme,
  onSave
}) {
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
              <h2 className="text-lg font-bold text-gray-900">Reading Preferences</h2>
              <p className="text-xs text-gray-500 mt-0.5">Saved to your active session</p>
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
                Default Spread Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'one_card', label: '1 card' },
                  { id: 'three_card', label: '3 cards' },
                  { id: 'celtic_cross', label: 'Celtic Cross' }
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
                Default 3-Card Positions
              </label>
              <div className="space-y-2">
                {[
                  { id: 'past_present_future', label: 'Past · Present · Future', desc: 'Classic timeline reflection' },
                  { id: 'situation_action_outcome', label: 'Situation · Action · Outcome', desc: 'Practical decision framing' }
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
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-black hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>Save preferences</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
