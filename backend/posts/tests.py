import json
from io import BytesIO

import pytest
from PIL import Image
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone

from users.models import User
from albums.models import Album, AlbumPage
from posts.models import Post, MediaFile

pytestmark = pytest.mark.django_db
PASSWORD = 'TestSecure#4829'


@pytest.fixture
def user():
    return User.objects.create_user(username='post_user', email='post@example.com', password=PASSWORD)


@pytest.fixture
def authenticated_client(api_client, user):
    assert api_client.login(username=user.username, password=PASSWORD)
    token = api_client.get(reverse('csrf')).json()['csrfToken']
    api_client.credentials(HTTP_X_CSRFTOKEN=token)
    return api_client


@pytest.fixture
def page(user):
    album = Album.objects.create(user=user, title='Альбом', year=timezone.localdate().year, month_from=1)
    return AlbumPage.objects.create(album=album, title='Страница 1', position=1)


@pytest.fixture
def other_page():
    user = User.objects.create_user(username='other_post_user', email='otherpost@example.com', password=PASSWORD)
    album = Album.objects.create(user=user, title='Чужой альбом', year=timezone.localdate().year, month_from=1)
    return AlbumPage.objects.create(album=album, title='Страница 1', position=1)


@pytest.fixture
def media_root(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    return tmp_path


def make_image(format='PNG'):
    buffer = BytesIO()
    Image.new('RGB', (16, 16), 'blue').save(buffer, format=format)
    return SimpleUploadedFile(f'image.{format.lower()}', buffer.getvalue(), content_type=f'image/{format.lower()}')


def create_post(page, text='Воспоминание'):
    return Post.objects.create(page=page, text=text, post_date=timezone.localdate())


def payload(**kwargs):
    return {'text': 'Воспоминание', 'post_date': timezone.localdate().isoformat(), **kwargs}


def upload(client, page, **kwargs):
    return client.post(reverse('page-post-list', args=[page.id]), payload(
        attachments=json.dumps([{'caption': 'Фото'}]), file_0=make_image(), **kwargs
    ), format='multipart')


def test_create_text_post(authenticated_client, page):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(), format='json')
    assert response.status_code == 201
    assert Post.objects.get(id=response.data['id']).page == page
    assert response.data['attachments'] == []


@pytest.mark.parametrize('invalid', [
    {'text': ''}, {'text': '   '}, {'text': 'a' * 601},
    {'post_date': '2026-02-30'}, {'post_date': None},
    {'attachments': [{}] * 5}, {'attachments': {}},
])
def test_invalid_post(authenticated_client, page, invalid):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(**invalid), format='json')
    assert response.status_code == 400
    assert not Post.objects.exists()


def test_page_and_album_lists(authenticated_client, page, other_page):
    first = create_post(page)
    second_page = AlbumPage.objects.create(album=page.album, title='Страница 2', position=2)
    second = create_post(second_page)
    create_post(other_page)
    response = authenticated_client.get(reverse('page-post-list', args=[page.id]))
    assert response.status_code == 200
    assert [item['id'] for item in response.data] == [str(first.id)]
    response = authenticated_client.get(reverse('album-post-list', args=[page.album_id]))
    assert response.status_code == 200
    assert {item['id'] for item in response.data} == {str(first.id), str(second.id)}


def test_get_and_update_post(authenticated_client, page):
    post = create_post(page)
    url = reverse('post-detail', args=[post.id])
    assert authenticated_client.get(url).status_code == 200
    response = authenticated_client.patch(url, {'text': 'Новый текст'}, format='json')
    assert response.status_code == 200
    post.refresh_from_db()
    assert post.text == 'Новый текст'
    assert post.page == page


@pytest.mark.parametrize('format,media_type', [('PNG','image'), ('GIF','gif')])
def test_upload_media_only(authenticated_client, page, media_root, format, media_type):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(
        text='', attachments=json.dumps([{'caption': 'Подпись'}]), file_0=make_image(format)
    ), format='multipart')
    assert response.status_code == 201
    media = MediaFile.objects.get()
    assert media.media_type == media_type
    assert media.caption == 'Подпись'
    assert default_storage.exists(media.file_path)
    response = authenticated_client.get(reverse('post-media', args=[media.post_id, media.id]))
    assert response.status_code == 200
    assert b''.join(response.streaming_content)
    response.close()


def test_invalid_file(authenticated_client, page, media_root):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(
        attachments=json.dumps([{}]), file_0=SimpleUploadedFile('fake.png', b'not an image', content_type='image/png')
    ), format='multipart')
    assert response.status_code == 400
    assert not Post.objects.exists()
    assert not MediaFile.objects.exists()


def test_caption_too_long(authenticated_client, page, media_root):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(
        attachments=json.dumps([{'caption': 'a' * 51}]), file_0=make_image()
    ), format='multipart')
    assert response.status_code == 400
    assert not Post.objects.exists()


