# Етап 1. Каркас проєкту і тести в кількох таймзонах

Експорт сесії Claude Code (VS Code). Час — київський. Міркування агента й виводи команд пропущені; дії агента згорнуті.

### Я · 17:35

> тоді почнемо зі скелету проекту згідно нашого плану

<details><summary>Дії агента (8)</summary>

- `Bash` Check Node/npm versions and git state
- `Bash` Recheck git status and files
- `Bash` Check whether files were committed or ignored
- `Bash` Create package.json and install dependencies
- `Bash` Inspect jest-dom package entry points
- `Bash` Inspect vitest, eslint plugin config APIs
- `Bash` Look up vitest projects and env options
- `Bash` Write repo hygiene config files

</details>

### Claude Code · 17:36

Тепер конфіги TypeScript, Vite, Vitest і ESLint.

<details><summary>Дії агента (1)</summary>

- `Bash` Write TypeScript, Vite/Vitest and ESLint configs

</details>

Тепер вихідний код каркаса: `config.ts`, `i18n`, токени, оболонка застосунку і перші тести.

<details><summary>Дії агента (1)</summary>

- `Bash` Write app skeleton source, styles, tests and CI

</details>

Запускаю всі перевірки з `CLAUDE.md`.

<details><summary>Дії агента (11)</summary>

- `Bash` Run typecheck and lint
- `Bash` Split test tsconfig, rerun typecheck and tests
- `Bash` Show per-project tests, build, check formatting
- `Write` README.md
- `Bash` Check README encoding, apply Prettier, inspect doc changes
- `Bash` Recreate README as UTF-8 and format it
- `Bash` Probe magic-number rule, run all checks, show status
- `Read` CLAUDE.md
- `Edit` CLAUDE.md
- `Edit` CLAUDE.md
- `Bash` Recheck formatting after CLAUDE.md edit

</details>

Каркас готовий. Перевірки з CI локально проходять: format, lint, typecheck, тести в обох таймзонах і build. Сторінку в браузері я не відкривав, тож вигляд перевіряють лише тести: `npm run dev` покаже порожню оболонку із заголовком і підписом Open-Meteo. Нічого не закомічено.

**Що зроблено:**
- **Етап 0.** README перезаписано в UTF-8, додано `.gitattributes` з LF, `.gitignore`, `.editorconfig`, `.nvmrc` і конфіг Prettier.
- **Етап 1.** Vite 8 + React 19 + TypeScript 6 (strict) + TanStack Query, ESLint 10, Vitest 5 і CI на GitHub Actions. Створено перші версії [src/config.ts](src/config.ts), [src/i18n/uk.ts](src/i18n/uk.ts) і [src/styles/tokens.css](src/styles/tokens.css) (з темною темою), а також оболонку застосунку [src/ui/Layout.tsx](src/ui/Layout.tsx) з підписом Open-Meteo.
- **Тести в двох таймзонах.** Кожен тест запускається двічі: у таймзоні `UTC` і `Pacific/Kiritimati`. Окремий тест [tests/timezone.test.ts](tests/timezone.test.ts) перевіряє, що таймзону справді змінено: якщо налаштування зламається, впаде саме він, а не тихо пройдуть тести часу.
- **Голі числа ловить лінтер.** Правило `no-magic-numbers` автоматично стежить за вашим правилом про конфіг. Я перевірив на пробному файлі: `60` у виразі він помічає, а іменовану константу пропускає.

**Що пішло не так і як виправлено:**
- **README двічі мав неправильне кодування.** Інструмент запису зберіг файлу кодування UTF-16, а Prettier потім зіпсував його. Я видалив файл і створив заново, кодування перевірив: тепер UTF-8.
- **Типи Node потрапили б у код застосунку.** Тестам потрібен `process`, тому для них зроблено окремий [tsconfig.test.json](tsconfig.test.json).
- **Prettier переформатував документацію.** У [docs/PLAN.md](docs/PLAN.md) і [CLAUDE.md](CLAUDE.md) змінилися лише порожні рядки й вирівнювання таблиць, зміст той самий. У `CLAUDE.md` я ще додав нові команди й пояснення правила про числа.
- **`core.autocrlf=false`.** Я вимкнув його лише для цього репозиторію: інакше Git на Windows конфліктував би з `.gitattributes`.

Пропоную два коміти, щоб в історії було видно обидва етапи:
1. `chore: repo hygiene (UTF-8 README, LF line endings, editorconfig, prettier)`: файли з крапкою на початку, `README.md`, `docs/PLAN.md`.
2. `chore: scaffold Vite + React + TS with lint, tests in two time zones and CI`: усе інше, включно з `CLAUDE.md`.

Зробити ці два коміти (без push)?

### Я · 17:39

> Зроби обидва

<details><summary>Дії агента (2)</summary>

- `Bash` Create the two commits and show log
- `Bash` Verify README diff is text and files are LF

</details>

### Claude Code · 17:39

Готово, обидва коміти створено, на сервер ще нічого не відправлено:

```
a05531b chore: scaffold Vite + React + TS with lint, tests in two time zones and CI
ad00b7d chore: repo hygiene (UTF-8 README, LF line endings, editorconfig, prettier)
04e3e09 docs: add CLAUDE.md and work plan
f7f3f91 first commit
```

