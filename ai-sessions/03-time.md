# Етап 3. Час міста і таймзони

Експорт сесії Claude Code (VS Code). Час — київський. Міркування агента й виводи команд пропущені; дії агента згорнуті.

### Я · 18:06

> Давай до наступного етапу

### Claude Code · 18:06

Етап 3: форматування часу в `domain/time.ts`. Спершу дивлюся, що повертає ICU у Node для української локалі. На цих рядках будуть тести, і є відома пастка: `hour12: false` у деяких рушіях показує північ як «24:05».

<details><summary>Дії агента (6)</summary>

- `Bash` Inspect Intl output for Ukrainian locale
- `Read` src/domain/time.ts
- `Write` src/domain/time.ts
- `Edit` src/domain/time.ts
- `Edit` src/i18n/uk.ts
- `Bash` Add time formatting tests and run checks

</details>

Знову впали всі 21 файл без жодного запущеного тесту, як і того разу. Дивлюся текст помилки:

<details><summary>Дії агента (25)</summary>

- `Bash` Inspect failure and rerun once
- `Bash` Show full error for one failing file
- `Bash` Show error details from full run
- `Bash` Try to reproduce flake after file edits
- `Bash` Remove probes, search vitest for module cache option
- `Bash` Read fsModuleCache option docs
- `Bash` Stress-test flake with fs module cache enabled
- `Bash` Look for a Vitest VS Code extension or running vitest processes
- `Bash` Compare test duration with and without module cache
- `Edit` vite.config.ts
- `Bash` Add device-DST test for formatLocalTime
- `Bash` Show error for the device time zone test
- `Bash` Remove helper, simplify device DST test
- `Edit` vite.config.ts
- `Edit` vite.config.ts
- `Bash` Fix comment and run tests in four zones
- `Bash` Show timezone guard failure in Kyiv project
- `Read` tests/timezone.test.ts
- `Edit` tests/timezone.test.ts
- `Bash` Run full test suite in four zones
- `Bash` Mutation-test each new time function
- `Bash` Run remaining mutations via script, grouped by zone
- `Bash` Show which zone catches each zone-specific mutation
- `Bash` Find docs mentioning three time zones
- `Bash` Update docs from three to four test time zones

</details>

Додаю в `CLAUDE.md` перелік готових функцій часу і два нових правила: про `hourCycle` і про невідомі таймзони.

<details><summary>Дії агента (14)</summary>

- `Grep` «Зараз» у місті
- `Read` CLAUDE.md
- `Edit` CLAUDE.md
- `Bash` Run the full check suite
- `Bash` Capture the vitest error while it reproduces
- `Bash` Show failed suite error text and recent cache changes
- `Bash` Try to reproduce flake by touching vite config
- `Bash` Check whether a single-project run heals the state
- `Bash` Reproduce with new config and show full output
- `Bash` Full run with new config, unfiltered error
- `Edit` vite.config.ts
- `Grep` Типи Node доступні лише в тестах
- `Edit` CLAUDE.md
- `Bash` Run full check suite using exit codes

</details>

Етап 3 готовий. Повна перевірка проходить, цього разу результат визначено за кодами виходу команд: 449 тестів у чотирьох таймзонах, 3 пропущені навмисно. Нічого не закомічено.

**Що додано в [time.ts](src/domain/time.ts):**
- **`formatLocalTime`** бере години з рядка API як текст, без перетворення на `Date`.
- **`nowInTimeZone`** дає сьогоднішню дату й поточний час міста через `Intl` з таймзоною міста.
- **`formatDayLabel`** підписує дні як «Сьогодні», «Завтра» чи «Понеділок» відносно дати міста, а не пристрою. Тест показує різницю: в Окленді 5 грудня вже «Сьогодні», а для Києва в той самий момент це ще «Завтра».
- **`formatWeekday`, `formatDayMonth` і `formatMoment`** («4 грудня о 17:45») — допоміжне форматування дат і моментів.
- **Північ.** Години форматуються з `hourCycle: 'h23'`, бо деякі рушії показують північ як «24:05».
- **Невідомі таймзони.** Open-Meteo повертає `Europe/Kyiv`, а цю назву додали в базу таймзон лише в 2022 році. У старому браузері `Intl` кинув би помилку і зламав увесь екран. Тепер застосунок підставляє стару назву `Europe/Kiev`, а якщо невідома й вона — UTC.

