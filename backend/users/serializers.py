from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import authenticate
from .models import User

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