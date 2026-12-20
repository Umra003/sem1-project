
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    register_user,
    user_profile,
    user_intelligence,
    change_password,
    TaskViewSet,
    GoalViewSet,
    ExpenseViewSet,
    StudySessionViewSet,
    NoteViewSet,
    EventViewSet,
    ReminderViewSet,
    PushSubscriptionViewSet,
)

router = DefaultRouter()

router.register('tasks', TaskViewSet, basename='task')
router.register('goals', GoalViewSet, basename='goal')
router.register('expenses', ExpenseViewSet, basename='expense')
router.register('study-sessions', StudySessionViewSet, basename='study-session')
router.register('notes', NoteViewSet, basename='note')
router.register('events', EventViewSet, basename='event')
router.register('reminders', ReminderViewSet, basename='reminder')
router.register('push-subscriptions', PushSubscriptionViewSet, basename='push-subscription')

urlpatterns = [
    path('me/', user_profile, name='user-profile'),
    path('intelligence/', user_intelligence, name='user-intelligence'),
    path('change-password/', change_password, name='change-password'),
    path('', include(router.urls)),
    path('register/', register_user, name='register'),
]
