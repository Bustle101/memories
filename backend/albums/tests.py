import pytest

from django.urls import reverse
from django.utils import timezone

from users.models import User
from albums.models import Album, AlbumPage
from posts.models import Post
from maps.models import Map


# Разрешаем работу с тестовой БД
pytestmark = pytest.mark.django_db

PASSWORD = 'TestSecure#4829'


# Основной пользователь
@pytest.fixture
def user():

    return User.objects.create_user(
        username='album_user',
        email='album@example.com',
        password=PASSWORD
    )


# Другой пользователь
@pytest.fixture
def other_user():

    return User.objects.create_user(
        username='other_user',
        email='other@example.com',
        password=PASSWORD
    )


# Авторизованный клиент
@pytest.fixture
def authenticated_client(api_client, user):

    assert api_client.login(
        username=user.username,
        password=PASSWORD
    )

    response = api_client.get(reverse('csrf'))

    assert response.status_code == 200

    token = response.json()['csrfToken']

    api_client.credentials(
        HTTP_X_CSRFTOKEN=token
    )

    return api_client


# Корректные данные альбома
@pytest.fixture
def album_data():

    return {
        'title': 'Летнее путешествие',
        'year': timezone.localdate().year,
        'month_from': 6,
        'month_to': 8
    }


# Создание тестового альбома
@pytest.fixture
def album(user, album_data):

    album = Album.objects.create(
        user=user,
        **album_data
    )

    AlbumPage.objects.create(
        album=album,
        title='Страница 1',
        position=1
    )

    return album


# Создание чужого альбома
@pytest.fixture
def other_album(other_user, album_data):

    album = Album.objects.create(
        user=other_user,
        **album_data
    )

    AlbumPage.objects.create(
        album=album,
        title='Страница 1',
        position=1
    )

    return album

# ALBUM-01. Успешное создание альбома
def test_create_album(
    authenticated_client,
    user,
    album_data
):

    response = authenticated_client.post(
        reverse('album-list'),
        album_data,
        format='json'
    )

    assert response.status_code == 201

    album = Album.objects.get(
        id=response.data['id']
    )

    assert album.user == user
    assert album.title == album_data['title']
    assert album.year == album_data['year']
    assert album.month_from == 6
    assert album.month_to == 8

    # Проверка автоматического создания страницы
    assert album.pages.count() == 1

    page = album.pages.first()

    assert page.title == 'Страница 1'
    assert page.position == 1

    assert len(response.data['pages']) == 1
    assert response.data['pages'][0]['id'] == str(page.id)


# ALBUM-02. Создание альбома с одним месяцем
def test_create_single_month_album(
    authenticated_client,
    album_data
):

    album_data.pop('month_to')

    response = authenticated_client.post(
        reverse('album-list'),
        album_data,
        format='json'
    )

    assert response.status_code == 201
    assert response.data['month_to'] is None


# ALBUM-03. Некорректные данные альбома
@pytest.mark.parametrize(
    'invalid_data',
    [
        pytest.param(
            {'title': ''},
            id='empty_title'
        ),
        pytest.param(
            {'title': '   '},
            id='whitespace_title'
        ),
        pytest.param(
            {'title': 'a' * 256},
            id='long_title'
        ),
        pytest.param(
            {'year': timezone.localdate().year + 1},
            id='future_year'
        ),
        pytest.param(
            {'year': timezone.localdate().year - 101},
            id='old_year'
        ),
        pytest.param(
            {'month_from': 0},
            id='month_from_zero'
        ),
        pytest.param(
            {'month_from': 13},
            id='month_from_overflow'
        ),
        pytest.param(
            {'month_to': 0},
            id='month_to_zero'
        ),
        pytest.param(
            {'month_to': 13},
            id='month_to_overflow'
        ),
        pytest.param(
            {'month_from': 6, 'month_to': 6},
            id='equal_months'
        ),
        pytest.param(
            {'month_from': 8, 'month_to': 6},
            id='invalid_month_order'
        ),
    ]
)
def test_create_album_invalid(
    authenticated_client,
    album_data,
    invalid_data
):

    album_data.update(invalid_data)

    response = authenticated_client.post(
        reverse('album-list'),
        album_data,
        format='json'
    )

    assert response.status_code == 400
    assert Album.objects.count() == 0
    assert AlbumPage.objects.count() == 0


