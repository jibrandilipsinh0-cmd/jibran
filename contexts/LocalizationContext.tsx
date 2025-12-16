
import React, { createContext, useState, useEffect, ReactNode } from 'react';

interface Translations {
  [key: string]: { [key: string]: string };
}

interface LocalizationContextType {
  locale: string;
  setLocale: (locale: string) => void;
  t: (key: string, replacements?: { [key: string]: string | number }) => string;
}

export const LocalizationContext = createContext<LocalizationContextType | undefined>(undefined);

export const LocalizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [translations, setTranslations] = useState<Translations | null>(null);
  const [locale, setLocaleState] = useState<string>('en'); // Default to 'en' temporarily

  useEffect(() => {
    const loadTranslations = async () => {
      try {
        const [enResponse, ptResponse] = await Promise.all([
          fetch('./locales/en.json'),
          fetch('./locales/pt.json')
        ]);
        const en = await enResponse.json();
        const pt = await ptResponse.json();
        const loadedTranslations = { en, pt };
        setTranslations(loadedTranslations);

        // Determine and set initial locale once translations are available
        const savedLocale = localStorage.getItem('locale');
        if (savedLocale && loadedTranslations[savedLocale]) {
          setLocaleState(savedLocale);
        } else {
          const browserLang = navigator.language.split('-')[0];
          setLocaleState(loadedTranslations[browserLang] ? browserLang : 'en');
        }
      } catch (error) {
        console.error("Failed to load translations, falling back to English keys.", error);
      }
    };
    loadTranslations();
  }, []);

  useEffect(() => {
    // Only save locale to localStorage after initial load
    if (translations) {
      localStorage.setItem('locale', locale);
    }
  }, [locale, translations]);
  
  const setLocale = (newLocale: string) => {
    if (translations && translations[newLocale]) {
        setLocaleState(newLocale);
    }
  };

  const t = (key: string, replacements?: { [key: string]: string | number }): string => {
    if (!translations) {
      return key; // Return the key itself if translations aren't loaded
    }
    let translation = translations[locale]?.[key] || key;
     if (replacements) {
      Object.keys(replacements).forEach(rKey => {
        translation = translation.replace(new RegExp(`{{${rKey}}}`, 'g'), String(replacements[rKey]));
      });
    }
    return translation;
  };

  return (
    <LocalizationContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocalizationContext.Provider>
  );
};