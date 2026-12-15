
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import register_user

from .views import (
    TaskViewSet,
    GoalViewSet,
    ExpenseViewSet,
    StudySessionViewSet,
    NoteViewSet,
    EventViewSet,
    user_profile,
)

router = DefaultRouter()
router.register('tasks', TaskViewSet, basename='task')
router.register('goals', GoalViewSet, basename='goal')
router.register('expenses', ExpenseViewSet, basename='expense')
router.register('study-sessions', StudySessionViewSet, basename='study-session')
router.register('notes', NoteViewSet, basename='note')
router.register('events', EventViewSet, basename='event')

urlpatterns = [
    path('me/', user_profile),
    path('', include(router.urls)),
    path('register/', register_user),
]
