# Етап 5. Пошук міста

Експорт сесії Claude Code (VS Code). Час — київський. Міркування агента й виводи команд пропущені; дії агента згорнуті.

### Я · 18:34

> переходимо до 5 етапу

### Claude Code · 18:34

Беру етап 5. Правка «Похмуро» поки лежить незакомічена, запропоную її комітом разом з етапом. Спершу дивлюся поточний каркас UI і запускаю скіл дизайну:

<details><summary>Дії агента (8)</summary>

- `Bash` Read current app shell, styles, geocoding and test helpers
- `Skill` ui-ux-pro-max:ui-ux-pro-max
- `Bash` Query design system and search UX guidance
- `Bash` Query UX guidance for live regions, loading and errors
- `Bash` Inspect geocoding fixtures and existing App test
- `Bash` Read the current uk.ts head and tail
- `Edit` src/i18n/uk.ts
- `Bash` Add i18n format/error helpers and ambiguity detection

</details>

Тепер функції пошуку: затримка перед запитом, хук запиту, підписи міста:

<details><summary>Дії агента (1)</summary>

- `Bash` Add debounce hook, search query hook and city label helpers

</details>

Тепер компоненти: спільний `ErrorState` і `CitySearch`:

<details><summary>Дії агента (6)</summary>

- `Bash` Add ErrorState and CitySearch components with styles
- `Bash` Compute WCAG contrast ratios for candidate tokens
- `Bash` Add border-strong, surface-hover and duration tokens
- `Write` src/app/App.tsx
- `Write` src/app/App.module.css
- `Bash` Format, lint and typecheck new code

</details>

Lint і typecheck проходять. Тепер тести. Спершу дивлюся, як наявні тести прибирають підмінений `fetch`:

<details><summary>Дії агента (2)</summary>

- `Bash` Check test cleanup conventions and test tsconfig
- `Bash` Add render helper and unit tests for new helpers

</details>

Тепер тести самого компонента пошуку, на справжніх відповідях геокодера:

<details><summary>Дії агента (2)</summary>

- `Write` src/features/search/CitySearch.test.tsx
- `Bash` Typecheck and run new tests in UTC

</details>

Знову той самий збій Vitest: впали всі файли одразу з «failed to find the current suite». Повторюю запуск, як описано в TROUBLESHOOTING:

<details><summary>Дії агента (6)</summary>

- `Bash` Rerun new tests in UTC
- `Bash` Compare flake across file filters
- `Bash` Inspect Vite and Vitest cache directories
- `Bash` Test whether the Vitest module cache causes the failure
- `Bash` Restore cache preserving timestamps and rerun
- `Bash` Run new tests in UTC

</details>

Усі 39 нових тестів пройшли з першого разу, тому перевіряю мутаціями, що вони справді ловлять помилки:

<details><summary>Дії агента (1)</summary>

- `Bash` Run mutation checks on search tests

</details>

Усі 10 мутацій тести ловлять. Додаю тест для `App`: після вибору міста фокус має переходити на його заголовок:

<details><summary>Дії агента (1)</summary>

- `Bash` Add App focus test and run all checks

</details>

Lint забороняє `!` (non-null assertion). Замінюю на пошук кнопки за назвою, це ще й ближче до того, як діє користувач:

<details><summary>Дії агента (3)</summary>

- `Bash` Locate non-null assertions
- `Bash` Remove non-null assertions and rerun all checks
- `Bash` Check for a local Chromium browser and WebSocket support

</details>

Знайшов Chrome. Запускаю збірку через `vite preview` і керую браузером через DevTools Protocol, щоб зняти екрани в усіх станах:

<details><summary>Дії агента (6)</summary>

- `Bash` Start the production preview server
- `Bash` Capture mobile screenshots of all search states via Chrome DevTools
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/shots/light-2-results.png
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/shots/light-5-error.png
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/shots/dark-4-not-found.png
- `Bash` Move empty-state hint into search status and rerun checks

</details>

