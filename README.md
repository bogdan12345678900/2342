# Musicbox — музыкальный плеер на Django + Jamendo

Стриминг бесплатной музыки через Jamendo API: поиск, жанры, плеер (перемотка, громкость,
shuffle, repeat, пробел = пауза, управление с клавиатуры/уведомлений ОС), регистрация и избранное.

## Запуск
1. Получите бесплатный `client_id`: https://devportal.jamendo.com (создайте приложение).
2. Установка и старт:
```bash
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
export JAMENDO_CLIENT_ID=ваш_id                      # Windows (cmd): set JAMENDO_CLIENT_ID=ваш_id
python manage.py makemigrations player
python manage.py migrate
python manage.py runserver
```
Откройте http://127.0.0.1:8000

## Структура
- `player/jamendo.py` — клиент API (client_id скрыт на сервере, ответы кэшируются на 5 мин)
- `player/views.py` — страницы и JSON-API (`/api/tracks/`, `/api/favorites/`)
- `player/models.py` — модель `Favorite`
- `static/js/app.js` — плеер без перезагрузки страницы
- `templates/` — шаблоны, `static/css/style.css` — оформление

## Идеи для развития
Плейлисты, страница исполнителя, пагинация очереди, тесты (`TestCase` + mock для `requests`).
Музыка Jamendo — по лицензиям Creative Commons; для некоммерческого учебного проекта подходит.
