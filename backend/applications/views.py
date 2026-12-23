from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Q
from django.middleware.csrf import get_token
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Application
from .permissions import IsOwnerOrStaff, IsStaff
from .serializers import ApplicationSerializer, ApplicationStatusSerializer, UserSerializer


class AuthViewSet(viewsets.ViewSet):
    """Аутентификация через сессии (login/logout/user)."""

    permission_classes = []

    @action(detail=False, methods=["post"], url_path="login", permission_classes=[])
    def login(self, request):
        username = request.data.get("username")
        password = request.data.get("password")
        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response({"detail": "Неверное имя пользователя или пароль."}, status=status.HTTP_401_UNAUTHORIZED)
        from django.contrib.auth import login as django_login

        django_login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"], url_path="logout", permission_classes=[])
    def logout(self, request):
        from django.contrib.auth import logout as django_logout

        django_logout(request)
        return Response({"detail": "Вы вышли из системы."}, status=status.HTTP_200_OK)

    @action(detail=False, methods=["get"], url_path="me")
    def me(self, request):
        if not request.user.is_authenticated:
            return Response({"detail": "Не аутентифицирован."}, status=status.HTTP_401_UNAUTHORIZED)
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["get"], url_path="csrf", permission_classes=[])
    def csrf(self, request):
        """Выдает CSRF-токен и устанавливает cookie для SPA-клиента."""
        return Response({"csrfToken": get_token(request)}, status=status.HTTP_200_OK)


class RegisterViewSet(viewsets.ViewSet):
    """Регистрация обычного пользователя."""

    permission_classes = []

    def create(self, request):
        username = request.data.get("username")
        password = request.data.get("password")
        email = request.data.get("email", "")
        first_name = request.data.get("first_name", "")
        last_name = request.data.get("last_name", "")

        if not username or not password:
            return Response({"detail": "Укажите имя пользователя и пароль."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return Response({"detail": "Пользователь с таким именем уже существует."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            username=username,
            password=password,
            email=email,
            first_name=first_name,
            last_name=last_name,
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class ApplicationViewSet(viewsets.ModelViewSet):
    """CRUD заявок с ролевой фильтрацией."""

    queryset = Application.objects.all().select_related("created_by", "assigned_to")
    serializer_class = ApplicationSerializer
    permission_classes = [IsOwnerOrStaff]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        # Сотрудник видит все заявки, обычный пользователь — только свои.
        if not (user.is_staff or user.is_superuser):
            qs = qs.filter(created_by=user)

        params = self.request.query_params
        status_value = params.get("status")
        if status_value:
            qs = qs.filter(status=status_value)
        priority_value = params.get("priority")
        if priority_value:
            qs = qs.filter(priority=priority_value)
        category_value = params.get("category")
        if category_value:
            qs = qs.filter(category=category_value)
        assigned_value = params.get("assigned_to")
        if assigned_value == "me":
            qs = qs.filter(assigned_to=user)
        search = params.get("search")
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(created_by__username__icontains=search)
            )
        ordering = params.get("ordering")
        if ordering in {"created_at", "-created_at", "updated_at", "-updated_at", "id", "-id"}:
            qs = qs.order_by(ordering)
        return qs

    def get_serializer_class(self):
        if self.action in ["partial_update", "update"] and (self.request.user.is_staff or self.request.user.is_superuser):
            return ApplicationStatusSerializer
        return ApplicationSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def update(self, request, *args, **kwargs):
        """Возвращает полный объект после изменения (а не только status/assignee)."""
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(ApplicationSerializer(instance, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="take")
    def take(self, request, pk=None):
        """Системный администратор берет заявку в работу."""
        application = self.get_object()
        if not (request.user.is_staff or request.user.is_superuser):
            return Response({"detail": "Недостаточно прав."}, status=status.HTTP_403_FORBIDDEN)
        application.assigned_to = request.user
        application.status = Application.Status.IN_PROGRESS
        application.save(update_fields=["assigned_to", "status", "updated_at"])
        return Response(ApplicationSerializer(application, context={"request": request}).data)

    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        """Краткая статистика для дашборда администратора."""
        if not (request.user.is_staff or request.user.is_superuser):
            return Response({"detail": "Недостаточно прав."}, status=status.HTTP_403_FORBIDDEN)
        qs = Application.objects.all()
        data = {
            "total": qs.count(),
            "new": qs.filter(status=Application.Status.NEW).count(),
            "in_progress": qs.filter(status=Application.Status.IN_PROGRESS).count(),
            "resolved": qs.filter(status=Application.Status.RESOLVED).count(),
            "closed": qs.filter(status=Application.Status.CLOSED).count(),
            "rejected": qs.filter(status=Application.Status.REJECTED).count(),
        }
        return Response(data)

    @action(detail=False, methods=["get"], url_path="assignees")
    def assignees(self, request):
        """Список системных администраторов для назначения исполнителя."""
        if not (request.user.is_staff or request.user.is_superuser):
            return Response({"detail": "Недостаточно прав."}, status=status.HTTP_403_FORBIDDEN)
        users = User.objects.filter(is_staff=True).order_by("first_name", "username")
        return Response(UserSerializer(users, many=True).data)
