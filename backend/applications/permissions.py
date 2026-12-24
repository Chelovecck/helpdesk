from rest_framework import permissions


class IsOwnerOrStaff(permissions.BasePermission):
    """Владелец заявки или staff."""

    def has_object_permission(self, request, view, obj):
        if request.user and (request.user.is_staff or request.user.is_superuser):
            return True
        return obj.created_by_id == request.user.id


class IsStaff(permissions.BasePermission):
    """Только staff."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.is_staff or request.user.is_superuser))
