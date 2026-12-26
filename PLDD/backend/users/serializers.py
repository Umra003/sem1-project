
from django.contrib.auth.models import User
from rest_framework import serializers

from .models import (
    Task,
    Goal,
    Expense,
    StudySession,
    Note,
    Event,
    Reminder,
    PushSubscription,
)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    display_name = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'display_name']

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                'This email is already registered.'
            )
        return value

    def create(self, validated_data):
        from .models import UserProfile

        display_name = validated_data.pop('display_name', '')
        user = User.objects.create_user(**validated_data)

        UserProfile.objects.create(
            user=user,
            display_name=display_name,
            has_seen_welcome=False
        )

        return user


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = '__all__'
        read_only_fields = ['user', 'created_at', 'updated_at']


class GoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Goal
        fields = '__all__'
        read_only_fields = ['user', 'created_at']

    def validate_progress(self, value):
        if value > 100:
            raise serializers.ValidationError(
                'Progress cannot be greater than 100.'
            )
        return value


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = '__all__'
        read_only_fields = ['user', 'created_at']

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                'Amount must be greater than zero.'
            )
        return value


class StudySessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudySession
        fields = '__all__'
        read_only_fields = ['user', 'created_at']


class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        fields = '__all__'
        read_only_fields = ['user', 'created_at', 'updated_at']


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = '__all__'
        read_only_fields = ['user', 'created_at']


class ReminderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reminder
        fields = '__all__'
        read_only_fields = [
            'user',
            'created_at',
            'notification_sent',
        ]


class PushSubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PushSubscription
        fields = [
            'id',
            'endpoint',
            'subscription_info',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

        # Allow an existing endpoint to be updated.
        extra_kwargs = {
            'endpoint': {
                'validators': [],
            }
        }

    def validate_subscription_info(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                'Subscription information must be a valid object.'
            )

        if not value.get('endpoint'):
            raise serializers.ValidationError(
                'Subscription endpoint is required.'
            )

        keys = value.get('keys', {})

        if not isinstance(keys, dict):
            raise serializers.ValidationError(
                'Subscription keys must be a valid object.'
            )

        if not keys.get('p256dh'):
            raise serializers.ValidationError(
                'Subscription public key is missing.'
            )

        if not keys.get('auth'):
            raise serializers.ValidationError(
                'Subscription authentication key is missing.'
            )

        return value

    def validate(self, attrs):
        endpoint = attrs.get('endpoint')
        subscription_info = attrs.get('subscription_info')

        if endpoint and subscription_info:
            if endpoint != subscription_info.get('endpoint'):
                raise serializers.ValidationError(
                    'Subscription endpoint does not match.'
                )

        return attrs
