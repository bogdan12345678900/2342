"""Тонкий клиент Jamendo API v3.0 (https://developer.jamendo.com/v3.0/tracks)."""
import requests
from django.conf import settings
from django.core.cache import cache

API_URL = "https://api.jamendo.com/v3.0/tracks/"


class JamendoError(Exception):
    pass


def _normalize(t):
    return {
        "id": str(t["id"]),
        "title": t.get("name", ""),
        "artist": t.get("artist_name", ""),
        "album": t.get("album_name", ""),
        "image": t.get("image") or t.get("album_image") or "",
        "audio": t.get("audio", ""),
        "duration": int(t.get("duration") or 0),
    }


def fetch_tracks(query="", tag="", limit=24, offset=0):
    if not settings.JAMENDO_CLIENT_ID:
        raise JamendoError("Не задан JAMENDO_CLIENT_ID (см. README).")
    params = {
        "client_id": settings.JAMENDO_CLIENT_ID, "format": "json",
        "limit": limit, "offset": offset, "imagesize": 300, "audioformat": "mp32",
        "order": "relevance" if query else "popularity_week",
    }
    if query:
        params["search"] = query
    if tag:
        params["tags"] = tag
    key = "jamendo:" + repr(sorted((k, v) for k, v in params.items() if k != "client_id"))
    data = cache.get(key)
    if data is None:
        try:
            r = requests.get(API_URL, params=params, timeout=10)
            r.raise_for_status()
            payload = r.json()
        except (requests.RequestException, ValueError) as exc:
            raise JamendoError(f"Jamendo недоступен: {exc}")
        if payload.get("headers", {}).get("status") != "success":
            raise JamendoError(payload.get("headers", {}).get("error_message", "Ошибка API"))
        data = [_normalize(t) for t in payload["results"] if t.get("audio")]
        cache.set(key, data, 300)
    return data
