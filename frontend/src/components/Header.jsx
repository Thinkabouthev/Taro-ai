import React from 'react';
import { Layers, SlidersHorizontal } from 'lucide-react';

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
              Tarot AI
            </h1>
          </button>
        </div>

        {/* Right Navigation Pills */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onNewReading || (() => onOpenHistory && onOpenHistory(false))}
            className={`px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl transition-all cursor-pointer ${
              !isHistoryOpen
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            New reading
          </button>

          <button
            type="button"
            onClick={() => onOpenHistory && onOpenHistory(true)}
            className={`px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              isHistoryOpen
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>History</span>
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
              className="px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer flex items-center gap-1.5"
              title="Browse all 78 tarot cards"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Deck (78)</span>
              <span className="sm:hidden">Deck</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
              title="Reading settings"
              aria-label="Reading settings"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
