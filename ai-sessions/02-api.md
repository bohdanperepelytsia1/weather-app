# Етап 2. API-шар, повтори запитів, полярні міста

Експорт сесії Claude Code (VS Code). Час — київський. Міркування агента й виводи команд пропущені; дії агента згорнуті.

### Я · 17:48

> Чудово. Переходимо до другого етапу

### Claude Code · 17:49

Перед тим як писати код, беру справжні відповіді Open-Meteo: вони підуть у тестові фікстури, а типи я писатиму за реальною формою даних, а не з пам'яті. У запитах немає нічого особистого, лише назви міст і координати.

<details><summary>Дії агента (11)</summary>

- `Bash` Fetch real geocoding responses as fixtures
- `Bash` Fetch geocoding and forecast fixtures via Node
- `Bash` Inspect forecast and error fixtures
- `Bash` Test apostrophe variants against geocoding API
- `Bash` Test apostrophe variants against geocoding API
- `Write` src/api/openMeteo.ts
- `Write` src/api/validate.ts
- `Write` src/api/types.ts
- `Write` src/api/geocoding.ts
- `Bash` Replace awkward hack with explicit fail helper
- `Write` src/api/forecast.ts

</details>

Тепер тести. Спільний мок `fetch` винесу в `tests/helpers`.

<details><summary>Дії агента (2)</summary>

- `Bash` Add fetch test helpers and wrapper tests
- `Bash` Skip fetch when caller signal is already aborted

</details>

Тести геокодингу й прогнозу на справжніх фікстурах:

<details><summary>Дії агента (4)</summary>

- `Bash` Add geocoding/forecast tests, typecheck and lint
- `Bash` Run the test suite
- `Bash` Show full vitest error for one file
- `Bash` Test with original tsconfig.test.json

</details>

Справа не в tsconfig. Перевіряю, чи працює останній коміт без моїх нових файлів:

<details><summary>Дії агента (1)</summary>

- `Bash` Run tests on committed state only

</details>

Закомічений стан працює, отже ламає щось із нових файлів. Шукаю, що саме, по черзі прибираючи групи файлів:

<details><summary>Дії агента (8)</summary>

- `Bash` Bisect which new folder breaks vitest
- `Bash` Rerun tests to check flakiness
- `Bash` Rerun tests twice with cleared Vite caches
- `Bash` Rerun tests after clearing vitest cache too
- `Bash` Mutation-test not-found and timeout handling
- `Bash` Confirm restore and find NotFound mentions
- `Bash` Update error kinds in CLAUDE.md and plan
- `Bash` Add environment note, run full check suite

</details>

Етап 2 готовий. Перевірки з CI проходять: 148 тестів зелені (кожен запускається в трьох таймзонах), 2 пропущені навмисно, як і раніше. Нічого не закомічено.

**Що зроблено в `src/api/`:**
- **[openMeteo.ts](src/api/openMeteo.ts): `getJson`, єдине місце, яке викликає `fetch`.**
  - Має таймаут і повертає `ApiError` одного з чотирьох видів: `network`, `timeout`, `http`, `parse`.
  - Для відповіді з помилкою витягує з тіла пояснення Open-Meteo (`reason`).
  - Якщо запит скасовано (наприклад, користувач продовжив друкувати), скасування передається далі як є, без `ApiError`, тож UI не покаже його як помилку. Якщо скасування сталося ще до запиту, мережа не викликається взагалі.
- **[geocoding.ts](src/api/geocoding.ts).**
  - Відповідь без `results` перетворюється на порожній список. Запит коротший за 2 символи на сервер не надсилається.
  - Окремий «битий» результат пропускається, а не ламає весь пошук.
- **[forecast.ts](src/api/forecast.ts).**
  - Запитує `timezone=auto` у стандартному форматі часу, кількість днів і одиниці бере з конфігу.
  - Перевіряє, що всі масиви днів мають однакову довжину. Відсутні виміри (`null`) так і лишаються `null`, а не стають помилкою.
