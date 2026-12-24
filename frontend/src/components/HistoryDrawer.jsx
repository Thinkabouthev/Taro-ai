import React, { useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';

export default function HistoryDrawer({
  isOpen,
  onClose,
  history = [],
  onSelectReading,
  onDeleteReading,
  onClearHistory,
  onToggleFavorite
}) {
  const { t, translateCardName, dateLocale } = useI18n();
  const [filter, setFilter] = useState('all');

  if (!isOpen) return null;

  // Counts for filters
  const counts = {
    all: history.length,
    three_card: history.filter(i => (i.cards?.length === 3 || i.spread_type === 'three_card')).length,
    one_card: history.filter(i => (i.cards?.length === 1 || i.spread_type === 'one_card')).length,
    celtic_cross: history.filter(i => (i.cards?.length === 10 || i.spread_type === 'celtic_cross')).length,
    favorites: history.filter(i => Boolean(i.is_favorite)).length,
  };

  // Filter items
  const filteredHistory = history.filter((item) => {
    if (filter === 'three_card') {
      return item.spread_type === 'three_card' || item.cards?.length === 3;
    }
    if (filter === 'one_card') {
      return item.spread_type === 'one_card' || item.cards?.length === 1;
    }
    if (filter === 'celtic_cross') {
      return item.spread_type === 'celtic_cross' || item.cards?.length === 10;
    }
    if (filter === 'favorites') {
      return Boolean(item.is_favorite);
    }
    return true;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return t('history.recently');
    const date = new Date(dateStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    if (isToday) {
      return `${t('history.today')}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
    }
    return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-full">
      {/* Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
            {t('history.title')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('history.subtitle')}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-black text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t('history.filters.all')} {counts.all > 0 && `(${counts.all})`}
          </button>
          <button
            type="button"
            onClick={() => setFilter('three_card')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
              filter === 'three_card'
                ? 'bg-black text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t('history.filters.three_card')} {counts.three_card > 0 && `(${counts.three_card})`}
          </button>
          <button
            type="button"
            onClick={() => setFilter('one_card')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
              filter === 'one_card'
                ? 'bg-black text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t('history.filters.one_card')} {counts.one_card > 0 && `(${counts.one_card})`}
          </button>
          {counts.celtic_cross > 0 && (
            <button
              type="button"
              onClick={() => setFilter('celtic_cross')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
                filter === 'celtic_cross'
                  ? 'bg-black text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {t('history.filters.celtic_cross')} ({counts.celtic_cross})
            </button>
          )}
          <button
            type="button"
            onClick={() => setFilter('favorites')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer flex items-center gap-1 ${
              filter === 'favorites'
                ? 'bg-black text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span>{t('history.filters.favorites')}</span>
            {counts.favorites > 0 && <span>({counts.favorites})</span>}
          </button>
        </div>
      </div>

      {/* History Grid */}
      {filteredHistory.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
          <p className="text-sm text-gray-600 font-medium">{t('history.emptyTitle')}</p>
          <p className="text-xs text-gray-400 mt-1">
            {filter === 'favorites'
              ? t('history.emptyFavorites')
              : t('history.emptyDefault')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredHistory.map((item) => {
            const cardList = item.cards || [];
            const cardCount = cardList.length || 3;
            const isFav = Boolean(item.is_favorite);

            return (
              <div
                key={item.spread_id}
                onClick={() => onSelectReading && onSelectReading(item)}
                className="bg-white border border-gray-200 hover:border-gray-400 rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition-all min-h-[170px] shadow-2xs group relative"
              >
                {/* Top: Mini Card Thumbnails & Favorite Star */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {cardList.slice(0, 3).map((c, i) => {
                      const cName = translateCardName(c.id, c.name);
                      return (
                        <div
                          key={c.id + i}
                          title={`${cName}${c.orientation === 'reversed' ? ` (${t('tarotCard.reversed')})` : ''}`}
                          className="w-5 h-7 border border-gray-200 rounded bg-gray-50 overflow-hidden flex items-center justify-center"
                        >
                          <img
                            src={c.image_url || `/cards/${c.id}.jpg`}
                            alt={cName}
                            className={`w-full h-full object-cover ${c.orientation === 'reversed' ? 'rotate-180' : ''}`}
                          />
                        </div>
                      );
                    })}
                    {cardCount > 3 && (
                      <span className="text-[10px] text-gray-400 ml-0.5">+{cardCount - 3}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onDeleteReading) onDeleteReading(item.spread_id);
                      }}
                      className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title={t('history.deleteTitle')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Interactive Star Favorite Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onToggleFavorite) onToggleFavorite(item.spread_id, !isFav);
                      }}
                      className="p-1 text-gray-400 hover:text-amber-500 transition-colors cursor-pointer"
                      title={isFav ? t('history.removeFavorite') : t('history.addFavorite')}
                    >
                      <Star
                        className={`w-4 h-4 transition-transform active:scale-125 ${
                          isFav
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-gray-300 fill-transparent hover:text-gray-500'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Question or Default Title */}
                <div className="my-3">
                  <h3 className="font-semibold text-sm text-gray-900 line-clamp-2">
                    {item.question ? item.question : t('history.openReading')}
                  </h3>
                </div>

                {/* Bottom Metadata */}
                <div className="text-xs text-gray-400 flex items-center justify-between">
                  <span>
                    {cardCount} {cardCount === 1 ? t('history.cardSingular') : t('history.cardPlural')} · {formatDate(item.savedAt || item.created_at)}
                  </span>
                  <span className="text-gray-400 group-hover:text-gray-900 transition-colors text-[11px] font-medium">
                    {t('history.view')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clear All Option */}
      {history.length > 0 && onClearHistory && (
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t('history.clearConfirm'))) {
                onClearHistory();
              }
            }}
            className="text-xs text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
          >
            {t('history.clearAll')}
          </button>
        </div>
      )}
    </div>
  );
}
