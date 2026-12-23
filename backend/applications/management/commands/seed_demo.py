"""Создание демонстрационных пользователей и заявок.

Использование:
    python manage.py seed_demo
"""

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import transaction

from applications.models import Application


USERS = [
    {
        "username": "admin",
        "password": "admin12345",
        "email": "admin@example.com",
        "first_name": "Главный",
        "last_name": "Администратор",
        "is_staff": True,
        "is_superuser": True,
    },
    {
        "username": "sysadmin",
        "password": "sysadmin12345",
        "email": "sysadmin@example.com",
        "first_name": "Иван",
        "last_name": "Системный",
        "is_staff": True,
        "is_superuser": False,
    },
    {
        "username": "user",
        "password": "user12345",
        "email": "user@example.com",
        "first_name": "Пётр",
        "last_name": "Пользователь",
        "is_staff": False,
        "is_superuser": False,
    },
]

SAMPLES = [
    {
        "title": "Не включается офисный компьютер",
        "description": "После отключения электричества ПК в кабинете 204 не включается, индикатор питания не горит.",
        "category": Application.Category.HARDWARE,
        "priority": Application.Priority.HIGH,
        "status": Application.Status.IN_PROGRESS,
        "assigned_to": "sysadmin",
    },
    {
        "title": "Не открывается корпоративная почта",
        "description": "При входе в Outlook появляется ошибка авторизации, пароль не подходит.",
        "category": Application.Category.SOFTWARE,
        "priority": Application.Priority.MEDIUM,
        "status": Application.Status.NEW,
    },
    {
        "title": "Нет доступа к сетевой папке отдела",
        "description": "Прошу выдать доступ к папке \\\\server\\finance для подготовки отчёта.",
        "category": Application.Category.ACCESS,
        "priority": Application.Priority.MEDIUM,
        "status": Application.Status.RESOLVED,
        "assigned_to": "admin",
        "resolution": "Пользователь добавлен в группу finance_read. Доступ проверен.",
    },
    {
        "title": "Медленно работает интернет",
        "description": "Скорость соединения упала до 1 Мбит/с, видеозвонки прерываются.",
        "category": Application.Category.NETWORK,
        "priority": Application.Priority.HIGH,
        "status": Application.Status.IN_PROGRESS,
        "assigned_to": "admin",
    },
    {
        "title": "Установить Microsoft Office",
        "description": "На новом ноутбуке отсутствует пакет офисных программ.",
        "category": Application.Category.SOFTWARE,
        "priority": Application.Priority.LOW,
        "status": Application.Status.NEW,
    },
    {
        "title": "Забыл пароль от учётной записи",
        "description": "Не могу войти в систему, прошу сбросить пароль.",
        "category": Application.Category.ACCESS,
        "priority": Application.Priority.CRITICAL,
        "status": Application.Status.CLOSED,
        "assigned_to": "sysadmin",
        "resolution": "Пароль сброшен, пользователь сменил его при первом входе.",
    },
    {
        "title": "Заменить картридж в принтере",
        "description": "Принтер HP LaserJet в кабинете 310 печатает с полосами.",
        "category": Application.Category.HARDWARE,
        "priority": Application.Priority.LOW,
        "status": Application.Status.REJECTED,
        "assigned_to": "sysadmin",
        "resolution": "Заявка отклонена: картридж заменён по плановому обслуживанию.",
    },
    {
        "title": "Настроить VPN для удалённой работы",
        "description": "Нужен доступ к внутренним ресурсам компании из дома.",
        "category": Application.Category.NETWORK,
        "priority": Application.Priority.MEDIUM,
        "status": Application.Status.NEW,
    },
]


class Command(BaseCommand):
    help = "Создаёт демонстрационных пользователей и заявки"

    @transaction.atomic
    def handle(self, *args, **options):
        users = {}
        for raw in USERS:
            data = dict(raw)
            password = data.pop("password")
            user, created = User.objects.get_or_create(
                username=data["username"],
                defaults=data,
            )
            if created:
                user.set_password(password)
                user.save(update_fields=["password"])
                self.stdout.write(self.style.SUCCESS(f"Создан пользователь {user.username} / {password}"))
            else:
                self.stdout.write(f"Пользователь {user.username} уже существует")
            users[user.username] = user

        if Application.objects.exists():
            self.stdout.write("Заявки уже есть, демо-данные не добавлены")
            return

        author = users["user"]
        for sample in SAMPLES:
            data = dict(sample)
            assigned_username = data.pop("assigned_to", None)
            data["assigned_to"] = users.get(assigned_username) if assigned_username else None
            Application.objects.create(created_by=author, **data)

        self.stdout.write(self.style.SUCCESS(f"Создано заявок: {len(SAMPLES)}"))