# ALBUM-04. Получение только собственных альбомов
def test_get_album_list(
    authenticated_client,
    album,
    other_album
):

    response = authenticated_client.get(
        reverse('album-list')
    )

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]['id'] == str(album.id)


# ALBUM-05. Получение конкретного альбома
def test_get_album(
    authenticated_client,
    album
):

    response = authenticated_client.get(
        reverse(
            'album-detail',
            args=[album.id]
        )
    )

    assert response.status_code == 200
    assert response.data['id'] == str(album.id)
    assert response.data['title'] == album.title
    assert len(response.data['pages']) == 1


# ALBUM-06. Редактирование альбома
def test_update_album(
    authenticated_client,
    album
):

    response = authenticated_client.patch(
        reverse(
            'album-detail',
            args=[album.id]
        ),
        {
            'title': 'Новое название',
            'month_from': 7,
            'month_to': 9
        },
        format='json'
    )

    assert response.status_code == 200

    album.refresh_from_db()

    assert album.title == 'Новое название'
    assert album.month_from == 7
    assert album.month_to == 9
    assert album.pages.count() == 1


# ALBUM-07. Некорректное частичное обновление периода
def test_update_album_invalid_period(
    authenticated_client,
    album
):

    response = authenticated_client.patch(
        reverse(
            'album-detail',
            args=[album.id]
        ),
        {
            'month_from': 9
        },
        format='json'
    )

    assert response.status_code == 400

    album.refresh_from_db()

    assert album.month_from == 6
    assert album.month_to == 8


# ALBUM-08. Изменение периода на один месяц
def test_update_album_single_month(
    authenticated_client,
    album
):

    response = authenticated_client.patch(
        reverse(
            'album-detail',
            args=[album.id]
        ),
        {
            'month_to': None
        },
        format='json'
    )

    assert response.status_code == 200

    album.refresh_from_db()

    assert album.month_from == 6
    assert album.month_to is None


# ALBUM-09. Удаление альбома и связанных записей
def test_delete_album(
    authenticated_client,
    album
):

    page = album.pages.first()

    post = Post.objects.create(
        page=page,
        text='Тестовое воспоминание',
        post_date=timezone.localdate()
    )

    album_map = Map.objects.create(
        page=page
    )

    response = authenticated_client.delete(
        reverse(
            'album-detail',
            args=[album.id]
        )
    )

    assert response.status_code == 204

    assert not Album.objects.filter(
        id=album.id
    ).exists()

    assert not AlbumPage.objects.filter(
        id=page.id
    ).exists()

    assert not Post.objects.filter(
        id=post.id
    ).exists()

    assert not Map.objects.filter(
        id=album_map.id
    ).exists()


# PAGE-01. Получение списка страниц
def test_get_pages(
    authenticated_client,
    album
):

    AlbumPage.objects.create(
        album=album,
        title='Страница 2',
        position=2
    )

    response = authenticated_client.get(
        reverse(
            'album-page-list',
            args=[album.id]
        )
    )

    assert response.status_code == 200
    assert len(response.data) == 2

    assert response.data[0]['position'] == 1
    assert response.data[1]['position'] == 2


# PAGE-02. Создание страницы
def test_create_page(
    authenticated_client,
    album
):

    response = authenticated_client.post(
        reverse(
            'album-page-list',
            args=[album.id]
        ),
        {},
        format='json'
    )

    assert response.status_code == 201
    assert response.data['title'] == 'Страница 2'
    assert response.data['position'] == 2

    assert album.pages.count() == 2


