from django.conf import settings
from django.db import models


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    track_id = models.CharField(max_length=32)
    title = models.CharField(max_length=255)
    artist = models.CharField(max_length=255, blank=True)
    album = models.CharField(max_length=255, blank=True)
    image = models.URLField(max_length=500, blank=True)
    audio = models.URLField(max_length=500)
    duration = models.PositiveIntegerField(default=0)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "track_id")
        ordering = ["-created"]

    def __str__(self):
        return f"{self.artist} — {self.title}"

    def as_dict(self):
        return {"id": self.track_id, "title": self.title, "artist": self.artist, "album": self.album,
                "image": self.image, "audio": self.audio, "duration": self.duration}
