# Налаштування сервера

Одноразове налаштування Ubuntu-сервера для «Погоди». На сервері вже працює nginx з іншим сайтом на 80/443 (з HTTPS). Погода додається поруч як окремий віртуальний хост: свій `server_name`, свій файл у `sites-available`, свій сертифікат. Наявний сайт, його конфіги, сертифікати й хуки certbot не змінюються. Чому саме так, описано в [PLAN.md](PLAN.md), розділ 6.

Позначення в командах:

- `<домен>` — публічний домен погоди, `weathertest.duckdns.org` (він же `server_name` у `deploy/nginx/weather.conf` і `weather-bootstrap.conf`). Якщо домен зміниться, його треба замінити в усіх місцях обох файлів, закомітити й запушити до розділу 4. Запобіжник: `update-nginx-conf.sh` не ставить конфіг, у якому замість домену стоїть заглушка `weather.example.invalid`, а повний конфіг із нею не пройде `nginx -t` (сертифіката для неї немає);
- `<інший-домен>` — домен наявного сайту;
- `<репозиторій>` — HTTPS-адреса цього репозиторію на GitHub.

IP-адреси сервера, адреси локальної мережі й токени DDNS сюди не пишуться: вони не потрапляють у репозиторій.

Правило на весь документ: **перед кожним `systemctl reload nginx` — `nginx -t`**. Він перевіряє весь конфіг, разом із чужим сайтом. Якщо `nginx -t` не пройшов, nginx не перезавантажується і далі працює на старому конфігу: обидва сайти живі.

## 1. Подивитися, що вже є

Тут нічого не змінюється, лише читається й записується для порівняння.

```bash
nginx -v
ls -l /etc/nginx/sites-enabled/
sudo nginx -T 2>/dev/null | grep -nE 'server_name|listen|default_server|http2'
```

Записати:

- **Чи є `default_server`** для кожної з чотирьох адрес: `80`, `[::]:80`, `443`, `[::]:443`. Наш конфіг його не ставить. Якщо для якоїсь адреси його немає, default server — перший `server` з таким `listen` у порядку читання (файли `sites-enabled/*` читаються за алфавітом). Тоді назва нашого файлу (`weather.conf`) має йти після файлу наявного сайту, інакше запити з невідомим `Host` почне отримувати погода.
- **Чи слухає наявний сайт IPv6** (`listen [::]:…`). Якщо ні, наш `server` буде єдиним, а отже й default, на `[::]:80` і `[::]:443`: запит на голу IPv6-адресу відкриє погоду. Це прийнятно, бо `AAAA` є лише в нашого домену, але це має бути свідомий вибір.
- **HTTP/2.** Якщо версія nginx нижча за 1.25.1 (Ubuntu 24.04 має 1.24), `http2` — параметр `listen` і діє на весь порт, тобто на обидва сайти. Наш `listen 443` має повторювати вибір наявного сайту: є `http2` у нього — є й у нас, немає — немає. З 1.25.1 є окрема директива `http2 on;` для одного сервера.
- **Параметри сокета** (`ipv6only`, `reuseport`, `backlog`) у нас не повторюються: для однієї адреси:порту їх можна задати лише один раз.

Знімок поведінки «до» (зберегти вивід, наприкінці порівняти):

```bash
# Невідомий Host і голі адреси: хто відповідає зараз.
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: nonexistent.invalid' http://127.0.0.1/
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: nonexistent.invalid' 'http://[::1]/'
curl -sk -o /dev/null -w '%{http_code}\n' --resolve nonexistent.invalid:443:127.0.0.1 https://nonexistent.invalid/
# Наявний сайт.
curl -sI http://<інший-домен>/ | head -1
curl -sI https://<інший-домен>/ | head -1
```

Резервна копія конфігу nginx на випадок, якщо щось піде не так:

```bash
sudo cp -a /etc/nginx "/root/nginx-backup-$(date +%F)"
```

## 2. Користувач, теки, Node

