import json

from django.contrib.auth import login
from django.contrib.auth.forms import UserCreationForm
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from .jamendo import JamendoError, fetch_tracks
from .models import Favorite


def _fav_ids(user):
    return list(user.favorites.values_list("track_id", flat=True)) if user.is_authenticated else []


@ensure_csrf_cookie
def index(request):
    return render(request, "index.html")


def api_tracks(request):
    try:
        offset = max(int(request.GET.get("offset", 0)), 0)
        tracks = fetch_tracks(request.GET.get("q", "").strip()[:100],
                              request.GET.get("tag", "").strip()[:30], offset=offset)
    except ValueError:
        return JsonResponse({"error": "Некорректные параметры"}, status=400)
    except JamendoError as exc:
        return JsonResponse({"error": str(exc)}, status=502)
    return JsonResponse({"tracks": tracks, "fav_ids": _fav_ids(request.user)})


@require_http_methods(["GET", "POST"])
def api_favorites(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Войдите, чтобы пользоваться избранным"}, status=401)
    if request.method == "GET":
        favs = [f.as_dict() for f in request.user.favorites.all()]
        return JsonResponse({"tracks": favs, "fav_ids": [f["id"] for f in favs]})
    try:
        t = json.loads(request.body)
        track_id = str(t["id"])
    except (ValueError, KeyError, TypeError):
        return JsonResponse({"error": "Некорректный запрос"}, status=400)
    obj, created = Favorite.objects.get_or_create(
        user=request.user, track_id=track_id,
        defaults={"title": str(t.get("title", ""))[:255], "artist": str(t.get("artist", ""))[:255],
                  "album": str(t.get("album", ""))[:255], "image": str(t.get("image", ""))[:500],
                  "audio": str(t.get("audio", ""))[:500], "duration": int(t.get("duration") or 0)})
    if not created:
        obj.delete()
    return JsonResponse({"favorite": created})


def register(request):
    form = UserCreationForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        login(request, form.save())
        return redirect("index")
    return render(request, "registration/register.html", {"form": form})