**Додав четверту таймзону тестів, `Europe/Kyiv`.** Наївний розбір рядка через `new Date(s)` у трьох попередніх зонах дає правильний результат, бо в жодній із них немає переходу на літній час. Помилка видна лише тоді, коли на пристрої не існує показуваної години. Приклад: користувач у Києві дивиться Катманду о 03:30 28 березня. Мутаційна перевірка підтвердила, що кожна зона ловить свій клас помилок:
- розбір рядка як локального `Date` ловить лише Київ;
- форматування календарних дат у зоні пристрою ловить лише Pago Pago.

Ще 4 мутації (момент без таймзони міста, `h24`, без старої назви зони, без запасного UTC) тести теж ловлять.

**Що пішло не так:**
- **Зміна таймзони всередині тесту.** Спершу я спробував перемикати таймзону пристрою прямо в тесті. Це не працює: Node перечитує `TZ` лише в головному потоці. Хелпер перевіряв, чи перемикання вдалося, і це викрило проблему, інакше тест мовчки нічого не перевіряв би.
- **`Europe/Kyiv` у `resolvedOptions()`.** ICU повертає цю зону під канонічною назвою `Europe/Kiev`. Через це тест середовища впав, і я виправив його порівняння.
- **Нестабільний збій Vitest повернувся, і причину я так і не знайшов.**
  - **Що встановлено:** падають усі файли одразу з «no tests», найчастіше після зміни `vite.config.ts`, а повторний запуск проходить.
  - **Що спростовано:** моя версія про кеш модулів (`fsModuleCache`) — з вимкненим кешем збій теж стався. Тому я прибрав цей «запобіжник» разом із коментарем, який вводив би в оману.
  - **Чому це не критично:** збій гучний, тож справжній баг він не приховає, а з чистим кешем, як у CI, жодного разу не відтворився.
  - **Що зроблено:** у `CLAUDE.md` додано нотатку, як його розпізнати й обійти. Якщо хочете, розберуся окремо, зокрема перевірю новішу версію Vitest.
- **Хибне «ALL GREEN».** Один мій ланцюжок перевірок вивів «ALL GREEN» при проваленому `npm test`, бо результат брався з `grep`, а не з коду виходу. Тепер перевірка йде за кодами виходу, і це правило записано в `CLAUDE.md`.

Пропоную три коміти, файли за шляхами:
1. `test: add Europe/Kyiv as a fourth device time zone`: `vite.config.ts`, `tests/timezone.test.ts`, `README.md`, `docs/PLAN.md`.
2. `feat(time): city-local time, day labels and time zone fallback`: `src/domain/time.ts`, `src/domain/time.test.ts`, `src/i18n/uk.ts`.
3. `docs(claude): time helpers, h23, time zone fallback, known Vitest flake`: `CLAUDE.md`.

Робити?

> *18:19 · контекст сесії стиснуто автоматично (підсумок пропущено)*

> *18:17 · команда `/compact`*

### Я · 18:19

> так роби

<details><summary>Дії агента (1)</summary>

- `Bash` Create three commits with explicitly staged files

</details>

### Claude Code · 18:19

Зробив три коміти, у кожен додав файли явно за шляхами:

- `ccde2c8` test: add Europe/Kyiv as a fourth device time zone
- `bae97b6` feat(time): city-local time, day labels and time zone fallback
- `a52f866` docs(claude): time helpers, h23, time zone fallback, known Vitest flake