```bash
sudo adduser --disabled-password --gecos '' deploy
sudo mkdir -p /opt/weather /var/www/weather/releases /var/www/letsencrypt
sudo chown deploy:deploy /opt/weather /var/www/weather /var/www/weather/releases
sudo -u deploy git clone <репозиторій> /opt/weather
```

`/var/www/letsencrypt` належить root: туди пише лише certbot. Наявний сайт може мати власну теку для ACME, вона не змінюється.

Node 24 LTS (версія з `.nvmrc`): або NodeSource для всієї системи, або nvm для користувача `deploy`. Перевірка: `sudo -iu deploy node -v`.

`unattended-upgrades` має бути ввімкнений (`systemctl status unattended-upgrades`): сервер стоїть в інтернеті.

## 3. DNS, IPv6 і фаєрвол

- Запис `A` для `<домен>` → публічна IPv4. Якщо IP динамічна — DDNS (cron), токен лише на сервері.
- Запис `AAAA` — **лише якщо IPv6 доходить до сервера ззовні**:
  - адреса стабільна: `ip -6 addr show scope global` — береться адреса без позначки `temporary`; якщо префікс провайдера змінюється, `AAAA` теж оновлює DDNS;
  - роутер пропускає вхідні TCP 80/443 на цю IPv6-адресу (NAT для IPv6 немає, це окреме правило фаєрволу роутера);
  - `ufw` працює й для IPv6: `IPV6=yes` у `/etc/default/ufw`, у `sudo ufw status` правила 80/443 є і з позначкою `(v6)`.

  Неробочий `AAAA` гірший, ніж його відсутність: Let's Encrypt перевіряє домен спершу по IPv6, і видача сертифіката впаде.

- 80/443 у `ufw` і на роутері (IPv4) уже відкриті для наявного сайту, нічого не змінюється. SSH (22) — лише з локальної мережі, назовні не пробрасується.

## 4. Перший сертифікат

Повний конфіг посилається на файли сертифіката, яких ще немає, тож з ним `nginx -t` не пройде. Тому спершу тимчасовий конфіг лише на 80.

### 4.1. Хук оновлення сертифіката

```bash
sudo install -o root -g root -m 755 /opt/weather/deploy/certbot/reload-nginx.sh /usr/local/sbin/weather-reload-nginx
```

Хук виконується від root, тому запускається копія, що належить root, а не файл із `/opt/weather` (його може змінити `deploy`). Після зміни `deploy/certbot/reload-nginx.sh` цю команду треба повторити.

### 4.2. Тимчасовий конфіг (лише 80)

`deploy/nginx/weather-bootstrap.conf`: `server_name <домен>`, `listen 80` і `listen [::]:80` без `default_server`, `/.well-known/acme-challenge/` з `/var/www/letsencrypt`, усе інше `404`.

```bash
sudo install -m 644 /opt/weather/deploy/nginx/weather-bootstrap.conf /etc/nginx/sites-available/weather.conf
sudo ln -s /etc/nginx/sites-available/weather.conf /etc/nginx/sites-enabled/weather.conf
sudo nginx -t && sudo systemctl reload nginx
```

Якщо `nginx -t` не пройшов: `sudo rm /etc/nginx/sites-enabled/weather.conf`. nginx не перезавантажувався, наявний сайт не зачеплено.

Перевірити, що challenge доходить, **ззовні** (мобільний інтернет, не домашня мережа: з неї запит на власну публічну адресу роутер може не пропустити):

```bash
# на сервері
sudo mkdir -p /var/www/letsencrypt/.well-known/acme-challenge
echo ok | sudo tee /var/www/letsencrypt/.well-known/acme-challenge/ping

# ззовні
curl -4 http://<домен>/.well-known/acme-challenge/ping   # ok
curl -6 http://<домен>/.well-known/acme-challenge/ping   # ok, якщо є AAAA

# на сервері
sudo rm /var/www/letsencrypt/.well-known/acme-challenge/ping
```

І одразу знімок з розділу 1: наявний сайт і невідомий `Host` відповідають так само, як до цього.

