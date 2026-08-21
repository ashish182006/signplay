// i18next setup — every string in the app is looked up here, none hardcoded
// in components. Translations are bundled as static JSON and passed directly
// into i18next's `resources` config below (no i18next-http-backend, no
// runtime fetch of any kind), so the app is fully functional offline the
// moment it's loaded — exactly like the model/camera/reference-clip pieces
// elsewhere in this app.
//
// ---------------------------------------------------------------------------
// PRODUCTION TRANSLATION WORKFLOW (what this demo's bundled JSON stands in
// for): in a real deployment, /src/locales/<lang>/translation.json is not
// hand-edited in a text editor — it's pulled into a translation management
// system (Crowdin, Locize, Phrase, etc.), where human translators work
// key-by-key against the English source, and — because this app teaches a
// *sign* language to hearing/speaking-and-signing learners in their mother
// tongue — reviewed specifically by bilingual reviewers who are part of the
// Deaf community, not just fluent speakers of the target spoken language, so
// coaching phrasing ("tilt your hand slightly down") reads naturally to
// someone who actually signs. The TMS exports reviewed JSON back into this
// exact folder structure; that export is what ships in the build. There is
// still no runtime translation API in production — the TMS is a build-time
// authoring tool, not a service the deployed app calls.
//
// Every string in this repo's non-English /src/locales/*/translation.json
// files was machine-translated for this demo and is NOT yet community-
// reviewed. JSON has no comment syntax, so that flag lives in each file's
// own "_meta" key instead (ignored by i18next — it only ever looks up the
// dotted keys components actually request, so this extra key is inert).
//
// ---------------------------------------------------------------------------
// ADDING A LANGUAGE: 1) create /src/locales/<lang>/translation.json with the
// same keys as /src/locales/en/translation.json (copy it and translate every
// value — i18next falls back to English for any key you miss, so a partial
// file still works, it just shows English for the gaps). 2) import it below
// and add one line to `resources`. 3) add the language to LANGUAGES in
// components/layout/LanguageSwitcher.jsx (code + its own native-script name).
// 4) if the language needs a script this app doesn't already bundle a Noto
// face for, self-host that font too (see src/styles/fonts.css and
// fonts.generated.css's header comment for how the existing ones were
// fetched) and add an `html[lang='<lang>']` rule in fonts.css. 5) if the
// language is written right-to-left (Urdu is the only one so far), also add
// its code to LanguageSwitcher.jsx's RTL_LANGUAGES set — see theme.css's
// "RTL support" section for what that toggles and its documented limits.
// ---------------------------------------------------------------------------

import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import en from './locales/en/translation.json'
import hi from './locales/hi/translation.json'
import bn from './locales/bn/translation.json'
import mr from './locales/mr/translation.json'
import te from './locales/te/translation.json'
import ta from './locales/ta/translation.json'
import gu from './locales/gu/translation.json'
import kn from './locales/kn/translation.json'
import ml from './locales/ml/translation.json'
import ur from './locales/ur/translation.json'

export const SUPPORTED_LANGUAGES = ['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'ml', 'ur']
const LANGUAGE_STORAGE_KEY = 'signplay:lang'

i18next
  // Detects a returning visitor's saved choice from localStorage first, then
  // the browser's own language, before falling back to English — all local
  // checks, no network involved either.
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      bn: { translation: bn },
      mr: { translation: mr },
      te: { translation: te },
      ta: { translation: ta },
      gu: { translation: gu },
      kn: { translation: kn },
      ml: { translation: ml },
      ur: { translation: ur },
    },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES,
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false, // React already escapes rendered output
    },
  })

export default i18next
