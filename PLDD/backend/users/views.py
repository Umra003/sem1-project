
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from .serializers import RegisterSerializer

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


from .models import Task, Goal, Expense, StudySession, Note, Event
from .serializers import (
    TaskSerializer,
    GoalSerializer,
    ExpenseSerializer,
    StudySessionSerializer,
    NoteSerializer,
    EventSerializer,
)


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