def test_text_update_preserves_media(authenticated_client, page, media_root):
    response = upload(authenticated_client, page)
    assert response.status_code == 201
    media = MediaFile.objects.get()
    response = authenticated_client.patch(reverse('post-detail', args=[media.post_id]), {'text': 'Изменено'}, format='json')
    assert response.status_code == 200
    assert response.data['attachments'][0]['id'] == str(media.id)
    assert default_storage.exists(media.file_path)


def test_replace_and_reorder_media(authenticated_client, page, media_root, django_capture_on_commit_callbacks):
    response = authenticated_client.post(reverse('page-post-list', args=[page.id]), payload(
        attachments=json.dumps([{'caption': 'Первое'}, {'caption': 'Второе'}, {'caption': 'Третье'}]),
        file_0=make_image(), file_1=make_image(), file_2=make_image()
    ), format='multipart')
    assert response.status_code == 201
    first, second, third = MediaFile.objects.all()
    url = reverse('post-detail', args=[first.post_id])
    with django_capture_on_commit_callbacks(execute=True):
        response = authenticated_client.patch(url, {
            'attachments': json.dumps([{'id': str(third.id), 'caption': 'Перемещено'}, {'id': str(first.id)}, {'caption': 'Новое'}]),
            'file_2': make_image(),
        }, format='multipart')
    assert response.status_code == 200
    assert [m['position'] for m in response.data['attachments']] == [1, 2, 3]
    assert response.data['attachments'][0]['id'] == str(third.id)
    assert response.data['attachments'][0]['caption'] == 'Перемещено'
    assert response.data['attachments'][1]['id'] == str(first.id)
    assert not MediaFile.objects.filter(id=second.id).exists()
    assert not default_storage.exists(second.file_path)
    assert default_storage.exists(first.file_path)


def test_reject_empty_after_edit(authenticated_client, page, media_root):
    response = upload(authenticated_client, page, text='')
    assert response.status_code == 201
    media = MediaFile.objects.get()
    response = authenticated_client.patch(reverse('post-detail', args=[media.post_id]), {'attachments': []}, format='json')
    assert response.status_code == 400
    assert MediaFile.objects.filter(id=media.id).exists()


@pytest.mark.parametrize('method', ['get','patch','delete'])
def test_other_post_access(authenticated_client, other_page, method):
    post = create_post(other_page)
    response = getattr(authenticated_client, method)(reverse('post-detail', args=[post.id]))
    assert response.status_code == 404
    assert Post.objects.filter(id=post.id).exists()


def test_other_page_access(authenticated_client, other_page):
    url = reverse('page-post-list', args=[other_page.id])
    assert authenticated_client.get(url).status_code == 404
    assert authenticated_client.post(url, payload(), format='json').status_code == 404
    assert authenticated_client.get(reverse('album-post-list', args=[other_page.album_id])).status_code == 404


def test_other_media_access(authenticated_client, other_page, page, media_root):
    post = create_post(other_page)
    media = MediaFile.objects.create(post=post, file_name='photo.png', file_path='posts/photo.png', media_type='image', file_size=5, position=1)
    assert authenticated_client.get(reverse('post-media', args=[post.id, media.id])).status_code == 404
    own = create_post(page)
    response = authenticated_client.patch(reverse('post-detail', args=[own.id]), {'attachments': [{'id': str(media.id)}]}, format='json')
    assert response.status_code == 400


@pytest.mark.parametrize('target', ['post','page','album'])
def test_delete_physical_files(authenticated_client, page, media_root, django_capture_on_commit_callbacks, target):
    response = upload(authenticated_client, page)
    assert response.status_code == 201
    media = MediaFile.objects.get()
    if target == 'post':
        url = reverse('post-detail', args=[media.post_id])
    elif target == 'page':
        # Первая страница защищена API, создаём вторую для проверки каскада.
        second = AlbumPage.objects.create(album=page.album, title='Страница 2', position=2)
        Post.objects.filter(id=media.post_id).update(page=second)
        url = reverse('album-page-detail', args=[page.album_id, second.id])
    else:
        url = reverse('album-detail', args=[page.album_id])
    with django_capture_on_commit_callbacks(execute=True):
        response = authenticated_client.delete(url)
    assert response.status_code == 204
    assert not MediaFile.objects.filter(id=media.id).exists()
    assert not default_storage.exists(media.file_path)


def test_unauthenticated(api_client, page):
    post = create_post(page)
    assert api_client.get(reverse('page-post-list', args=[page.id])).status_code == 403
    assert api_client.post(reverse('page-post-list', args=[page.id]), payload(), format='json').status_code == 403
    assert api_client.get(reverse('post-detail', args=[post.id])).status_code == 403


def test_missing_csrf(api_client, user, page):
    assert api_client.login(username=user.username, password=PASSWORD)
    assert api_client.post(reverse('page-post-list', args=[page.id]), payload(), format='json').status_code == 403
