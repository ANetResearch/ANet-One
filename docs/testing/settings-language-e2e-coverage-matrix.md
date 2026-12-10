# Settings Language E2E Coverage Matrix

## Scope

Settings language coverage verifies that the General settings language selector keeps locale preference and resolved UI locale separate.

## State Dimensions

| Dimension                 | Values                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Platform locale source    | Electron `app.getPreferredSystemLanguages()` preferred list, Electron `app.getLocale()` fallback |
| User preference           | `system`, `zh-CN`, `en-US`                                                                       |
| Persisted resolved locale | `zh-CN`, `en-US`                                                                                 |
| UI surface                | Settings General section, application chrome driven by `ANetOneIntlProvider`                       |

## Accepted Cases

| Case                                                                 | Setup                                                                                                                            | Action                                      | Assertions                                                                                                                                                                                                                              | Spec                                                                                    |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| SL-01 system preferred Chinese with English app locale fallback      | Mock preferred languages as `["zh-Hans-CN", "en-CN"]`, mock `app.getLocale()` as `en-US`, start from explicit English preference | Select `System default` in Settings General | UI switches to Chinese, `setting.json` keeps `localePreference: "system"` and writes resolved `locale: "zh-CN"`                                                                                                                         | `packages/desktop/test/e2e/settings/general/settings-language-system-default.test.ts`   |
| SL-03 system preferred languages added with the mobile-app alignment | Mock `app.getLocale()` as `en-US`; for each case first select English, then mock preferred languages as `[tag]`                  | Select `System default` in Settings General | `pt-BR`→pt-BR, `es-MX`→es-ES, `in-ID`→id-ID, `hi-IN`→hi-IN, `tr-TR`→tr-TR, `pt-PT`→en-US; `<html lang>` follows, `setting.json` keeps `localePreference`/`uiLocalePreference: "system"`, writes `uiLocale` and legacy `locale: "en-US"` | `packages/desktop/test/e2e/settings/general/settings-language-system-default.test.ts`   |
| SL-02 explicit language labels are autonyms                          | Current locale may be English or Chinese                                                                                         | Open language selector                      | `简体中文` and `English` remain readable in their own language                                                                                                                                                                          | Pending behavior coverage; the source-string guard was removed during unit-test cleanup |

## Pruned Cases

| Case                                 | Reason                                                                                                            |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Full OS language mutation during E2E | Mutating host OS language is not deterministic in CI; SL-01 uses Electron API mocks at the host boundary instead. |
| Provider replay fixtures             | Settings language selection does not call model providers, so no DeepSeek request fixture is required.            |
