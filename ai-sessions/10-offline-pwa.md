# Етап 10. Офлайн між відвідуваннями і PWA

Експорт сесії Claude Code (VS Code). Час — київський. Міркування агента й виводи команд пропущені; дії агента згорнуті.

### Я · 22:39

> давай перейдемо до наступного етапу

<details><summary>Дії агента (6)</summary>

- `Bash` Find stage 10 plan and app state
- `Bash` Read offline sections of the plan
- `Bash` Read query client, config, entry, vite config
- `Bash` Read App and WeatherPanel
- `Bash` Check package versions and peers
- `Bash` Check persister deprecation and PWA plugin deps

</details>

### Claude Code · 22:39

Готую етап 10 (офлайн: persister + PWA). Звіряю з документацією, який persister TanStack зараз рекомендований.

<details><summary>Дії агента (2)</summary>

- `Agent` Check TanStack persister docs
- `Bash` Read storage, forecast hook, ErrorState

</details>

Встановлюю пакети: persister для TanStack Query і `vite-plugin-pwa` (у плані їх уже обрано).

<details><summary>Дії агента (8)</summary>

- `Bash` Install persister and PWA plugin packages
- `Bash` Check audit and persister source
- `Bash` Read throttle impl and PWA react typings
- `Bash` Inspect time helpers and forecast texts
- `Write` src/storage/queryCache.ts
- `Edit` src/storage/queryCache.ts
- `Bash` Add cache key and max age to config
- `Write` src/app/persister.ts

</details>

Тепер `gcTime` у query client і підключення в `App`.

<details><summary>Дії агента (3)</summary>

- `Bash` Wire gcTime and persist provider into App
- `Bash` Read notice styles and CurrentWeather head
- `Bash` Add offline texts to uk.ts

</details>

Компонент позначки й необов'язковий текст для `ErrorState`.

<details><summary>Дії агента (4)</summary>

- `Write` src/ui/DataFreshness.tsx
- `Write` src/ui/DataFreshness.module.css
- `Bash` Let ErrorState take a custom message
- `Bash` Hide past days, add freshness note and outdated state

</details>

Типи сходяться. Проганяю тести.

<details><summary>Дії агента (3)</summary>

- `Bash` Run tests in UTC zone
- `Bash` Read failing Auckland test
- `Edit` src/features/weather/WeatherPanel.test.tsx

</details>

Тепер тести. Дивлюся, як влаштовані наявні тести `App` в офлайні.

<details><summary>Дії агента (2)</summary>

- `Bash` Read offline test setup and helpers
- `Bash` Extract forecast query key helper

</details>

Пишу тести: сховище, persister і збережений прогноз у застосунку.

<details><summary>Дії агента (7)</summary>

- `Write` src/storage/queryCache.test.ts
- `Bash` Find default settings and persist API
- `Write` tests/helpers/savedForecast.ts
- `Write` src/app/persister.test.ts
- `Write` src/app/SavedForecast.test.tsx
- `Edit` src/app/SavedForecast.test.tsx
- `Bash` Run app and storage tests

</details>

Нові тести одразу пройшли. Перевіряю, що вони справді ловлять помилки: по черзі ламаю реалізацію.

<details><summary>Дії агента (1)</summary>

- `Bash` Mutation-test the new offline code

</details>

Усі 12 навмисних поломок тести впіймали. Проганяю повну перевірку першої частини.

<details><summary>Дії агента (11)</summary>

- `Bash` Format, lint and typecheck
- `Bash` Read favicon and theme colors
- `Bash` Read sky colors and Layout brand
- `Bash` Write app icon SVG and locate Chrome
- `Bash` Render icon PNGs with headless Chrome
- `Read` public/icons/icon-512.png
- `Bash` Read tsconfigs and app texts
- `Bash` Read OfflineBanner implementation
- `Bash` Add PWA texts and update interval
- `Bash` Add VitePWA plugin to vite config
- `Bash` Add PWA types and apple touch icon

</details>

Тепер сам компонент підказки.

<details><summary>Дії агента (3)</summary>