Перевірка пройшла. Знімаю екрани ще раз, на свіжій збірці:

<details><summary>Дії агента (1)</summary>

- `Bash` Recapture screenshots after the hint change

</details>

Користувач відправив зйомку екранів у фон. Дочекаюся її результату, а поки допишу документацію.

<details><summary>Дії агента (7)</summary>

- `Bash` Locate doc sections to update
- `Bash` Update TROUBLESHOOTING, CLAUDE.md and README
- `Bash` Add error and plural rules to CLAUDE.md
- `Bash` Read screenshot run report
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/shots/light-1-initial.png
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/shots/dark-6-selected.png
- `Bash` Remove focus ring on programmatically focused heading and recheck

</details>

Зупиняю сервер `vite preview`:

<details><summary>Дії агента (1)</summary>

- `PowerShell` Stop the preview server on port 4173

</details>

Етап 5, пошук міста, готовий. Повна перевірка пройшла за кодами виходу: 705 тестів у чотирьох таймзонах, 3 пропущені навмисно. Нічого не закомічено.

**Як працює пошук**
- **Запит.** Іде через 300 мс після останньої літери, а Enter шукає одразу. Кожен термін пошуку має власний ключ у кеші запитів. Тому запізніла відповідь на старий запит не перезапише свіжішу, а сам старий запит скасовується.
- **Однакові назви.**
  - Під кожною назвою видно область і країну.
  - Координати з'являються лише там, де без них не розрізнити. Реальний приклад з геокодера: два «Київське, Миколаївська область, Україна».
- **Стани під полем.**
  - Підказка, поки нічого не введено.
  - «Введіть більше літер».
  - «Шукаю…».
  - «Знайдено 10 варіантів» з правильними формами числа.
  - «Нічого не знайдено» з порадою перевірити апостроф або ввести назву англійською.
  - Помилка без HTTP-кодів, з кнопкою «Повторити», яка справді повторює запит.
- **Доступність.**
  - Поле має видимий підпис.
  - Статус оголошується екранним читачам.
  - Зони натискання від 44px.
  - Межа поля має контраст 3.5–4.3:1, обчислений для обох тем.
  - Після вибору міста фокус переходить на його назву.