### 4.3. certbot

Спершу пробний прогін на тестовому сервері Let's Encrypt (без ризику впертися в ліміти), потім справжній:

```bash
sudo certbot certonly --webroot -w /var/www/letsencrypt -d <домен> --dry-run
sudo certbot certonly --webroot -w /var/www/letsencrypt -d <домен> \
  --deploy-hook /usr/local/sbin/weather-reload-nginx
```

Лише `certonly --webroot`: режим `--nginx` переписав би конфіги nginx (і наш, і, можливо, чужий).

`--deploy-hook` зберігається лише в `/etc/letsencrypt/renewal/<домен>.conf`, тобто діє тільки на наш сертифікат. Загальна тека `/etc/letsencrypt/renewal-hooks/deploy/` не використовується: хук звідти виконувався б і для сертифікатів наявного сайту. Перевірка:

```bash
sudo grep -nE 'authenticator|webroot|renew_hook' /etc/letsencrypt/renewal/<домен>.conf
```

### 4.4. Повний конфіг

```bash
sudo install -m 644 /opt/weather/deploy/nginx/weather.conf /etc/nginx/sites-available/weather.conf
sudo nginx -t && sudo systemctl reload nginx
```

Якщо `nginx -t` не пройшов, повернути тимчасовий конфіг (nginx не перезавантажувався й працює на ньому):

```bash
sudo install -m 644 /opt/weather/deploy/nginx/weather-bootstrap.conf /etc/nginx/sites-available/weather.conf
```

Далі конфіг оновлює `scripts/update-nginx-conf.sh` від користувача `deploy` (з тим самим `nginx -t` перед `reload` і відкатом), після налаштування прав у розділі 5.

## 5. Права для конфігу nginx

```bash
sudo visudo -f /etc/sudoers.d/weather   # вміст — з deploy/sudoers.example
sudo -l -U deploy                        # лише nginx -t, reload nginx і два install нашого конфігу
```

Ці права потрібні лише `scripts/update-nginx-conf.sh`, який запускається вручну. Деплой (і за таймером, і вручну) працює без sudo.

Вхід для ручних команд — SSH-ключ у `~deploy/.ssh/authorized_keys`, з локальної мережі.

## 6. Автодеплой: systemd-таймер

Сервер сам раз на 5 хвилин перевіряє `main` на GitHub і, якщо там новий коміт, запускає `scripts/deploy.sh` (тести, збірка, перемикання релізу). Чому так і чим це обмежено — [PLAN.md](PLAN.md), розділ 6.

### 6.1. Перший деплой вручну

Перш ніж вмикати таймер, один деплой руками, щоб побачити весь вивід:

```bash
sudo -iu deploy /opt/weather/scripts/deploy.sh
ls -l /var/www/weather/current      # -> releases/<sha>
```

### 6.2. Доступ до репозиторію

З таймером між пушем і продакшном немає людини: хто може запушити в `main`, той за кілька хвилин виконує код на сервері від імені `deploy`. Pull request-и не обов'язкові (розробник один, затверджувати нікому), тому:

- на GitHub-акаунті власника увімкнена двофакторна автентифікація: вона захищає від вкраденого пароля;
- зламаний коміт зупиняють перевірки на сервері: `deploy.sh` сам проганяє lint, typecheck, тести й збірку і без них реліз не перемикає.

### 6.3. Встановлення юнітів

Копіями, що належать root, а не посиланнями в `/opt/weather`: ту теку може змінювати `deploy`, а юніт, який він міг би редагувати, міг би й запуститися від root.

```bash
sudo install -o root -g root -m 644 /opt/weather/deploy/systemd/weather-deploy.service /etc/systemd/system/
sudo install -o root -g root -m 644 /opt/weather/deploy/systemd/weather-deploy.timer /etc/systemd/system/
sudo systemd-analyze verify /etc/systemd/system/weather-deploy.service /etc/systemd/system/weather-deploy.timer
sudo systemctl daemon-reload
sudo systemctl start weather-deploy.service   # один прогін через systemd, з його обмеженнями
journalctl -u weather-deploy -n 50 --no-pager # нічого нового: має завершитися тихо
sudo systemctl enable --now weather-deploy.timer
systemctl list-timers weather-deploy.timer    # коли наступна перевірка
```

