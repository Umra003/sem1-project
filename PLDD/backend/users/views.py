
from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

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


@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():
        user = serializer.save()

        return Response({
            'message': 'Account created successfully.',
            'username': user.username
        }, status=201)

    return Response(serializer.errors, status=400)


class UserOwnedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TaskViewSet(UserOwnedViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer


class GoalViewSet(UserOwnedViewSet):
    queryset = Goal.objects.all()
    serializer_class = GoalSerializer


class ExpenseViewSet(UserOwnedViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer


class StudySessionViewSet(UserOwnedViewSet):
    queryset = StudySession.objects.all()
    serializer_class = StudySessionSerializer


class NoteViewSet(UserOwnedViewSet):
    queryset = Note.objects.all()
    serializer_class = NoteSerializer


class EventViewSet(UserOwnedViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer


class ReminderViewSet(UserOwnedViewSet):
    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer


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


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile(request):
    profile = getattr(request.user, 'profile', None)

    return Response({
        'id': request.user.id,
        'username': request.user.username,
        'email': request.user.email,
        'display_name': profile.display_name if profile else ''
    })