**Перевірки**
- **Мутації.** 10 типових поломок, усі тести ловлять: без затримки, спільний ключ запитів, ігнорування скасування, «Повторити» нічого не робить, неправильні форми числа та інші.
- **Реальний браузер.** Знімав екрани в Chrome на 360px, у світлій і темній темах, на справжньому API. Вони показали проблему, якої тести не бачать: підказка «Знайдіть місто…» стояла під списком результатів. Переніс її під поле.
- **Знімки** лежать у `C:/Users/<user>\AppData\Local\Temp\claude\s\033846959519\scratchpad\shots\`.

**Скіл ui-ux-pro-max**
- **Взяв:** видимий підпис поля, одне повідомлення статусу, поради для «нічого не знайдено», помилку поруч із полем.
- **Відкинув:** Google Fonts (суперечить CSP) і glassmorphism. Його палітру розгляну на етапі 9, бо основний колір з білим текстом має контраст лише близько 4.1:1.

**Збій Vitest повторився.** Цього разу він стабільно відтворювався без зміни конфігу. Тимчасове перенесення `node_modules/.vitest-cache` усувало збій. Але коли я повертав той самий кеш, навіть зі збереженими датами файлів, збій не відтворювався. Отже, причина не у вмісті кешу. Записав це в TROUBLESHOOTING.

**Документація:** у CLAUDE.md додав правила для `useCitySearch`, `ErrorState`/`describeError` і `formatCount`; у README оновив, що вже працює.

Пропоную чотири коміти:
1. `fix(i18n): "Похмуро" for overcast; note on intended duplicate texts`: з src/i18n/uk.ts лише рядок коду 3 (розділю патчем), плюс src/i18n/weather.test.ts.
2. `feat(search): city search with debounce, cancellation and disambiguation`:
   - src/features/search/ (усі файли);
   - src/domain/cities.ts і src/domain/cities.test.ts;
   - src/i18n/format.ts, src/i18n/format.test.ts, src/i18n/errors.ts, src/i18n/errors.test.ts;
   - src/ui/ErrorState.tsx і src/ui/ErrorState.module.css;
   - src/app/App.tsx, src/app/App.module.css, src/app/App.test.tsx;
   - решта src/i18n/uk.ts, src/styles/tokens.css, tests/helpers/render.tsx.
3. `docs: search, error and plural rules; README status`: CLAUDE.md, README.md.
4. `docs(troubleshooting): Vitest flake also without config changes`: docs/TROUBLESHOOTING.md.

Зробити ці чотири коміти?

### Я · 18:45

> так

<details><summary>Дії агента (2)</summary>

- `Bash` Stage only the overcast wording change and the test comment
- `Bash` Create the remaining three commits and verify

</details>

### Claude Code · 18:45

Зробив чотири коміти, файли додавав явно за шляхами:

- `9ec3520` fix(i18n): «Похмуро» для коду 3. З `uk.ts` у коміт пішов лише цей рядок, я відокремив його патчем.
- `3784393` feat(search): пошук міста з затримкою перед запитом, скасуванням старих запитів і розрізненням однакових назв, 21 файл.
- `0f56224` docs: правила для пошуку, помилок і форм числа в CLAUDE.md, статус у README.
- `7bb2d66` docs(troubleshooting): нове спостереження про збій Vitest.

Поза комітами лишився тільки ваш `ai-sessions/01-03-plan-scaffold-api.md`. Нічого не пушив.

Наступний етап 6: погода зараз і прогноз на 7 днів, а обране місто переїде зі стану компонента в URL. На цьому етапі з'являться SVG-іконки погоди, їх робитиму зі скілом ui-ux-pro-max.

### Я · 18:48

> Я прогнав фікстуру geocoding-kyiv.json. З 10 результатів 4 — не міста: «Київський район» у Харківській, Донецькій і Полтавській областях і «Київський квартал». У GeoNames вони мають код PPLX (частина населеного пункту). На мобільному екрані це половина списку, а завдання каже «пошук  не фільтруй, а став райони в кінець. 
>
> Список блимає під час друку. Кожне нове слово пошуку — це новий ключ запиту, і поки відповідь не прийшла, query.data стає undefined. Старий список зникає, з'являється «Шукаю…», потім новий список. На телефоні це виглядає як мерехтіння. Виправляється одним параметром: placeholderData: keepPreviousData у useCitySearch. Плюс isPlaceholderData, щоб на час завантаження приглушити старий список.
>
> Текст помилки для 400 і parse. Повідомлення «Спробуйте ще раз» для помилок, які повтор не виправить. Кнопка «Повторити» потрібна за вимогою, тож лишай її. Але тут чесніше щось на кшталт «Не вдалося обробити відповідь сервісу». Дрібниця, можна в README як обмеження.

### Claude Code · 18:48

Беру всі три зауваження. Спершу дивлюся тип `City` і місця, де він створюється:

<details><summary>Дії агента (2)</summary>

- `Bash` Inspect City type and places constructing cities
- `Bash` Add featureCode to City and parse it

</details>

Тепер правило сортування в `domain/cities.ts`:

<details><summary>Дії агента (2)</summary>

- `Bash` Add rankCities with tests on the real fixture
- `Bash` Add featureCode to test base city

</details>

Тепер `useCitySearch`: ранжування через `select` і збереження попереднього списку на час нового запиту:

<details><summary>Дії агента (3)</summary>

- `Bash` Keep previous results dimmed while loading and rank cities
- `Read` src/features/search/CitySearch.tsx
- `Bash` Apply stale-results edits to CitySearch, CSS and tokens

</details>

Тепер текст помилки для HTTP 400 і невідомого формату відповіді:

<details><summary>Дії агента (2)</summary>

- `Bash` Add honest bad-response error text and README limitation
- `Bash` Add UI tests for ranking and no-flicker, run all checks

</details>

Перевірка проходить. Тепер мутації для нових правок:

<details><summary>Дії агента (1)</summary>

- `Bash` Mutation-check the new search behavior

</details>

Скрипт мутацій зламався на екрануванні `\n`. Пишу його окремим файлом без вкладених лапок:

<details><summary>Дії агента (1)</summary>

- `Bash` Run mutation checks for ranking, no-flicker and error text

</details>

Тести ловлять усі 7 мутацій, файли після перевірки відновлено. Доповнюю правило пошуку в CLAUDE.md:

<details><summary>Дії агента (1)</summary>

- `Bash` Extend the search rule in CLAUDE.md

</details>

Виправив усі три зауваження. Повна перевірка пройшла за кодами виходу: 729 тестів, 3 пропущені навмисно. Усі 7 мутацій тести ловлять. Нічого не закомічено.

**1. Райони в кінці списку, без фільтрації.**
- **Тип міста.** Додав у `City` поле `featureCode` з геокодера.
- **Сортування.** Нова функція `rankCities` у `domain/cities.ts` ставить місця першими, а частини міст (`PPLX`) у кінець. Порядок усередині кожної групи зберігається таким, як дав геокодер.
- **Тест на реальній відповіді.** Як тест узяв англомовний «Kyiv», а не фікстуру «Київ». У відповіді на «Київ» райони й так стоять у кінці, тож на ній тест нічого б не перевіряв. В англомовній відповіді райони стоять на позиціях 2, 4 і 6.
- **Перевірка мутаціями.** Тест падає і коли райони відфільтровано, і коли вони йдуть першими.

**2. Список більше не блимає.**
- **Попередній список.** У `useCitySearch` додав `placeholderData: keepPreviousData`. Поки вантажиться новий запит, старий список лишається на екрані приглушеним, з `aria-busy="true"`, а статус показує «Шукаю…».
- **Що перевіряють тести.** Тест бере елемент списку до нового запиту і після, і це той самий елемент, тобто список не прибирався з екрана.
- **Що знайшов під час правки.** З `keepPreviousData` «Нічого не знайдено за запитом «zzzzqq»» лишалося б на екрані під час пошуку «Київ». Тепер на час завантаження цей блок ховається, на це теж є тест.

**3. Чесний текст для помилок, які повтор не виправить.**
- **Новий текст.** HTTP 4xx (крім 429) і дані в неочікуваному форматі тепер показують: «Не вдалося обробити відповідь сервісу погоди. Якщо повтор не допоможе, спробуйте пізніше.» Кнопка «Повторити» лишилася.
- **README.** Додав це в розділ «Обмеження».

Пропоную два коміти:
1. `fix(search): keep previous results while loading; districts go last`:
   - src/api/types.ts, src/api/geocoding.ts, src/api/geocoding.test.ts;
   - src/domain/cities.ts, src/domain/cities.test.ts;
   - src/features/search/: CitySearch.tsx, CitySearch.module.css, CitySearch.test.tsx, useCitySearch.ts, cityLabel.test.ts;
   - src/styles/tokens.css і CLAUDE.md.
2. `fix(errors): honest text for errors a retry will not fix`: src/i18n/errors.ts, src/i18n/errors.test.ts, src/i18n/uk.ts, README.md.

Зробити ці два коміти?

### Я · 18:52

> так

<details><summary>Дії агента (1)</summary>

- `Bash` Create the two approved commits

</details>

### Claude Code · 18:52

Зробив обидва коміти:
- `704f4cd` fix(search): keep previous results while loading; districts go last
- `2fc091f` fix(errors): honest text for errors a retry will not fix

Поза комітами лишився тільки ваш `ai-sessions/01-03-plan-scaffold-api.md`. Нічого не пушив.

Наступний етап 6: погода зараз і прогноз на 7 днів, обране місто в URL. На ньому з'являться SVG-іконки погоди, їх робитиму зі скілом ui-ux-pro-max.