- **[validate.ts](src/api/validate.ts) і [types.ts](src/api/types.ts).** Відповідь перевіряється під час виконання й перетворюється на типи в camelCase. Сирі поля Open-Meteo в snake_case за межі `src/api` не виходять.

**Фікстури — справжні відповіді API:** Київ, Kyiv, Springfield (10 штатів США), «нічого не знайдено», прогноз для Києва і помилка 400.

**Факти, які я перевірив на справжньому API:**
- Підтвердилося, що коли нічого не знайдено, поля `results` немає зовсім.
- На англійський запит «Kyiv» назви теж приходять українською.
- Усі три види апострофа («Кам'янець», «Камʼянець», «Кам’янець») API обробляє однаково, тож нормалізувати їх не треба.
- Серед результатів є райони й повні дублікати назви з областю. Це знадобиться на етапі 5, де робитимемо список варіантів пошуку.

**Мутаційна перевірка.** Тести ловлять обидві підміни: якщо прибрати обробку відсутнього `results`, і якщо видавати таймаут за помилку мережі.

**Що пішло не так:**
- **curl зіпсував кирилицю.** curl у Git Bash спотворив «Київ» у параметрі запиту, і API повернув 400. Фікстури я перезапитав через Node.
- **Разовий збій усіх тестів.** Один запуск Vitest упав одразу в усіх файлах з помилкою `failed to find the current suite`, навіть у старих тестах. Наступні запуски, зокрема двічі з повністю очищеним кешем (як у CI), проходили. Відтворити не вдалося. Найімовірніше, причина в кеші Vite під час першого запуску після появи нових JSON-імпортів, але напевно я цього не знаю. Якщо збій з'явиться в CI, повернемося до нього.

**Документація.** У [CLAUDE.md](CLAUDE.md) прибрав `NotFound` зі списку помилок і додав правила про валідацію та фікстури, а також пастку з curl і `TZ` у Git Bash. [docs/PLAN.md](docs/PLAN.md) оновлено так само.

Пропоную два коміти:
1. `feat(api): fetch wrapper with timeout, cancellation and typed errors`: `openMeteo.ts`, його тест, `tests/helpers/`, `tsconfig.test.json`.
2. `feat(api): geocoding and forecast clients with runtime validation`: решта `src/api/`, фікстури, `CLAUDE.md`, `docs/PLAN.md`.

Робити?

### Я · 17:57

> Так

<details><summary>Дії агента (3)</summary>

- `Bash` Create the two API commits
- `Bash` Inspect commit contents and scan session for secrets
- `Bash` Recommit without the AI session file

</details>

### Claude Code · 17:57

Обидва коміти створено, на сервер нічого не відправлено:

```
ae74fe9 feat(api): geocoding and forecast clients with runtime validation
dbf89cd feat(api): fetch wrapper with timeout, cancellation and typed errors
```

**Я помилився і виправив це.** Для другого коміту я використав `git add -A`, і разом з моїми змінами туди потрапив ваш новий файл `ai-sessions/01-03-plan-scaffold-api.md`. Тепер його в коміті немає, файл лежить невідстеженим, як і було. Мої два коміти містять лише погоджене, вміст не змінювався.

Я перевірив експорт на ключі, токени, IP-адреси, email і ваше ім'я користувача Windows — нічого не знайшлося. Коли закомітите його самі, Git попередить про CRLF: це нормально, `.gitattributes` автоматично переведе закінчення рядків у LF.

Щоб це не повторилося, пропоную додати в розділ Git у `CLAUDE.md` таке правило: «Додавай у коміт файли явно за шляхами, не `git add -A` / `git add .`: користувач паралельно кладе файли в `ai-sessions/`». Додати?

### Я · 18:00

> ще потрібно виправити деякі моменти. Повтор запитів застосовується до всіх помилок. У queryClient.ts стоїть retry: config.query.retry, тобто два повтори на будь-яку помилку, включно з http 400 і parse. Полярні міста можуть зламати весь прогноз. У forecast.ts поля sunrise і sunset перевіряються через requireStringItem. У CI немає timeout-minutes

### Claude Code · 18:01

Починаю з полярних міст: треба побачити, що Open-Meteo насправді повертає для `sunrise`/`sunset` під час полярної ночі. Зараз грудень, тож Лонгйїр (78° пн. ш.) якраз у полярній ночі. Полярний день перевірю через архівний API за минулий червень.

<details><summary>Дії агента (11)</summary>

- `Bash` Fetch real sunrise/sunset for polar locations
- `Bash` Retry polar data fetch after connection reset
- `Bash` Save polar night/day fixtures from real API
- `Read` src/domain/time.ts
- `Edit` src/domain/time.ts
- `Edit` src/domain/time.test.ts
- `Bash` Add addDays tests
- `Bash` Add Daylight type to API types
- `Read` src/api/forecast.ts
- `Read` src/api/forecast.ts
- `Bash` Replace strict sun time parsing with daylight decoding

</details>

Екранування в shell не впоралося з шаблонними рядками, тому файл не змінився. Роблю ці правки інструментом Edit:

<details><summary>Дії агента (7)</summary>

- `Edit` src/api/forecast.ts
- `Edit` src/api/forecast.ts
- `Edit` src/api/forecast.ts
- `Edit` src/api/forecast.ts
- `Edit` src/api/forecast.ts
- `Edit` src/api/forecast.ts
- `Edit` src/domain/time.ts

</details>

Тепер тести для полярних випадків. Спершу оновлюю наявну перевірку `sunrise` у тесті прогнозу:

<details><summary>Дії агента (5)</summary>

- `Grep` sunrise|^import|^const KYIV
- `Bash` Read Kyiv fixture sun times for assertions
- `Edit` src/api/forecast.test.ts
- `Edit` src/api/forecast.test.ts
- `Bash` Add polar daylight tests, typecheck and run

</details>

Спрощую громіздке приведення типів у тесті з відсутніми `sunrise`/`sunset`:

<details><summary>Дії агента (4)</summary>

- `Edit` src/api/forecast.test.ts
- `Edit` src/api/openMeteo.ts
- `Write` src/app/queryClient.ts
- `Bash` Add retry tests, typecheck, lint, run tests

</details>

Усе зелене. Тепер мутаційні перевірки, щоб переконатися, що нові тести ловлять саме те, що мають:

<details><summary>Дії агента (2)</summary>

- `Bash` Mutation-test retry policy, polar night, addDays
- `Bash` Fix test name templates and show names

</details>

Назви для `addDays` виправлено, а для `queryClient` правка sed не спрацювала. Роблю її інструментом Edit:

<details><summary>Дії агента (8)</summary>

- `Grep` attempted
- `Read` src/app/queryClient.test.ts
- `Edit` src/app/queryClient.test.ts
- `Bash` Add CI timeout and run full check suite
- `Grep` Сирі snake_case-поля
- `Read` CLAUDE.md
- `Edit` CLAUDE.md
- `Bash` Check CLAUDE.md formatting

</details>

Виправив усі три пункти. Перевірки з CI проходять: 253 тести в трьох таймзонах, 2 пропущені навмисно, як і раніше. Нічого не закомічено.

**1. Повтори запитів.** Тепер `retry` — це функція, а не число.
- **Що повторюється:** лише мережеві помилки та HTTP 5xx. Рішення приймає `isRetryableError` у [openMeteo.ts](src/api/openMeteo.ts).
- **Що ні:** 4xx і `parse` дадуть той самий результат, тож без повторів. 429 теж без повторів: ліміт Open-Meteo рахується за хвилину чи добу, тож миттєвий повтор лише витрачає квоту. Таймаут без повторів: інакше користувач чекав би ~30 с до повідомлення, тож одразу пропонуємо кнопку «Повторити».
- **Як перевірено:** тест [queryClient.test.ts](src/app/queryClient.test.ts) рахує справжні спроби через реальний `QueryClient`. Я тимчасово повернув старе `retry: config.query.retry`, і тест упав на 400, 429, `parse` і таймауті.

**2. Полярні міста.** Справжні дані Open-Meteo виявилися підступнішими, ніж здавалося. API не повертає `null`, а кодує полярні дні опівнічними рядками:
- **Полярна ніч:** `sunrise === sunset === "2026-12-04T00:00"`, тобто інтерфейс показав би «схід 00:00, захід 00:00».
- **Полярний день:** схід `"<дата>T00:00"`, захід `"<наступна дата>T00:00"`.

Як виправлено:
- **Новий тип.** Тепер у дня є поле `daylight` з чотирма варіантами: `normal`, `polarNight`, `polarDay`, `unknown`. Відсутній чи дивний схід або захід сонця дає `unknown`, а прогноз не падає.
- **Перевірка дат.** Дати днів тепер перевіряються одразу при розборі відповіді, тому погана дата дає `parse`-помилку, а не `RangeError` десь у глибині коду.
- **`addDays` у [time.ts](src/domain/time.ts).** Додав його, щоб розпізнавати полярний день. Наївна версія через локальний `Date` падає в одній із трьох таймзон, тож правило з `CLAUDE.md` спрацювало.
- **Фікстури** — справжні відповіді для Лонгйїра (78° пн. ш.): поточний прогноз (полярна ніч) і архів за червень (полярний день).

**3. CI.** Додав `timeout-minutes: 10`. Звичайний прогін займає 1–2 хвилини, а без ліміту завислий крок займав би runner до 6 годин.

Ще в [CLAUDE.md](CLAUDE.md) з'явилися три правила: про повтори запитів, про полярне кодування і про те, що другорядне поле не має ламати весь екран.

Мутаційні перевірки нових тестів пройшли: тести ловлять повернення старої політики повторів, прибирання обробки полярної ночі і наївний `addDays`. Ще я виправив дві свої помилки в назвах тестів: у звіті стояло «attempted NaN time(s)» і непідставлений `%+d`.

Пропоную чотири коміти, додаючи файли явно за шляхами (ваш `ai-sessions/01-03-...` не чіпаю):
1. `fix(query): retry only errors a repeat can fix`
2. `fix(forecast): decode polar night/day; sun times no longer break the forecast`
3. `ci: limit job to 10 minutes`
4. `docs(claude): retry policy, polar encoding, tolerant secondary fields`

Робити? І ще відкрите питання з минулого разу: додати в `CLAUDE.md` правило «не `git add -A`»?

### Я · 18:05

> Так на два питання

<details><summary>Дії агента (3)</summary>

- `Grep` Не комітиш і не пушиш
- `Edit` CLAUDE.md
- `Bash` Add git rule and create four explicit-path commits

</details>

### Claude Code · 18:05

Додав правило в `CLAUDE.md` і зробив усі чотири коміти. Файли додавав явно за шляхами, на сервер нічого не відправлено:

```
69e253c docs(claude): retry policy, polar encoding, tolerant fields, explicit git add
3006bae ci: limit job to 10 minutes
2edb510 fix(forecast): decode polar night/day; sun times no longer break the forecast
c89283a fix(query): retry only errors a repeat can fix
```

Нове правило в розділі Git у `CLAUDE.md`: додавати файли в коміт лише за шляхами, без `git add -A`, `git add .` і `git commit -a`, а перед комітом перевіряти `git status`. Воно увійшло в коміт `69e253c` разом з іншими правилами.

Невідстеженим лишився лише ваш `ai-sessions/01-03-plan-scaffold-api.md`, я його не чіпав. В описах комітів записано, які мутації тести ловлять, а для полярних міст — що дані перевірено на справжньому API для Лонгйїра.

Наступний етап за планом (3) — форматування часу в `domain/time.ts`: «зараз» у місті через `Intl` з таймзоною, «Сьогодні/Завтра», години з рядків.
