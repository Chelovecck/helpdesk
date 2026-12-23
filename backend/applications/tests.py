from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Application


class AuthApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user("user1", password="secret12345")

    def test_login_and_me(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "user1", "password": "secret12345"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "user1")

        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertFalse(me.data["is_staff"])

    def test_login_with_wrong_password(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "user1", "password": "wrong"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_register(self):
        response = self.client.post(
            "/api/auth/register/",
            {"username": "newbie", "password": "secret12345", "email": "n@example.com"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="newbie").exists())


class ApplicationApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user("worker", password="secret12345")
        self.other = User.objects.create_user("other", password="secret12345")
        self.admin = User.objects.create_user("admin1", password="secret12345", is_staff=True)

        self.own = Application.objects.create(
            title="Своя заявка",
            description="Описание",
            created_by=self.user,
        )
        self.foreign = Application.objects.create(
            title="Чужая заявка",
            description="Описание",
            created_by=self.other,
        )

    def test_user_sees_only_own_applications(self):
        self.client.force_authenticate(self.user)
        response = self.client.get("/api/applications/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], self.own.id)

    def test_user_cannot_open_foreign_application(self):
        self.client.force_authenticate(self.user)
        response = self.client.get(f"/api/applications/{self.foreign.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_user_cannot_change_status(self):
        self.client.force_authenticate(self.user)
        response = self.client.patch(
            f"/api/applications/{self.own.id}/",
            {"status": Application.Status.CLOSED, "title": "Обновлено"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.own.refresh_from_db()
        self.assertEqual(self.own.status, Application.Status.NEW)
        self.assertEqual(self.own.title, "Обновлено")

    def test_admin_sees_all_and_can_update(self):
        self.client.force_authenticate(self.admin)
        listing = self.client.get("/api/applications/")
        self.assertEqual(listing.data["count"], 2)

        response = self.client.patch(
            f"/api/applications/{self.own.id}/",
            {
                "status": Application.Status.RESOLVED,
                "assigned_to": self.admin.id,
                "resolution": "Готово",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Application.Status.RESOLVED)
        self.assertEqual(response.data["assigned_to"]["username"], "admin1")
        self.assertEqual(response.data["title"], "Своя заявка")

    def test_admin_take_application(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(f"/api/applications/{self.own.id}/take/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Application.Status.IN_PROGRESS)
        self.assertEqual(response.data["assigned_to"]["id"], self.admin.id)

    def test_stats_forbidden_for_regular_user(self):
        self.client.force_authenticate(self.user)
        response = self.client.get("/api/applications/stats/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_stats_for_admin(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/applications/stats/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total"], 2)

    def test_filtering_and_search(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/applications/?search=Чужая")
        self.assertEqual(response.data["count"], 1)
        response = self.client.get("/api/applications/?status=new")
        self.assertEqual(response.data["count"], 2)