- `Write` src/app/UpdatePrompt.tsx
- `Write` src/app/UpdatePrompt.module.css
- `Bash` Mount UpdatePrompt and run App tests

</details>

Віртуальний модуль плагіна у Vitest не працює. У тестах підставлю замість нього заглушку через `test.alias`.

<details><summary>Дії агента (1)</summary>

- `Bash` Alias PWA virtual module in tests

</details>

Тест для `UpdatePrompt`.

<details><summary>Дії агента (3)</summary>

- `Write` src/app/UpdatePrompt.test.tsx
- `Bash` Run UpdatePrompt tests
- `Bash` Mutation-test UpdatePrompt

</details>

Тести ловлять поломки. Збираю продакшн і дивлюся, що потрапило в service worker і manifest.

<details><summary>Дії агента (1)</summary>

- `Bash` Build and inspect SW and manifest

</details>

Мій скрипт рендеру поклав профіль Chrome у `public/profile-icons`, і той потрапив у precache. Видаляю його й перезбираю.

<details><summary>Дії агента (1)</summary>

- `Bash` Remove stray profile and rebuild

</details>

Дублі в precache дає `includeAssets`: ці файли вже покриває `globPatterns`. Прибираю його.

<details><summary>Дії агента (11)</summary>

- `Bash` Drop duplicate includeAssets and rebuild
- `Bash` Disable manifest icon duplication and rebuild
- `Bash` Check offline reload in headless Chrome
- `Read` C:/Users/<user>/AppData/Local/Temp/claude/s/033846959519/scratchpad/offline10/offline-reload.png
- `Bash` Check update prompt after a new build
- `Bash` Recheck update with a controlled tab
- `Bash` Enable clientsClaim and recheck first visit
- `Bash` Read plugin register client code
- `Bash` Reload on controllerchange, recheck both cases
- `Bash` Recheck offline and find README offline parts
- `Bash` Read README

</details>

Оновлюю README: офлайн-режим, його обмеження й те, що ще не зроблено.

<details><summary>Дії агента (1)</summary>

- `Bash` Update README for offline mode

</details>

Тепер CLAUDE.md: правила збереженого кешу й service worker, які легко порушити.

<details><summary>Дії агента (2)</summary>

- `Bash` Document offline rules in CLAUDE.md
- `Bash` Check CI steps and ignore files

</details>

Проганяю повну перевірку, як у CI.

<details><summary>Дії агента (2)</summary>

- `Bash` Run full CI checks
- `Bash` Inspect Auckland test failure

</details>

Хелпер `dayRows` у тесті шукає заголовок «Прогноз на 7 днів», а днів тепер 6. Дивлюся хелпер.

<details><summary>Дії агента (2)</summary>

- `Bash` Read dayRows helper and stub
- `Bash` Fix test helper and stub, rerun checks

</details>

Усі перевірки проходять: format, lint, typecheck, 1521 тест, build. Зупиняю сервер перегляду й дивлюся стан робочої теки.

<details><summary>Дії агента (1)</summary>

- `PowerShell` Stop preview server and show status

</details>

Етап 10 готовий, але ще не закомічений. Format, lint, typecheck, тести (1521 пройшли, 3 пропущено) і build проходять. Офлайн і оновлення версії я перевірив у Chrome на продакшн-збірці (`vite preview`).

**Що працює**
- **Офлайн.** Перезавантажив сторінку з вимкненою мережею: застосунок відкрився, показав збережений прогноз Києва (7 днів), банер і «Станом на …». Місто, яке ще не відкривали, офлайн дає зрозумілу помилку з «Повторити», а не порожній екран.
- **Збережений прогноз.** Прогнози лежать у `localStorage` до 7 днів, пошук не зберігається. Застарілі дані позначені «Дані станом на 4 грудня, 21:30». Якщо «Зараз» не сьогоднішнє, в ньому є дата.
- **Минулі дні.** Дні, які в місті вже минули, не показуються. Прогноз, збережений учора, починається з «Сьогодні». Якщо всі дні минули, застосунок пише «Збережений прогноз застарів» і пропонує «Повторити».
- **Нова версія.** Після нового деплою відкрита вкладка показує «Доступна нова версія застосунку» з кнопками «Оновити» і «Пізніше». Сама сторінка не перезавантажується. Вкладка, відкрита довго, перевіряє наявність нової версії щогодини.
- **Іконки застосунку.** Сонце з хмарою на градієнті ясного неба, у PNG 192, 512 і 180 для iOS. Малюнок вписаний у безпечну зону, тож годиться й для круглих іконок Android.

