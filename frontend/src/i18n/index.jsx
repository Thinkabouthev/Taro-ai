import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import en from './en.json';
import ru from './ru.json';
import kk from './kk.json';
import cardMeanings from './cardMeanings.json';

const TRANSLATIONS = { en, ru, kk };
const LANG_STORAGE_KEY = 'tarot_lang';
export const SUPPORTED_LANGS = ['en', 'ru', 'kk'];

const WORD_TO_RANK = {
  ace: 'ace', one: 'ace', '1': 'ace', '01': 'ace',
  two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  page: 'page', '11': 'page',
  knight: 'knight', '12': 'knight',
  queen: 'queen', '13': 'queen',
  king: 'king', '14': 'king'
};

const CARD_NAME_TO_ID = (() => {
  const map = {};
  for (const locale of SUPPORTED_LANGS) {
    const cards = TRANSLATIONS[locale]?.cards || {};
    for (const [id, label] of Object.entries(cards)) {
      if (typeof label === 'string') {
        map[label.trim().toLowerCase()] = id;
      }
    }
  }
  return map;
})();

const POSITION_TO_KEY = (() => {
  const map = {};
  for (const locale of SUPPORTED_LANGS) {
    const positions = TRANSLATIONS[locale]?.positions || {};
    for (const [key, label] of Object.entries(positions)) {
      map[key.trim().toLowerCase()] = key;
      if (typeof label === 'string') {
        map[label.trim().toLowerCase()] = key;
      }
    }
  }
  return map;
})();

function normalizeCardId(rawId) {
  if (!rawId || typeof rawId !== 'string') return '';
  const cleaned = rawId.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (TRANSLATIONS.en.cards?.[cleaned]) return cleaned;

  const parts = cleaned.split('_');
  if (parts.length === 2) {
    const [prefix, rank] = parts;
    if (prefix === 'major') {
      const num = parseInt(rank, 10);
      if (!Number.isNaN(num)) {
        const candidate = `major_${num}`;
        if (TRANSLATIONS.en.cards?.[candidate]) return candidate;
      }
    } else if (['cups', 'pentacles', 'swords', 'wands'].includes(prefix)) {
      const normalizedRank = WORD_TO_RANK[rank] || String(parseInt(rank, 10) || rank);
      const candidate = `${prefix}_${normalizedRank}`;
      if (TRANSLATIONS.en.cards?.[candidate]) return candidate;
    }
  }
  return cleaned;
}

const I18nContext = createContext(null);

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        return saved;
      }
    } catch (_) {}
    return 'en';
  });

  const setLang = useCallback((nextLang) => {
    if (!SUPPORTED_LANGS.includes(nextLang)) return;
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch (_) {}
  }, []);

  const t = useCallback((key, vars = {}) => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    let value = getNestedValue(dict, key);
    if (value === undefined) {
      value = getNestedValue(TRANSLATIONS.en, key);
    }
    if (typeof value !== 'string') {
      return value !== undefined ? value : key;
    }
    return value.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  }, [lang]);

  const translateCardName = useCallback((cardId, fallbackName = '') => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const normalizedId = normalizeCardId(cardId);
    const resolvedId =
      (normalizedId && (dict.cards?.[normalizedId] || TRANSLATIONS.en.cards?.[normalizedId]) ? normalizedId : '') ||
      (fallbackName ? CARD_NAME_TO_ID[fallbackName.trim().toLowerCase()] : '');

    if (resolvedId) {
      return dict.cards?.[resolvedId] || TRANSLATIONS.en.cards?.[resolvedId] || fallbackName || resolvedId;
    }
    return fallbackName || cardId || '';
  }, [lang]);

  const translatePosition = useCallback((pos, fallbackPos = '') => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const candidate = pos || fallbackPos;
    if (!candidate) return '';
    const canonicalKey = POSITION_TO_KEY[String(candidate).trim().toLowerCase()] || candidate;
    return dict.positions?.[canonicalKey] || TRANSLATIONS.en.positions?.[canonicalKey] || candidate;
  }, [lang]);

  const translateSuit = useCallback((suit) => {
    if (!suit) return '';
    const lower = suit.toLowerCase();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return dict.suits?.[lower] || TRANSLATIONS.en.suits?.[lower] || suit;
  }, [lang]);

  const translateCardMeaning = useCallback((cardId, orientation = 'upright', fallbackMeaning = '') => {
    if (!cardId || lang === 'en') return fallbackMeaning;
    const key = orientation === 'reversed' ? 'reversed' : 'upright';
    return cardMeanings?.[lang]?.[cardId]?.[key] || fallbackMeaning;
  }, [lang]);

  const dateLocale = lang === 'ru' ? 'ru-RU' : lang === 'kk' ? 'kk-KZ' : 'en-US';

  const contextValue = useMemo(() => ({
    lang,
    setLang,
    t,
    translateCardName,
    translatePosition,
    translateSuit,
    translateCardMeaning,
    dateLocale
  }), [lang, setLang, t, translateCardName, translatePosition, translateSuit, translateCardMeaning, dateLocale]);

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
