import { createContext, useContext } from 'react'

export type Language = 'en' | 'fa'

export const LanguageContext = createContext<Language>('en')

export function translate(language: Language, english: string, farsi: string) {
  return language === 'fa' ? farsi : english
}

export function useI18n() {
  const language = useContext(LanguageContext)
  return {
    language,
    t: (english: string, farsi: string) => translate(language, english, farsi),
  }
}
