from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register_user, name='register'),
    path('me/', views.user_profile, name='user_profile'),
]

# "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzk3MDAwOTc5LCJpYXQiOjE3OTcwMDA2NzksImp0aSI6IjViMTlmYTc4ODMxMjQyNmY5MDE0Mjg4Nzk1MjVmMDVjIiwidXNlcl9pZCI6IjEifQ.tDu6p3j6pZs6MCmyW_Df6feUwmV2bjbVv5K04ITaoTI"