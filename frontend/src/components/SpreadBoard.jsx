import React from 'react';
import { RefreshCw, Eye } from 'lucide-react';
import TarotCard from './TarotCard';

export default function SpreadBoard({
  cards = [],
  flippedIndices,
  onFlipCard,
  onRevealAll,
  onDrawNewSpread,
  isDrawing,
  isInterpreting,
  hasInterpretation,
  question,
  createdAt,
  onBackToNewReading,
  spreadType = 'three_card',
  positionTheme = 'past_present_future'
}) {
  // Page 2: Spread result view
  if (hasInterpretation || isInterpreting) {
    const formattedDate = createdAt
      ? new Date(createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }) + ' · ' + new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      : new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }) + ' · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    const spreadTitle = cards.length === 1
      ? 'Single-card reading'
      : cards.length === 10
      ? 'Celtic Cross spread'
      : 'Three-card spread';

    const allRevealed = flippedIndices && cards.length > 0 && flippedIndices.length === cards.length;

    return (
      <div className="w-full">
        {/* Top Row: Back & Quick Spread Actions */}
        <div className="flex items-center justify-between gap-4 mb-6">
          {onBackToNewReading ? (
            <button
              type="button"
              onClick={onBackToNewReading}
              className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1 font-medium cursor-pointer"
            >
              ‹ Back to new reading
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            {onRevealAll && cards.length > 0 && (
              <button
                type="button"
                onClick={onRevealAll}
                className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 bg-white border border-gray-200 hover:border-gray-300 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{allRevealed ? 'Hide cards' : 'Reveal all'}</span>
              </button>
            )}
            {onDrawNewSpread && (
              <button
                type="button"
                onClick={onDrawNewSpread}
                disabled={isDrawing || isInterpreting}
                className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50 bg-white border border-gray-200 hover:border-gray-300 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isDrawing ? 'animate-spin' : ''}`} />
                <span>Redraw</span>
              </button>
            )}
          </div>
        </div>

        {/* Heading & Question / Timestamp */}
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
              {spreadTitle}
            </h1>
            <p className="text-sm text-gray-600 font-medium mt-1">
              {question && question.trim() ? `“${question.trim()}”` : 'Open general guidance reading'}
            </p>
          </div>
          <span className="text-xs text-gray-400 whitespace-nowrap">
            {formattedDate}
          </span>
        </div>

        {/* Drawn Cards Grid */}
        <div className={`grid gap-3 sm:gap-4 ${
          cards.length === 1
            ? 'grid-cols-1 max-w-xs mx-auto'
            : cards.length === 10
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
            : 'grid-cols-3'
        }`}>
          {cards.map((card, idx) => (
            <TarotCard
              key={card.id + idx}
              card={card}
              index={idx}
              isFlipped={flippedIndices ? flippedIndices.includes(idx) : true}
              onFlip={() => onFlipCard && onFlipCard(idx)}
            />
          ))}
        </div>
      </div>
    );
  }

  // Page 1: Empty Preview state (Cards appear here after you draw)
  const isOneCard = spreadType === 'one_card';
  const isCeltic = spreadType === 'celtic_cross';
  const isSituationTheme = positionTheme === 'situation_action_outcome';

  const previewSlots = isOneCard
    ? ['CARD OF THE DAY']
    : isCeltic
    ? ['PRESENT', 'CHALLENGE', 'PAST', 'FUTURE', 'ABOVE', 'BELOW', 'ADVICE', 'ENV', 'HOPES', 'OUTCOME']
    : isSituationTheme
    ? ['SITUATION', 'ACTION', 'OUTCOME']
    : ['PAST', 'PRESENT', 'FUTURE'];

  const previewTitle = isOneCard
    ? 'Card of the Day'
    : isCeltic
    ? 'Celtic Cross · 10 Cards'
    : isSituationTheme
    ? 'Situation · Action · Outcome'
    : 'Past · Present · Future';

  const previewSubtitle = isOneCard
    ? 'Quick reflection for immediate clarity'
    : isCeltic
    ? 'Comprehensive spread for deep life inquiries'
    : isSituationTheme
    ? 'Action-oriented spread for practical decisions'
    : 'The most popular spread for everyday questions';

  return (
    <div className="w-full bg-[#fbfbfb] border border-gray-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[460px]">
      {/* Header */}
      <div>
        <h3 className="font-semibold text-base text-gray-900">
          {previewTitle}
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          {previewSubtitle}
        </p>
      </div>

      {/* Dashed Card Slots */}
      <div className={`grid gap-3 sm:gap-4 my-8 ${
        isOneCard
          ? 'grid-cols-1 max-w-[150px] mx-auto w-full'
          : isCeltic
          ? 'grid-cols-5'
          : 'grid-cols-3'
      }`}>
        {previewSlots.map((pos) => (
          <div key={pos} className="flex flex-col items-center">
            <div className="w-full aspect-[2/3.2] rounded-xl border border-dashed border-gray-300 bg-white" />
            <span className="text-[9px] sm:text-[10px] font-semibold text-gray-400 text-center tracking-wider mt-2 uppercase truncate max-w-full">
              {pos}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom Text */}
      <p className="text-xs text-gray-400 text-center">
        Cards appear here after you draw
      </p>
    </div>
  );
}
