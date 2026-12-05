import pytest

from django.urls import reverse
from django.conf import settings
from django.contrib.sessions.models import Session

from users.models import User

from io import BytesIO

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile

# Разрешаем тестам взаимодействовать с тестовой БД
pytestmark = pytest.mark.django_db

PASSWORD = 'TestSecure#4829'


# Создание тестового пользователя
@pytest.fixture
def user():
    return User.objects.create_user(
        username='existing_user',
        email='existing@example.com',
        password=PASSWORD
    )


# Данные для регистрации
@pytest.fixture
def register_data():
    return {
        'username': 'new_user',
        'email': 'new@example.com',
        'password': PASSWORD
    }


# Получение CSRF-токена
def get_csrf_token(api_client):
    response = api_client.get(reverse('csrf'))

    assert response.status_code == 200

    return response.json()['csrfToken']


# Отправка запроса на вход
def login_user(api_client, username, password):
    token = get_csrf_token(api_client)

    return api_client.post(
        reverse('login'),
        {
            'username': username,
            'password': password
        },
        format='json',
        HTTP_X_CSRFTOKEN=token
    )


# Создание клиента с активной сессией
@pytest.fixture
def authenticated_client(api_client, user):
    response = login_user(
        api_client,
        user.username,
        PASSWORD
    )

    assert response.status_code == 200

    return api_client



# Регистрация 
# AUTH-01. Успешная регистрация
def test_registration_success(api_client, register_data):
    response = api_client.post(
        reverse('register'),
        register_data,
        format='json'
    )

    assert response.status_code == 201

    user = User.objects.get(username='new_user')

    assert user.email == register_data['email']
    assert str(user.id) == response.data['id']

    # Проверка хеширования пароля
    assert user.password != PASSWORD
    assert user.check_password(PASSWORD)

    # Пароль не возвращается клиенту
    assert 'password' not in response.data

    # Проверка прав нового пользователя
    assert not user.is_staff
    assert not user.is_superuser
    assert user.is_active
    assert user.last_login is None


# AUTH-02 - AUTH-07. Некорректная регистрация
@pytest.mark.parametrize(
    'field, value',
    [
        pytest.param(
            'username', 'existing_user',
            id='duplicate_username'
        ),
        pytest.param(
            'email', 'existing@example.com',
            id='duplicate_email'
        ),
        pytest.param(
            'email', 'invalid_email',
            id='invalid_email'
        ),
        pytest.param(
            'password', 'abc',
            id='short_password'
        ),
        pytest.param(
            'password', '8274916350',
            id='numeric_password'
        ),
        pytest.param(
            'username', '',
            id='empty_username'
        ),
    ]
)
def test_registration_invalid(
    api_client, user, register_data, field, value
):
    register_data[field] = value

    count_before = User.objects.count()

    response = api_client.post(
        reverse('register'),
        register_data,
        format='json'
    )

    assert response.status_code == 400
    assert User.objects.count() == count_before



# Вход в систему
# AUTH-08. Успешный вход
def test_login_success(api_client, user):
    response = login_user(
        api_client,
        user.username,
        PASSWORD
    )

    assert response.status_code == 200
    assert response.data['id'] == str(user.id)
    assert 'password' not in response.data

    # Проверка создания сессии
    assert settings.SESSION_COOKIE_NAME in api_client.cookies

    session_key = api_client.cookies[
        settings.SESSION_COOKIE_NAME
    ].value

    assert Session.objects.filter(
        session_key=session_key
    ).exists()

    # Проверка обновления даты последнего входа
    user.refresh_from_db()

    assert user.last_login is not None


# AUTH-09 - AUTH-10. Некорректные данные входа
@pytest.mark.parametrize(
    'username, password',
    [
        pytest.param(
            'existing_user', 'wrong_password',
            id='wrong_password'
        ),
        pytest.param(
            'unknown_user', PASSWORD,
            id='nonexistent_user'
        ),
    ]
)
def test_login_invalid(api_client, user, username, password):
    response = login_user(
        api_client,
        username,
        password
    )

    assert response.status_code == 400
    assert settings.SESSION_COOKIE_NAME not in api_client.cookies



# CSRF проверка
# AUTH-11. Получение CSRF-токена
def test_csrf_token(api_client):
    token = get_csrf_token(api_client)

    assert token
    assert settings.CSRF_COOKIE_NAME in api_client.cookies


# AUTH-12. Вход без передачи CSRF-токена
def test_login_without_csrf(api_client, user):
    get_csrf_token(api_client)

    response = api_client.post(
        reverse('login'),
        {
            'username': user.username,
            'password': PASSWORD
        },
        format='json'
    )

    assert response.status_code == 403
    assert settings.SESSION_COOKIE_NAME not in api_client.cookies



