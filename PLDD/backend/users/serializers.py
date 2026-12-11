
from django.contrib.auth.models import User
from rest_framework import serializers
from .models import UserProfile


class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    display_name = serializers.CharField(
        write_only=True,
        required=False
    )

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'display_name']

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )
        return value

    def create(self, validated_data):
        display_name = validated_data.pop('display_name', '')

        user = User.objects.create_user(**validated_data)

        UserProfile.objects.create(
            user=user,
            display_name=display_name
        )

        return user