Ваш файл `ai-sessions/01-03-plan-scaffold-api.md` я не додавав, він і далі лежить поза комітами. Нічого не пушив.

Наступний етап 4: погодні коди WMO і їхні описи українською в `src/domain/weatherCodes.ts`.

### Я · 18:20

> Нотатку про збій винеси в docs/TROUBLESHOOTING.md. У CLAUDE.md мають лишатися правила, а не журнал подій.

<details><summary>Дії агента (4)</summary>

- `Bash` Find mentions of the Vitest flake
- `Write` docs/TROUBLESHOOTING.md
- `Edit` CLAUDE.md
- `Bash` Check formatting of changed docs

</details>

### Claude Code · 18:20

Нотатку про збій Vitest переніс у новий файл [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md): там симптом, коли трапляється, як обійти, як відрізнити від справжньої помилки і що вже перевірено. Туди ж додав пояснення про Git Bash: `curl` псує кирилицю, а `TZ=… node` не передає таймзону.

У [CLAUDE.md](CLAUDE.md) замість журналу лишилися два правила:
- результат перевірок визначати за кодом виходу кожної команди, а не через `grep`;
- нову проблему середовища дописувати в `TROUBLESHOOTING.md`, а не в `CLAUDE.md`.

Правило «запити з кирилицею роби через Node» в розділі API лишилося на місці, бо це інструкція, а не історія.

Prettier до обох файлів зауважень не має. Нічого не закомічено.

Зробити коміт `docs: move known environment issues to TROUBLESHOOTING.md` з файлами CLAUDE.md і docs/TROUBLESHOOTING.md?

### Я · 18:22 *(зауваження з чату-рецензента, відібрані мною)*

> Виписав тобі зауваження, виправ їх. і тоді зможемо перейти до наступного етапу
> 1. 
>
>
> Минулі дні в збережених даних. Знадобиться на етапі 10. relativeDay знає тільки «сьогодні» і «завтра». Припустимо, офлайн-режим показує прогноз, збережений учора. Тоді перший день прогнозу вже минув, а підпишеться звичайним днем тижня. Користувач побачить «Четвер» і не зрозуміє, що це вчорашні дані. На етапі офлайну такі дні треба або приховувати (date < cityToday), або явно позначати. Запиши це в план етапу 10 зараз, щоб не загубилося.
>
> 2. Мовчазний запасний UTC. Залишилося з минулого рев'ю. Тепер є console.warn, але користувач однаково бачить час UTC як місцевий. Цілком прийнятно для README у розділі «обмеження» одним рядком. Або для «зараз у місті» можна брати utc_offset_seconds з відповіді API.
>
> 3. Модуль domain/ імпортує i18n. formatDayLabel бере тексти з t. Це працює, але domain за твоїми ж правилами має бути чистим. Чистіше було б, щоб relativeDay повертав 'today' | 'tomorrow', а текст підставляв компонент. Дрібниця, можна не чіпати, але на захисті можуть спитати.

<details><summary>Дії агента (4)</summary>

- `Bash` Find usages and plan stage headings
- `Bash` Read day-label tests, plan sections and README headings
- `Bash` Read README architecture and limitations sections
- `Bash` Make time.ts locale-parameterized and drop i18n import

</details>

### Claude Code · 18:23

Мітку дня («Сьогодні», «Завтра», «Пʼятниця») переношу в UI-шар, у фічу прогнозу, яка з'явиться на етапі 6:

<details><summary>Дії агента (3)</summary>

- `Bash` Create dayLabel UI helper with tests and update domain tests
- `Bash` Add LOCALE constant to time tests
- `Edit` src/domain/time.test.ts

</details>

Тепер документація: CLAUDE.md, план і README.

<details><summary>Дії агента (2)</summary>

- `Bash` Update CLAUDE.md, PLAN and README and format
- `Bash` Check that Prettier skipped the user's ai-sessions file