Робоча директорія чиста. Я перевірив, що Git тепер вважає README текстом, а файли збережені з LF. У статистиці першого коміту README ще позначений як `Bin`, але це лише через стару UTF-16 версію, з якою його порівнюють. Наступні зміни README показуватимуться як звичайний текст.

Як тільки запушите, на GitHub уперше запуститься CI, тож одразу буде видно, чи він працює. Наступний за планом етап 2: модуль `api/` з обгорткою над `fetch` (таймаут, типізовані помилки), геокодинг і прогноз, а також тести на збережених відповідях Open-Meteo.

### Я · 17:42

> Тести в UTC і UTC+14 не зловлять зсув дати при парсингу "YYYY-MM-DD": він проявляється лише у від'ємних зонах. Додай третій прогін у Pacific/Pago_Pago (UTC−11, без переходу на літній час). Окремо напиши тест, який падає на наївному new Date(dateString).getDay(), щоб було видно, що він справді ловить баг.

### Claude Code · 17:42

Ви праві. За специфікацією `new Date("YYYY-MM-DD")` розбирається як північ за UTC, а `getDay()` бере день у таймзоні пристрою. У UTC і в UTC+14 ця північ припадає на ту саму календарну дату, тому помилка там не проявляється. Вона з'являється лише там, де північ UTC ще належить попередньому дню, тобто в від'ємних зонах. Шукаю всі місця, де перелічено таймзони тестів.

<details><summary>Дії агента (10)</summary>

- `Grep` Kiritimati|двічі|двох TZ|двох таймзон
- `Bash` Cross-check expected weekdays and Pago Pago offset
- `Bash` Confirm naive parsing fails in Pago Pago
- `Write` src/domain/time.ts
- `Write` src/domain/time.test.ts
- `Edit` vite.config.ts
- `Bash` Run tests in all three time zones
- `Bash` Swap in naive weekday, run tests, restore original
- `Bash` Update docs to mention three test time zones
- `Bash` Format and run the full check suite

</details>

Я додав третій прогін у `Pacific/Pago_Pago` і тест, який ловить наївний розбір дати. Перевірки з CI проходять: 43 тести зелені, 2 пропущені навмисно (пояснення нижче). Нічого не закомічено.

**Що зроблено:**
- **Третя таймзона.** У [vite.config.ts](vite.config.ts) додано `Pacific/Pago_Pago` (UTC−11, без переходу на літній час). У коментарі пояснено, навіщо потрібна кожна з трьох зон.
- **Перші функції часу.** У [src/domain/time.ts](src/domain/time.ts) з'явилися `parseIsoDate` і `weekdayOf`. Рядок дати розбирається вручну, день тижня рахується через `Date.UTC` і `getUTCDay()`. Неможливі дати на кшталт `2026-02-30` відкидаються.
- **Тест** [src/domain/time.test.ts](src/domain/time.test.ts) перевіряє 5 дат: звичайний день, межу року, обидва переходи Києва на літній і зимовий час, 29 лютого. Очікувані дні тижня я звірив окремо через `Intl` у UTC, а не тим самим алгоритмом, що в коді.
- **Чому 2 тести пропущено.** Окремий тест перевіряє, що наївний `new Date(s).getDay()` у поточній зоні справді помиляється, тобто що основні кейси взагалі здатні щось зловити. Він запускається лише в зонах на захід від UTC, тому в `UTC` і `Kiritimati` пропускається.

**Мутаційна перевірка.** Я тимчасово підставив у `weekdayOf` наївний код `return new Date(value).getDay()`:
```
× |tz:Pacific/Pago_Pago| … 2026-12-04 (ordinary day) is weekday 5
× |tz:Pacific/Pago_Pago| … 2027-01-01 (year boundary) is weekday 5
× |tz:Pacific/Pago_Pago| … 2027-03-28 (Kyiv switches to summer time) is weekday 0
× |tz:Pacific/Pago_Pago| … 2027-10-31 (Kyiv switches back to winter time) is weekday 0
× |tz:Pacific/Pago_Pago| … 2028-02-29 (leap day) is weekday 2
Tests  5 failed | 38 passed
```
Упали всі 5 кейсів, і тільки в Pago Pago; у `UTC` і `Kiritimati` наївний код проходить. Тож без від'ємної зони цей баг непомітно пройшов би тести. Після перевірки оригінальний файл відновлено.

**Документація.** [CLAUDE.md](CLAUDE.md), [README.md](README.md) і [docs/PLAN.md](docs/PLAN.md) оновлено: там тепер три таймзони. У `CLAUDE.md` також з'явилося правило: кожен новий тест часу має падати на наївній реалізації хоча б в одній зоні, і це треба перевіряти так само, тимчасово підставивши наївний код.

Пропоную один коміт: `test(time): run suite in UTC−11 and prove weekday tests catch naive date parsing`. Зробити?

### Я · 17:47

> так, роби по цьому коміт

<details><summary>Дії агента (1)</summary>

- `Bash` Commit the time zone test changes

</details>

### Claude Code · 17:47

Закомітив як `7204d20`, робоча директорія чиста, на сервер нічого не відправлено.

В опис коміту записав результат мутаційної перевірки, щоб він був в історії: з наївним `getDay()` усі 5 кейсів падають у Pago Pago і проходять в `UTC` та `Kiritimati`.

Бачу, що перед цим ви додали коміт `a3dc636` з експортом сесії. Наступний за планом етап 2: модуль `api/` з обгорткою над `fetch` і тести на збережених відповідях Open-Meteo.
