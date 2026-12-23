from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("health", health, name="health"),
    path("health/", health, name="health-slash"),
    path("admin/", admin.site.urls),
    path("api/auth/", include("applications.auth_urls")),
    path("api/", include("applications.urls")),
]