# PAGE-03. Создание страницы с собственным названием
def test_create_page_with_title(
    authenticated_client,
    album
):

    response = authenticated_client.post(
        reverse(
            'album-page-list',
            args=[album.id]
        ),
        {
            'title': 'Первый день путешествия'
        },
        format='json'
    )

    assert response.status_code == 201

    assert response.data['title'] == (
        'Первый день путешествия'
    )

    assert response.data['position'] == 2


# PAGE-04. Некорректное название страницы
@pytest.mark.parametrize(
    'title',
    [
        '',
        '   ',
        'a' * 101
    ]
)
def test_create_page_invalid(
    authenticated_client,
    album,
    title
):

    response = authenticated_client.post(
        reverse(
            'album-page-list',
            args=[album.id]
        ),
        {
            'title': title
        },
        format='json'
    )

    assert response.status_code == 400
    assert album.pages.count() == 1


# PAGE-05. Получение конкретной страницы
def test_get_page(
    authenticated_client,
    album
):

    page = album.pages.first()

    response = authenticated_client.get(
        reverse(
            'album-page-detail',
            args=[album.id, page.id]
        )
    )

    assert response.status_code == 200
    assert response.data['id'] == str(page.id)


# PAGE-06. Редактирование страницы
def test_update_page(
    authenticated_client,
    album
):

    page = album.pages.first()

    response = authenticated_client.patch(
        reverse(
            'album-page-detail',
            args=[album.id, page.id]
        ),
        {
            'title': 'Новое название страницы'
        },
        format='json'
    )

    assert response.status_code == 200

    page.refresh_from_db()

    assert page.title == 'Новое название страницы'
    assert page.position == 1


# PAGE-07. Позиция определяется сервером
def test_create_page_position_read_only(
    authenticated_client,
    album
):

    response = authenticated_client.post(
        reverse(
            'album-page-list',
            args=[album.id]
        ),
        {
            'position': 999
        },
        format='json'
    )

    assert response.status_code == 201
    assert response.data['position'] == 2


# PAGE-08. Удаление страницы и связанных записей
def test_delete_page(
    authenticated_client,
    album
):

    page = AlbumPage.objects.create(
        album=album,
        title='Страница 2',
        position=2
    )

    post = Post.objects.create(
        page=page,
        text='Тестовое воспоминание',
        post_date=timezone.localdate()
    )

    album_map = Map.objects.create(
        page=page
    )

    response = authenticated_client.delete(
        reverse(
            'album-page-detail',
            args=[album.id, page.id]
        )
    )

    assert response.status_code == 204

    assert not AlbumPage.objects.filter(
        id=page.id
    ).exists()

    assert not Post.objects.filter(
        id=post.id
    ).exists()

    assert not Map.objects.filter(
        id=album_map.id
    ).exists()

    # Первая страница должна сохраниться
    assert album.pages.count() == 1


# PAGE-09. Запрет удаления первой страницы
def test_delete_first_page(
    authenticated_client,
    album
):

    page = album.pages.first()

    response = authenticated_client.delete(
        reverse(
            'album-page-detail',
            args=[album.id, page.id]
        )
    )

    assert response.status_code == 400

    assert AlbumPage.objects.filter(
        id=page.id
    ).exists()


# PAGE-10. Создание страницы после удаления другой
def test_create_page_after_deletion(
    authenticated_client,
    album
):

    second_page = AlbumPage.objects.create(
        album=album,
        title='Страница 2',
        position=2
    )

    AlbumPage.objects.create(
        album=album,
        title='Страница 3',
        position=3
    )

    response = authenticated_client.delete(
        reverse(
            'album-page-detail',
            args=[album.id, second_page.id]
        )
    )

    assert response.status_code == 204

    response = authenticated_client.post(
        reverse(
            'album-page-list',
            args=[album.id]
        ),
        {},
        format='json'
    )

    assert response.status_code == 201
    assert response.data['position'] == 4
    assert response.data['title'] == 'Страница 4'

    positions = list(
        album.pages.values_list(
            'position',
            flat=True
        )
    )

    assert positions == [1, 3, 4]

