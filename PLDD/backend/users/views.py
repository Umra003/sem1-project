
from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import (
    UserProfile,
    Task,
    Goal,
    Expense,
    StudySession,
    Note,
    Event,
    Reminder,
    PushSubscription,
)

from .serializers import (
    RegisterSerializer,
    TaskSerializer,
    GoalSerializer,
    ExpenseSerializer,
    StudySessionSerializer,
    NoteSerializer,
    EventSerializer,
    ReminderSerializer,
    PushSubscriptionSerializer,
)

from .intelligence import build_intelligence


# ------------------------------------------
# USER REGISTRATION
# ------------------------------------------

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():
        user = serializer.save()

        return Response({
            'message': 'Account created successfully.',
            'username': user.username
        }, status=status.HTTP_201_CREATED)

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# ------------------------------------------
# COMMON USER-OWNED VIEWSET
# ------------------------------------------

class UserOwnedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ------------------------------------------
# TASKS
# ------------------------------------------

class TaskViewSet(UserOwnedViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer


# ------------------------------------------
# GOALS
# ------------------------------------------

class GoalViewSet(UserOwnedViewSet):
    queryset = Goal.objects.all()
    serializer_class = GoalSerializer


# ------------------------------------------
# EXPENSES
# ------------------------------------------

class ExpenseViewSet(UserOwnedViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer


# ------------------------------------------
# STUDY SESSIONS
# ------------------------------------------

class StudySessionViewSet(UserOwnedViewSet):
    queryset = StudySession.objects.all()
    serializer_class = StudySessionSerializer


# ------------------------------------------
# NOTES
# ------------------------------------------

class NoteViewSet(UserOwnedViewSet):
    queryset = Note.objects.all()
    serializer_class = NoteSerializer


# ------------------------------------------
# EVENTS
# ------------------------------------------

class EventViewSet(UserOwnedViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer


# ------------------------------------------
# REMINDERS
# ------------------------------------------

class ReminderViewSet(UserOwnedViewSet):
    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer


# ------------------------------------------
# PUSH NOTIFICATIONS
# ------------------------------------------

class PushSubscriptionViewSet(UserOwnedViewSet):
    queryset = PushSubscription.objects.all()
    serializer_class = PushSubscriptionSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        endpoint = serializer.validated_data['endpoint']
        subscription_info = serializer.validated_data['subscription_info']

        subscription, created = PushSubscription.objects.update_or_create(
            endpoint=endpoint,
            defaults={
                'user': request.user,
                'subscription_info': subscription_info,
            }
        )

        response_serializer = self.get_serializer(subscription)

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED if created
            else status.HTTP_200_OK
        )


# ------------------------------------------
# USER PROFILE
# ------------------------------------------

@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def user_profile(request):
    user = request.user

    profile, created = UserProfile.objects.get_or_create(
        user=user
    )

    if request.method == 'PATCH':

        if 'display_name' in request.data:
            display_name = request.data.get('display_name')

            if not isinstance(display_name, str):
                return Response(
                    {'error': 'Please enter a valid display name.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            display_name = display_name.strip()

            if not display_name:
                return Response(
                    {'error': 'Display name cannot be empty.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if len(display_name) > 100:
                return Response(
                    {
                        'error':
                        'Display name must be 100 characters or fewer.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            profile.display_name = display_name

        if 'has_seen_welcome' in request.data:
            has_seen_welcome = request.data.get('has_seen_welcome')

            if not isinstance(has_seen_welcome, bool):
                return Response(
                    {
                        'error':
                        'has_seen_welcome must be true or false.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            profile.has_seen_welcome = has_seen_welcome

        profile.save()

    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'display_name': profile.display_name,
        'has_seen_welcome': profile.has_seen_welcome,
    })


# ------------------------------------------
# CHANGE PASSWORD
# ------------------------------------------

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    current_password = request.data.get('current_password', '')
    new_password = request.data.get('new_password', '')
    confirm_password = request.data.get('confirm_password', '')

    user = request.user

    if not current_password or not new_password or not confirm_password:
        return Response(
            {'error': 'Please fill in all password fields.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not user.check_password(current_password):
        return Response(
            {'error': 'Your current password is incorrect.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if new_password != confirm_password:
        return Response(
            {'error': 'The new passwords do not match.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        password_validation.validate_password(new_password, user=user)
    except DjangoValidationError as error:
        return Response(
            {'errors': error.messages},
            status=status.HTTP_400_BAD_REQUEST
        )

    user.set_password(new_password)
    user.save()

    return Response({
        'message': 'Your password has been changed successfully.'
    }, status=status.HTTP_200_OK)


# ------------------------------------------
# LIFESYNC INTELLIGENCE ENGINE
# ------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_intelligence(request):
    report = build_intelligence(request.user)

    return Response(
        report,
        status=status.HTTP_200_OK
    )
