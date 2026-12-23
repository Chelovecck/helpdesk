from django.contrib import admin

from .models import Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "title",
        "category",
        "priority",
        "status",
        "created_by",
        "assigned_to",
        "created_at",
    ]
    list_filter = ["status", "priority", "category", "created_at"]
    search_fields = ["title", "description", "created_by__username", "assigned_to__username"]
    autocomplete_fields = ["created_by", "assigned_to"]
    date_hierarchy = "created_at"
