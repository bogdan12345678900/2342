from django.contrib import admin
from .models import Favorite


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("title", "artist", "user", "created")
    search_fields = ("title", "artist", "user__username")
