from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import authenticate
from .models import User

from django.core.exceptions import ValidationError as DjangoValidationError
from django.urls import reverse

# Преобразование данных между JSON и Python-объектами
# Регистрация
class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password')
        read_only_fields = ('id',)

    # Проверка пароля
    def validate(self, attrs):
        user = User(
            username=attrs['username'],
            email=attrs['email']
        )

        validate_password(attrs['password'], user=user)

        return attrs

    # Создание пользователя
    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

# Аутентификация
class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=50)

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get('request'),
            username=attrs['username'],
            password=attrs['password']
        )

        if user is None:
            raise serializers.ValidationError(
                'Неверный логин или пароль'
            )

        attrs['user'] = user

        return attrs


# Получение данных пользователя
class UserSerializer(serializers.ModelSerializer):

    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'avatar')

    def get_avatar(self, user):
        if not user.avatar:
            return None

        file_name = user.avatar.name.rsplit('/', 1)[-1]

        return f"{reverse('avatar')}?v={file_name}"


# Смена пароля
class ChangePasswordSerializer(serializers.Serializer):

    current_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    new_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):
        user = self.context['request'].user

        current_password = attrs['current_password']
        new_password = attrs['new_password']

        # Проверка текущего пароля
        if not user.check_password(current_password):
            raise serializers.ValidationError({
                'current_password': 'Неверный текущий пароль'
            })

        # Проверка отличия нового пароля от текущего
        if current_password == new_password:
            raise serializers.ValidationError({
                'new_password': 'Новый пароль должен отличаться от текущего'
            })

        # Проверка требований к новому паролю
        try:
            validate_password(new_password, user=user)

        except DjangoValidationError as error:
            raise serializers.ValidationError({
                'new_password': error.messages
            })

        return attrs

# Допустимые форматы изображений
AVATAR_FORMATS = {
    'JPEG': 'jpg',
    'PNG': 'png',
    'WEBP': 'webp'
}


# Загрузка фотографии профиля
class AvatarSerializer(serializers.Serializer):

    avatar = serializers.ImageField()

    def validate_avatar(self, avatar):

        # Проверка размера файла
        if avatar.size > 2 * 1024 * 1024:
            raise serializers.ValidationError(
                'Размер фотографии не должен превышать 2 МБ'
            )

        # Проверка формата изображения
        if avatar.image.format not in AVATAR_FORMATS:
            raise serializers.ValidationError(
                'Выберите изображение JPG, PNG или WEBP'
            )

        # Проверка разрешения изображения
        if avatar.image.width > 4096 or avatar.image.height > 4096:
            raise serializers.ValidationError(
                'Разрешение фотографии не должно превышать 4096 × 4096'
            )

        return avatar