</details>

Prettier файли в `ai-sessions/` не чіпав. Запускаю повну перевірку, результат визначаю за кодом виходу кожного кроку:

<details><summary>Дії агента (2)</summary>

- `Bash` Run all checks and report exit codes
- `Bash` Confirm domain no longer imports i18n

</details>

Виправив усі три зауваження. Повна перевірка пройшла за кодами виходу (format:check, lint, typecheck, test, build): 453 тести пройшли, 3 пропущені навмисно.

**1. Минулі дні у збережених даних.** Записав у план, і в розділ про офлайн, і в етап 10. Рішення: дні з датою раніше за сьогоднішню дату міста не показуються. Якщо майбутніх днів не лишилося, буде стан «дані застаріли» з кнопкою «Повторити». На етапі 10 додам тест на прогноз, збережений учора.

**2. Запасний UTC.** Додав у README розділ «Обмеження» з одним рядком. `utc_offset_seconds` брати не став. Він правильний лише на момент запиту, тож для збережених даних при переході на літній час теж дасть зсув. До того ж він потрібен тільки там, де браузер не знає зони навіть під старою назвою, а це дуже рідкісний випадок.

**3. `domain/` більше не імпортує i18n.**
- Мова форматування тепер передається параметром: `formatWeekday(date, t.locale)`, `formatDayMonth`, `formatMoment`.
- `relativeDay` повертає `'today'` або `'tomorrow'`. Для минулих днів і днів після завтра повертає `undefined`, і на це є тест.
- `formatDayLabel` переїхав у [src/features/forecast/dayLabel.ts](src/features/forecast/dayLabel.ts) разом зі своїми тестами, бо підставляти слово «Сьогодні» — справа UI.
- Правило записав у [CLAUDE.md](CLAUDE.md): domain не імпортує i18n, мова форматування передається параметром.

У `ai-sessions/` з'явився ваш новий файл `02-scaffold.md`, я його не чіпав. Нічого не закомічено.

Коміти пропоную такі:
1. `docs: move known environment issues to TROUBLESHOOTING.md`: docs/TROUBLESHOOTING.md і частина CLAUDE.md з посиланням на нього.
2. `refactor(time): keep domain free of UI texts; day label moves to forecast feature`: src/domain/time.ts, src/domain/time.test.ts, src/features/forecast/dayLabel.ts, src/features/forecast/dayLabel.test.ts і частина CLAUDE.md з правилами про domain.
3. `docs: plan hiding past days offline; note UTC fallback limitation`: docs/PLAN.md, README.md.

CLAUDE.md розділю між першими двома комітами через патч, щоб кожен коміт містив лише свої правки.

Зробити ці три коміти?

### Я · 18:24

> так

<details><summary>Дії агента (4)</summary>

- `Bash` Show CLAUDE.md hunks
- `Bash` Stage only the troubleshooting hunk of CLAUDE.md plus the new doc
- `Bash` Create the three commits and verify contents
- `Bash` Check status of the user's 02-scaffold.md

</details>

### Claude Code · 18:24

Зробив три коміти:

- `53027ae` docs: move known environment issues to TROUBLESHOOTING.md. У коміті docs/TROUBLESHOOTING.md і з CLAUDE.md лише абзац, що відсилає до цього файлу.
- `e107098` refactor(time): keep domain free of UI texts; day label moves to forecast feature. Код, тести і з CLAUDE.md лише два рядки з правилами про domain.
- `264b0a8` docs: plan hiding past days offline; note UTC fallback limitation. У коміті docs/PLAN.md і README.md.

Робоче дерево чисте, поза комітами лишився тільки ваш `ai-sessions/01-03-plan-scaffold-api.md`. Нічого не пушив.

Можна переходити до етапу 4: погодні коди WMO, іконки для дня й ночі, описи українською в `uk.ts`.
