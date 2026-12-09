
## Возможности

- Регистрация, авторизация и редактирование профиля.
- Создание альбомов и страниц.
- Добавление текстовых записей, фотографий и видео.
- Поиск по ключевым словам и группировка альбомов по годам.
- Интерактивная карта с метками мест и маршрутами.

## Технологии

- Frontend: React, Vite, React Router, React Leaflet, OpenStreetMap.
- Backend: Python, Django, Django REST Framework.
- Хранение данных: PostgreSQL и файловая система.

## Локальный запуск

Необходимо установить Python, Node.js (с npm) и PostgreSQL. Создайте базу данных `remember` в PostgreSQL.

### Backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

В файле `.env` укажите параметры подключения к PostgreSQL и задайте `SECRET_KEY`. Не добавляйте `.env` в репозиторий.

```powershell
python manage.py migrate
python manage.py runserver
```

### Frontend

В отдельном терминале из корня проекта:

```powershell
cd frontend
npm ci
npm run dev
```

Откройте http://localhost:5173. Серверная часть доступна по адресу http://127.0.0.1:8000.

## Проверка

В каталоге `backend` (с активированным виртуальным окружением): `python -m pytest`.

В каталоге `frontend`: `npm run lint` и `npm run build`.

Текущая конфигурация предназначена для локальной разработки и тестирования.
