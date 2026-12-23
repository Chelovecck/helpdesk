from django.contrib.auth.models import User
from django.db import models


class Application(models.Model):
    """Заявка (тикет) пользователя."""

    class Category(models.TextChoices):
        HARDWARE = "hardware", "Железо / Оборудование"
        SOFTWARE = "software", "Программное обеспечение"
        NETWORK = "network", "Сеть и интернет"
        ACCESS = "access", "Доступы и учётные записи"
        OTHER = "other", "Другое"

    class Priority(models.TextChoices):
        LOW = "low", "Низкий"
        MEDIUM = "medium", "Средний"
        HIGH = "high", "Высокий"
        CRITICAL = "critical", "Критический"

    class Status(models.TextChoices):
        NEW = "new", "Новая"
        IN_PROGRESS = "in_progress", "В обработке"
        RESOLVED = "resolved", "Решена"
        CLOSED = "closed", "Закрыта"
        REJECTED = "rejected", "Отклонена"

    title = models.CharField("Тема", max_length=200)
    description = models.TextField("Описание")
    category = models.CharField("Категория", max_length=32, choices=Category.choices, default=Category.OTHER)
    priority = models.CharField("Приоритет", max_length=16, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField("Статус", max_length=16, choices=Status.choices, default=Status.NEW)

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="created_applications",
        verbose_name="Создал",
    )
    assigned_to = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_applications",
        verbose_name="Назначен системному администратору",
    )

    resolution = models.TextField("Решение / комментарий администратора", blank=True, default="")

    created_at = models.DateTimeField("Создано", auto_now_add=True)
    updated_at = models.DateTimeField("Обновлено", auto_now=True)

    class Meta:
        verbose_name = "Заявка"
        verbose_name_plural = "Заявки"
        ordering = ["-created_at"]

    def __str__(self):
        return f"#{self.pk} {self.title}"
