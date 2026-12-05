# Troubleshooting

Відомі проблеми локальної розробки та як їх обійти.

## Vitest: усі файли падають з «failed to find the current suite»

**Симптом.** `npm test` падає на **всіх** файлах одразу з повідомленнями `Vitest failed to find the current suite` (вказує на `afterEach` у `tests/setup.ts`) і `Tests no tests`. Окремих провалених перевірок немає.

**Причина.** Регістр літери диска в робочій теці на Windows. Запуск з `d:weather-app` падає завжди, з `D:weather-app` завжди проходить, без жодних змін у файлах. Імовірно, `vitest` тоді завантажується двічі, під двома шляхами, і `tests/setup.ts` звертається до екземпляра без поточного набору тестів.

Мала літера з'являється, коли VS Code відкрито як `d:…` або в Git Bash виконано `cd /d/…`. PowerShell і `cd /D/…` дають велику. Тому збій здавався випадковим і «з'являвся після нових тестових файлів»: насправді змінювався лише термінал. Видалення `node_modules/.vitest-cache` і запуск окремих файлів, які раніше нібито допомагали, просто збігалися з перемиканням терміналу.

**Як обійти.** Запускати з великою літерою диска: у Git Bash `cd /D/weather-app`, у PowerShell `Set-Location D:weather-app`. Перевірити: `node -e "console.log(process.cwd())"` має показати `D:weather-app`. На Linux (CI, сервер) проблеми немає.

**Що не допомогло.** `root` у `vite.config.ts` через `import.meta.url`; вимкнення `fsModuleCache`; видалення `node_modules/.vite`, `.vite-temp` і `.vitest-cache`.

**Як відрізнити від справжньої помилки.** Якщо падає хоча б один конкретний тест, а не всі файли одразу, це справжня помилка, а не цей збій.

## Git Bash на Windows: кирилиця й TZ

- `curl` у Git Bash псує кирилицю в параметрах запиту (Open-Meteo відповідає HTTP 400 на «Київ»). Запити для фікстур роби через Node: `fetch` + `URLSearchParams`.
- `TZ=… node script.mjs` у Git Bash не передає таймзону в Node. Встанови `process.env.TZ` у самому скрипті до першого використання дат.

## Скрипти деплою: перевірка на Windows

`scripts/deploy.sh`, `rollback.sh` і `update-nginx-conf.sh` пишуться для Ubuntu, але їх можна прогнати й у Git Bash на фейковому репозиторії: шляхи задаються змінними `WEATHER_REPO`, `WEATHER_WWW`, `WEATHER_KEEP_RELEASES`, `WEATHER_INSTALLED_NGINX_CONF`. Обмеження Git Bash:

- **Немає `flock`.** Для прогону підійде заглушка в `PATH`, що повертає 0 (замок тоді не перевіряється).
- **Символьні посилання.** Без режиму розробника Windows `ln -s` не створює посилання (`Operation not permitted` з `MSYS=winsymlinks:nativestrict`), а режими за замовчуванням і `winsymlinks:lnk` роблять копію або ярлик, які `readlink` не читає. Для перевірки логіки підходять заглушки `ln` (`-sfn ЦІЛЬ ПОСИЛАННЯ` пише ціль у звичайний файл) і `readlink` (читає її). Атомарність перемикання так не перевіряється: лише на Linux.
- **CRLF.** Якщо `core.autocrlf=true`, фейковий репозиторій отримає скрипти з CRLF, і bash на них падає. Поклади туди такий самий `.gitattributes` (`* text=auto eol=lf`), як у проєкті.
