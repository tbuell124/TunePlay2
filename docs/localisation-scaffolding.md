# Localisation Scaffolding

TunePlay ships with a production-ready i18n setup based on `react-i18next`. English (`en`) is the
default locale, and the directory structure is ready for additional locales:

```
src/i18n/
├── config.ts          # i18next instance wiring + detection
├── index.ts           # entry point consumed by App.tsx
└── locales/
    └── en/
        └── common.json
```

To add a new locale:

1. Duplicate `src/i18n/locales/en` and translate the JSON strings.
2. Update `src/i18n/config.ts` to register the new resource bundle.
3. Expose a locale picker using `i18n.changeLanguage()`.

The UI surfaces invoked in Milestone 4 already pull copy from the localisation layer, e.g. the
privacy policy modal title and acknowledgment button call `t('privacy.title')` and
`t('privacy.acknowledge')`.