Пробний запуск через `systemctl start` потрібен, бо сервіс працює в пісочниці (`ProtectSystem=strict`, писати можна лише в `/opt/weather`, `/var/www/weather` і `/home/deploy`). Якщо Node стоїть не там (наприклад, nvm в іншому home), запуск упаде саме тут, а не через 5 хвилин у фоні.

Після зміни файлів у `deploy/systemd/` ці команди (`install`, `daemon-reload`) треба повторити: таймер сам юніти не оновлює.

### 6.4. Щоденна робота

```bash
journalctl -u weather-deploy -f                         # хід деплою наживо
ls /var/www/weather/state/skip/                          # коміти, які таймер пропускає, і чому
sudo -iu deploy /opt/weather/scripts/rollback.sh         # повернути попередній реліз
sudo -iu deploy /opt/weather/scripts/deploy.sh --force   # задеплоїти main попри позначку «пропустити»
sudo systemctl stop weather-deploy.timer                # призупинити автодеплой
```

Коміт, на якому впали тести чи збірка, позначається в `state/skip/` і більше не збирається: продакшн лишається на попередньому релізі, доки не прийде наступний коміт. Так само позначається реліз, з якого відкотилися, інакше таймер повернув би його за 5 хвилин.

Якщо `deploy/nginx/weather.conf` змінився, деплой пише в журнал підказку, а сам конфіг ставиться вручну: `sudo -iu deploy /opt/weather/scripts/update-nginx-conf.sh`.

## 7. Перевірка

Ззовні (мобільний інтернет):

```bash
curl -4 -sI http://<домен>/ | head -1      # 301 на https
curl -6 -sI http://<домен>/ | head -1      # 301, якщо є AAAA
curl -4 -sI https://<домен>/               # 200, CSP, HSTS, X-Content-Type-Options
curl -6 -sI https://<домен>/ | head -1
```

TLS: частину параметрів nginx бере з default server порту, тож протоколи перевіряються ззовні, а не за конфігом:

```bash
openssl s_client -connect <домен>:443 -servername <домен> -tls1_1 </dev/null   # має не з'єднатися
openssl s_client -connect <домен>:443 -servername <домен> -tls1_2 </dev/null   # має з'єднатися
```

Якщо TLS 1.1 проходить, його дозволяє default server порту, тобто конфіг наявного сайту. Наш конфіг цього не змінить, а чужий ми не чіпаємо: це питання до власника наявного сайту.

На сервері:

```bash
sudo certbot renew --dry-run --cert-name <домен>
```

Наявний сайт і невідомий `Host`: повторити знімок з розділу 1 — вивід має збігатися з тим, що був до встановлення. Окремо відкрити наявний сайт у браузері по HTTPS.

Автодеплой: порожній коміт у `main` за кілька хвилин має стати живим релізом:

```bash
journalctl -u weather-deploy --since '-15 min' --no-pager
readlink /var/www/weather/current
```

Повний перелік перевірок перед здачею — [PLAN.md](PLAN.md), розділ 8.

## 8. Як усе прибрати

Якщо щось пішло не так, погода знімається без наслідків для наявного сайту:

```bash
sudo rm /etc/nginx/sites-enabled/weather.conf
sudo nginx -t && sudo systemctl reload nginx
```

Автодеплой: `sudo systemctl disable --now weather-deploy.timer` і `sudo rm /etc/systemd/system/weather-deploy.{service,timer}`, потім `sudo systemctl daemon-reload`.

За потреби також `sudo certbot delete --cert-name <домен>` і `sudo rm /usr/local/sbin/weather-reload-nginx`. Повна резервна копія конфігу nginx — у `/root/nginx-backup-<дата>` (розділ 1).
