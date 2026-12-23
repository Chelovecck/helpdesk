from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Application


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "full_name", "is_staff", "is_superuser"]
        read_only_fields = ["id", "is_staff", "is_superuser"]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username


class ApplicationSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)
    assigned_to = UserSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Application
        fields = [
            "id",
            "title",
            "description",
            "category",
            "category_display",
            "priority",
            "priority_display",
            "status",
            "status_display",
            "created_by",
            "assigned_to",
            "resolution",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "assigned_to",
            "status",
            "resolution",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        validated_data["created_by"] = self.context["request"].user
        return super().create(validated_data)


class ApplicationStatusSerializer(serializers.ModelSerializer):
    """Сериализатор только для изменения статуса/назначения/решения администратором."""

    class Meta:
        model = Application
        fields = ["status", "assigned_to", "resolution"]