# Получение текущего пользователя
# AUTH-13. Получение данных после входа
def test_me_authenticated(authenticated_client, user):
    response = authenticated_client.get(reverse('me'))

    assert response.status_code == 200
    assert response.data['id'] == str(user.id)
    assert response.data['username'] == user.username
    assert response.data['email'] == user.email
    assert 'password' not in response.data


# AUTH-14. Получение данных без авторизации
def test_me_unauthenticated(api_client):
    response = api_client.get(reverse('me'))

    assert response.status_code == 403



# Выход из системы
# AUTH-15. Успешный выход
def test_logout_success(authenticated_client):
    session_key = authenticated_client.cookies[
        settings.SESSION_COOKIE_NAME
    ].value

    token = get_csrf_token(authenticated_client)

    response = authenticated_client.post(
        reverse('logout'),
        HTTP_X_CSRFTOKEN=token
    )

    assert response.status_code == 204

    # Проверка удаления сессии
    assert not Session.objects.filter(
        session_key=session_key
    ).exists()

    # Проверка доступа после выхода
    response = authenticated_client.get(reverse('me'))

    assert response.status_code == 403


# AUTH-16. Выход без CSRF-токена
def test_logout_without_csrf(authenticated_client):
    response = authenticated_client.post(reverse('logout'))

    assert response.status_code == 403

    # Пользователь должен остаться авторизованным
    response = authenticated_client.get(reverse('me'))

    assert response.status_code == 200



# Тестовые данные
NEW_PASSWORD = 'NewSecure#7391'


# PROFILE-01. Успешная смена пароля
def test_change_password_success(authenticated_client, user):

    token = get_csrf_token(authenticated_client)

    response = authenticated_client.post(
        reverse('change-password'),
        {
            'current_password': PASSWORD,
            'new_password': NEW_PASSWORD
        },
        format='json',
        HTTP_X_CSRFTOKEN=token
    )

    assert response.status_code == 200

    user.refresh_from_db()

    assert user.check_password(NEW_PASSWORD)
    assert not user.check_password(PASSWORD)

    # Проверка сохранения авторизации
    response = authenticated_client.get(reverse('me'))

    assert response.status_code == 200


# PROFILE-02 - PROFILE-04. Некорректная смена пароля
@pytest.mark.parametrize(
    'current_password, new_password',
    [
        ('wrong_password', NEW_PASSWORD),
        (PASSWORD, '123'),
        (PASSWORD, PASSWORD)
    ]
)
def test_change_password_invalid(
    authenticated_client,
    user,
    current_password,
    new_password
):

    token = get_csrf_token(authenticated_client)

    response = authenticated_client.post(
        reverse('change-password'),
        {
            'current_password': current_password,
            'new_password': new_password
        },
        format='json',
        HTTP_X_CSRFTOKEN=token
    )

    assert response.status_code == 400

    user.refresh_from_db()

    assert user.check_password(PASSWORD)


# Создание тестового изображения
@pytest.fixture
def avatar_file():

    buffer = BytesIO()

    Image.new(
        'RGB',
        (100, 100),
        color='blue'
    ).save(buffer, format='PNG')

    return SimpleUploadedFile(
        'avatar.png',
        buffer.getvalue(),
        content_type='image/png'
    )


# PROFILE-05. Успешная загрузка фотографии
def test_upload_avatar(
    authenticated_client,
    user,
    avatar_file,
    settings,
    tmp_path
):

    settings.MEDIA_ROOT = tmp_path

    token = get_csrf_token(authenticated_client)

    response = authenticated_client.post(
        reverse('avatar'),
        {'avatar': avatar_file},
        format='multipart',
        HTTP_X_CSRFTOKEN=token
    )

    assert response.status_code == 200

    user.refresh_from_db()

    assert user.avatar
    assert user.avatar.storage.exists(user.avatar.name)

    # Проверка получения данных фотографии
    response = authenticated_client.get(reverse('me'))

    assert response.data['avatar'] is not None

    # Проверка получения файла
    response = authenticated_client.get(reverse('avatar'))

    assert response.status_code == 200
    assert response['Content-Type'] == 'image/png'

    response.close()


# PROFILE-06. Загрузка некорректного файла
def test_upload_invalid_avatar(authenticated_client):

    file = SimpleUploadedFile(
        'avatar.png',
        b'not an image',
        content_type='image/png'
    )

    token = get_csrf_token(authenticated_client)

    response = authenticated_client.post(
        reverse('avatar'),
        {'avatar': file},
        format='multipart',
        HTTP_X_CSRFTOKEN=token
    )

    assert response.status_code == 400


# PROFILE-07 - PROFILE-08. Запросы без авторизации
@pytest.mark.parametrize(
    'url_name',
    ['change-password', 'avatar']
)
def test_profile_unauthenticated(api_client, url_name):

    response = api_client.post(reverse(url_name))

    assert response.status_code == 403


# PROFILE-09. Получение фотографии без авторизации
def test_get_avatar_unauthenticated(api_client):

    response = api_client.get(reverse('avatar'))

    assert response.status_code == 403