**Що я виправив під час перевірки**
- Без змін кнопка «Оновити» на найпершому відвідуванні нічого б не робила: бібліотека перезавантажує лише сторінку, яка вже була під service worker. Тепер сторінка перезавантажується й тоді. Обидва випадки перевірив у Chrome.
- Під час завантаження нових одиниць «станом на» показало б 1 січня 1970 року. Тепер кожна відповідь несе свій час отримання.
- Один старий тест вимагав показувати день, що вже минув, як «Пʼятниця». За планом такий день тепер ховається, тож тест я оновив.

Нові тести я перевірив навмисними поломками коду, по одній за раз: усі 15 вони впіймали. CLAUDE.md і README оновлено, зокрема описано обмеження офлайн-режиму.

**Нові залежності** (усі передбачені планом):
- `@tanstack/react-query-persist-client` і `@tanstack/query-async-storage-persister` зберігають прогнози між відвідуваннями. Обрав async-варіант: синхронний TanStack оголосив застарілим і радить замінити саме ним.
- `vite-plugin-pwa` створює service worker і manifest.

**Дві речі варто знати**
- `npm audit` показує 4 вразливості середнього рівня в `glob` і `minimatch` усередині `workbox-build`. Цей пакет працює лише під час збірки і в браузер не потрапляє. `npm audit fix --force` відкотив би плагін до 1.1.0, тож я нічого не міняв.
- Помилки CSP у консолі перевірю на етапі 11: CSP задається в nginx, а `vite preview` його не має.

Я пропоную розбити зміни на два коміти: `feat(offline)` (збережені прогнози, позначка «станом на», минулі дні) і `feat(pwa)` (service worker, manifest, іконки, підказка про оновлення). Файл `ai-sessions/` у них не піде.

Закомітити етап 10 цими двома комітами?

### Я · 22:57

> так

### Claude Code · 22:57

Розбиваю зміни на два коміти. Спершу зберігаю кінцевий стан, потім збираю проміжний, лише з офлайн-збереженням.

<details><summary>Дії агента (2)</summary>

- `Bash` Back up the final stage 10 state
- `Bash` Back up with local tar paths

</details>

Резервна копія є (35 файлів). Прибираю з робочої теки частину PWA.

<details><summary>Дії агента (1)</summary>

- `Bash` Build the offline-only intermediate state

</details>

Проміжний стан зібраний. Перевіряю CLAUDE.md і проганяю повну перевірку для нього.

<details><summary>Дії агента (1)</summary>

- `Bash` Verify intermediate state passes all checks

</details>

Проміжний стан проходить усі перевірки. Роблю перший коміт, файли додаю явно за шляхами.

<details><summary>Дії агента (1)</summary>

- `Bash` Commit the offline persistence step

</details>

Повертаю кінцевий стан і перевіряю другий коміт.

<details><summary>Дії агента (2)</summary>

- `Bash` Restore final state and run all checks
- `Bash` Commit the PWA step

</details>

Етап 10 закомічено двома комітами в `main`, нічого не запушено:

- **`4d3044e` feat(offline):** прогнози зберігаються між відвідуваннями, минулі дні приховано. Сюди ж увійшли позначка «Дані станом на …» і стан «Збережений прогноз застарів».
- **`94b5623` feat(pwa):** service worker для роботи офлайн, manifest з іконками й підказка «Доступна нова версія».

Обидва коміти окремо проходять повну перевірку, як у CI. Після першого коміту пройшли 1505 тестів, після другого 1521. Файл `ai-sessions/01-03-plan-scaffold-api.md` у коміти не потрапив і лишається неархівованим.

Наступний етап 11 — деплой на сервер.