# ACCESS-01. Запрет доступа к чужому альбому
@pytest.mark.parametrize(
    'method',
    ['get', 'patch', 'delete']
)
def test_other_album_access(
    authenticated_client,
    other_album,
    method
):

    url = reverse(
        'album-detail',
        args=[other_album.id]
    )

    if method == 'patch':

        response = authenticated_client.patch(
            url,
            {'title': 'Чужое название'},
            format='json'
        )

    else:

        response = getattr(
            authenticated_client,
            method
        )(url)

    assert response.status_code == 404

    other_album.refresh_from_db()

    assert other_album.title != 'Чужое название'


# ACCESS-02. Запрет доступа к списку чужих страниц
@pytest.mark.parametrize(
    'method',
    ['get', 'post']
)
def test_other_album_pages_access(
    authenticated_client,
    other_album,
    method
):

    url = reverse(
        'album-page-list',
        args=[other_album.id]
    )

    if method == 'post':

        response = authenticated_client.post(
            url,
            {},
            format='json'
        )

    else:

        response = authenticated_client.get(url)

    assert response.status_code == 404
    assert other_album.pages.count() == 1


# ACCESS-03. Запрет доступа к конкретной чужой странице
@pytest.mark.parametrize(
    'method',
    ['get', 'patch', 'delete']
)
def test_other_page_access(
    authenticated_client,
    other_album,
    method
):

    page = other_album.pages.first()

    url = reverse(
        'album-page-detail',
        args=[other_album.id, page.id]
    )

    if method == 'patch':

        response = authenticated_client.patch(
            url,
            {'title': 'Чужая страница'},
            format='json'
        )

    else:

        response = getattr(
            authenticated_client,
            method
        )(url)

    assert response.status_code == 404

    page.refresh_from_db()

    assert page.title == 'Страница 1'


# ACCESS-04. Страница не принадлежит указанному альбому
def test_page_wrong_album(
    authenticated_client,
    album,
    other_album
):

    page = other_album.pages.first()

    response = authenticated_client.get(
        reverse(
            'album-page-detail',
            args=[album.id, page.id]
        )
    )

    assert response.status_code == 404


# ACCESS-05. Запрет подмены владельца альбома
def test_create_album_owner_read_only(
    authenticated_client,
    user,
    other_user,
    album_data
):

    album_data['user'] = str(other_user.id)

    response = authenticated_client.post(
        reverse('album-list'),
        album_data,
        format='json'
    )

    assert response.status_code == 201

    album = Album.objects.get(
        id=response.data['id']
    )

    assert album.user == user


# ACCESS-06. Запросы без авторизации
@pytest.mark.parametrize(
    'method, url_name',
    [
        ('get', 'album-list'),
        ('post', 'album-list'),
        ('get', 'album-detail'),
        ('patch', 'album-detail'),
        ('delete', 'album-detail'),
        ('get', 'album-page-list'),
        ('post', 'album-page-list'),
        ('get', 'album-page-detail'),
        ('patch', 'album-page-detail'),
        ('delete', 'album-page-detail')
    ]
)
def test_unauthenticated_access(
    api_client,
    album,
    method,
    url_name
):

    if url_name == 'album-list':

        args = []

    elif url_name == 'album-page-detail':

        args = [
            album.id,
            album.pages.first().id
        ]

    else:

        args = [album.id]

    url = reverse(url_name, args=args)

    if method in ['post', 'patch']:

        response = getattr(
            api_client,
            method
        )(
            url,
            {},
            format='json'
        )

    else:

        response = getattr(
            api_client,
            method
        )(url)

    assert response.status_code == 403


# ACCESS-07. Запрос без CSRF-токена
def test_create_album_without_csrf(
    api_client,
    user,
    album_data
):

    assert api_client.login(
        username=user.username,
        password=PASSWORD
    )

    response = api_client.post(
        reverse('album-list'),
        album_data,
        format='json'
    )

    assert response.status_code == 403
    assert Album.objects.count() == 0