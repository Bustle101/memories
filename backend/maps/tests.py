import uuid
from copy import deepcopy

import pytest
from django.urls import reverse
from django.utils import timezone

from users.models import User
from albums.models import Album, AlbumPage
from posts.models import Post
from .models import Map, Place, Route, RoutePoint

pytestmark = pytest.mark.django_db
PASSWORD = 'TestSecure#4829'


def create_page(username):
    user = User.objects.create_user(
        username=username, email=f'{username}@example.com', password=PASSWORD
    )
    album = Album.objects.create(
        user=user, title='Альбом', year=timezone.localdate().year, month_from=6
    )
    return AlbumPage.objects.create(album=album, title='Страница 1', position=1)


@pytest.fixture
def page():
    return create_page('map_user')


@pytest.fixture
def other_page():
    return create_page('other_map_user')


@pytest.fixture
def authenticated_client(api_client, page):
    assert api_client.login(username=page.album.user.username, password=PASSWORD)
    response = api_client.get(reverse('csrf'))
    assert response.status_code == 200
    api_client.credentials(HTTP_X_CSRFTOKEN=response.json()['csrfToken'])
    return api_client


@pytest.fixture
def url(page):
    return reverse('page-map', args=[page.id])


@pytest.fixture
def map_data():
    first, second = str(uuid.uuid4()), str(uuid.uuid4())
    return {
        'places': [
            {'id': first, 'name': 'Музей', 'latitude': 59.94, 'longitude': 30.31},
            {'id': second, 'name': 'Парк', 'latitude': 59.95, 'longitude': 30.32},
        ],
        'route': [second, first],
        'view': {'center': [59.94, 30.31], 'zoom': 12}
    }


def test_get_empty_map(authenticated_client, url):
    response = authenticated_client.get(url)
    assert response.status_code == 200
    assert response.json() == {
        'places': [], 'route': [], 'view': {'center': [30, 0], 'zoom': 2}
    }
    assert not Map.objects.exists()


def test_save_and_get_map(authenticated_client, url, page, map_data):
    response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 200, response.data
    album_map = Map.objects.get(page=page)
    assert album_map.places.count() == 2
    assert album_map.zoom == 12
    assert list(album_map.route.points.values_list('position', flat=True)) == [1, 2]
    result = authenticated_client.get(url)
    assert result.status_code == 200
    assert result.json() == response.json()
    assert result.json()['route'] == map_data['route']
    assert result.json()['view'] == map_data['view']


def test_update_map_preserves_place(authenticated_client, url, page, map_data):
    assert authenticated_client.put(url, map_data, format='json').status_code == 200
    place_id = map_data['places'][0]['id']
    post = Post.objects.create(page=page, place_id=place_id, text='Текст', post_date=timezone.localdate())
    map_data['places'][0]['name'] = 'Новое название'
    map_data['route'].reverse()
    response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 200
    assert Place.objects.get(pk=place_id).name == 'Новое название'
    post.refresh_from_db()
    assert str(post.place_id) == place_id
    assert response.json()['route'] == map_data['route']
    assert Map.objects.count() == 1
    assert Route.objects.count() == 1
    assert RoutePoint.objects.count() == 2


def test_remove_place(authenticated_client, url, map_data):
    assert authenticated_client.put(url, map_data, format='json').status_code == 200
    removed = map_data['places'].pop()['id']
    map_data['route'].remove(removed)
    response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 200
    assert not Place.objects.filter(pk=removed).exists()
    assert response.json()['route'] == map_data['route']
    assert RoutePoint.objects.count() == 1


def test_clear_map(authenticated_client, url, map_data):
    assert authenticated_client.put(url, map_data, format='json').status_code == 200
    map_data.update(places=[], route=[])
    response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 200
    assert Map.objects.count() == 1
    assert not Place.objects.exists()
    assert not Route.objects.exists()
    assert not RoutePoint.objects.exists()


@pytest.mark.parametrize('case', [
    'blank_name', 'long_name', 'latitude', 'longitude', 'nan', 'zoom',
    'center', 'center_length', 'duplicate_places', 'duplicate_route',
    'unknown_route_point', 'missing_view', 'invalid_uuid'
])
def test_invalid_map(authenticated_client, url, map_data, case):
    assert authenticated_client.put(url, map_data, format='json').status_code == 200
    original = authenticated_client.get(url).json()
    data = deepcopy(map_data)
    if case == 'blank_name':
        data['places'][0]['name'] = '   '
    elif case == 'long_name':
        data['places'][0]['name'] = 'a' * 256
    elif case == 'latitude':
        data['places'][0]['latitude'] = 91
    elif case == 'longitude':
        data['places'][0]['longitude'] = -181
    elif case == 'nan':
        data['places'][0]['latitude'] = 'NaN'
    elif case == 'zoom':
        data['view']['zoom'] = 20
    elif case == 'center':
        data['view']['center'] = [0, 181]
    elif case == 'center_length':
        data['view']['center'] = [0]
    elif case == 'duplicate_places':
        data['places'].append(data['places'][0])
    elif case == 'duplicate_route':
        data['route'].append(data['route'][0])
    elif case == 'unknown_route_point':
        data['route'].append(str(uuid.uuid4()))
    elif case == 'missing_view':
        del data['view']
    elif case == 'invalid_uuid':
        data['places'][0]['id'] = 'not-a-uuid'
    response = authenticated_client.put(url, data, format='json')
    assert response.status_code == 400
    assert authenticated_client.get(url).json() == original


@pytest.mark.parametrize('method', ['get', 'put'])
def test_other_page_access(authenticated_client, other_page, map_data, method):
    url = reverse('page-map', args=[other_page.id])
    if method == 'get':
        response = authenticated_client.get(url)
    else:
        response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 404
    assert not Map.objects.exists()


def test_foreign_place_id(authenticated_client, url, other_page, map_data):
    other_map = Map.objects.create(page=other_page)
    place = Place.objects.create(map=other_map, name='Чужая метка', latitude=0, longitude=0)
    map_data['places'][0]['id'] = str(place.id)
    map_data['route'][1] = str(place.id)
    response = authenticated_client.put(url, map_data, format='json')
    assert response.status_code == 400
    assert Map.objects.count() == 1
    place.refresh_from_db()
    assert place.map_id == other_map.id
    assert place.name == 'Чужая метка'


@pytest.mark.parametrize('method', ['get', 'put'])
def test_unauthenticated(api_client, url, map_data, method):
    if method == 'get':
        response = api_client.get(url)
    else:
        response = api_client.put(url, map_data, format='json')
    assert response.status_code == 403


def test_missing_csrf(api_client, page, url, map_data):
    assert api_client.login(username=page.album.user.username, password=PASSWORD)
    response = api_client.put(url, map_data, format='json')
    assert response.status_code == 403
    assert not Map.objects.exists()


def test_cascade_delete(authenticated_client, url, page, map_data):
    assert authenticated_client.put(url, map_data, format='json').status_code == 200
    page.album.delete()
    assert not Map.objects.exists()
    assert not Place.objects.exists()
    assert not Route.objects.exists()
    assert not RoutePoint.objects.exists()
