from django.contrib.auth import views as auth
from django.urls import path
from . import views

urlpatterns = [
    path("", views.index, name="index"),
    path("api/tracks/", views.api_tracks, name="api_tracks"),
    path("api/favorites/", views.api_favorites, name="api_favorites"),
    path("accounts/login/", auth.LoginView.as_view(), name="login"),
    path("accounts/logout/", auth.LogoutView.as_view(), name="logout"),
    path("accounts/register/", views.register, name="register"),
]
