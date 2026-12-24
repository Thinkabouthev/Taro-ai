import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import en from './en.json';
import ru from './ru.json';
import kk from './kk.json';

const TRANSLATIONS = { en, ru, kk };
const LANG_STORAGE_KEY = 'tarot_lang';
export const SUPPORTED_LANGS = ['en', 'ru', 'kk'];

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
    if (!cardId) return fallbackName;
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return dict.cards?.[cardId] || TRANSLATIONS.en.cards?.[cardId] || fallbackName || cardId;
  }, [lang]);

  const translatePosition = useCallback((pos, fallbackPos = '') => {
    if (!pos) return fallbackPos;
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return dict.positions?.[pos] || TRANSLATIONS.en.positions?.[pos] || pos;
  }, [lang]);

  const translateSuit = useCallback((suit) => {
    if (!suit) return '';
    const lower = suit.toLowerCase();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return dict.suits?.[lower] || TRANSLATIONS.en.suits?.[lower] || suit;
  }, [lang]);

  const dateLocale = lang === 'ru' ? 'ru-RU' : lang === 'kk' ? 'kk-KZ' : 'en-US';

  const contextValue = useMemo(() => ({
    lang,
    setLang,
    t,
    translateCardName,
    translatePosition,
    translateSuit,
    dateLocale
  }), [lang, setLang, t, translateCardName, translatePosition, translateSuit, dateLocale]);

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
