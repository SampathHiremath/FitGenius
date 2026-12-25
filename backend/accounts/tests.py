"""
Phase 2 automated tests covering custom User model, JWT auth, rotation,
logout blacklisting, profile updates, photo upload validation, password reset,
and role-based permission helpers.
"""
import io
import re
import tempfile

from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APIRequestFactory, APITestCase

from .models import User
from .permissions import IsAdmin, IsAdminOrTrainer, IsMember, IsOwnerOrAdmin, IsTrainer


def make_test_image(fmt="PNG", name="avatar.png", size=(64, 64)):
    buffer = io.BytesIO()
    image = Image.new("RGB", size, color=(16, 185, 129))
    image.save(buffer, format=fmt)
    buffer.seek(0)
    content_type = f"image/{fmt.lower()}"
    return SimpleUploadedFile(name, buffer.read(), content_type=content_type)


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    MEDIA_ROOT=tempfile.gettempdir(),
)
class AuthenticationAndProfileTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("accounts:register")
        self.login_url = reverse("accounts:login")
        self.refresh_url = reverse("accounts:token-refresh")
        self.logout_url = reverse("accounts:logout")
        self.profile_url = reverse("accounts:profile")
        self.photo_delete_url = reverse("accounts:profile-photo-delete")
        self.change_password_url = reverse("accounts:change-password")
        self.forgot_password_url = reverse("accounts:forgot-password")
        self.reset_password_url = reverse("accounts:reset-password")

        self.member = User.objects.create_user(
            email="member@fitgenius.test",
            first_name="Maya",
            last_name="Patel",
            password="StrongPassword!123",
            role=User.Role.MEMBER,
        )
        self.trainer = User.objects.create_user(
            email="trainer@fitgenius.test",
            first_name="Arjun",
            last_name="Rao",
            password="StrongPassword!123",
            role=User.Role.TRAINER,
        )
        self.admin = User.objects.create_superuser(
            email="admin@fitgenius.test",
            first_name="Sam",
            last_name="Admin",
            password="StrongPassword!123",
        )

    def _auth_header(self, access_token):
        return {"HTTP_AUTHORIZATION": f"Bearer {access_token}"}

    def _login(self, email, password="StrongPassword!123"):
        return self.client.post(self.login_url, {"email": email, "password": password}, format="json")

    def test_register_forces_member_role_and_returns_tokens(self):
        payload = {
            "email": "NewUser@FitGenius.test",
            "first_name": "Alex",
            "last_name": "Kim",
            "phone": "555-0100",
            "password": "ValidPassword!99",
            "password_confirm": "ValidPassword!99",
            "role": "admin",  # attempt privilege escalation
        }
        res = self.client.post(self.register_url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["user"]["email"], "newuser@fitgenius.test")
        self.assertEqual(res.data["user"]["role"], User.Role.MEMBER)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_register_rejects_duplicate_email_and_mismatched_passwords(self):
        dup = self.client.post(
            self.register_url,
            {
                "email": "member@fitgenius.test",
                "first_name": "Dup",
                "last_name": "User",
                "password": "ValidPassword!99",
                "password_confirm": "ValidPassword!99",
            },
            format="json",
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        mismatch = self.client.post(
            self.register_url,
            {
                "email": "other@fitgenius.test",
                "first_name": "Other",
                "last_name": "User",
                "password": "ValidPassword!99",
                "password_confirm": "DifferentPassword!99",
            },
            format="json",
        )
        self.assertEqual(mismatch.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_returns_jwt_and_rejects_bad_password(self):
        ok = self._login("member@fitgenius.test")
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertIn("access", ok.data)
        self.assertIn("refresh", ok.data)
        self.assertEqual(ok.data["user"]["role"], "member")

        bad = self._login("member@fitgenius.test", password="WrongPassword")
        self.assertEqual(bad.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_token_refresh_rotates_and_blacklists_old_token(self):
        login_res = self._login("member@fitgenius.test")
        old_refresh = login_res.data["refresh"]

        ref = self.client.post(self.refresh_url, {"refresh": old_refresh}, format="json")
        self.assertEqual(ref.status_code, status.HTTP_200_OK)
        self.assertIn("access", ref.data)
        self.assertIn("refresh", ref.data)

        reuse = self.client.post(self.refresh_url, {"refresh": old_refresh}, format="json")
        self.assertEqual(reuse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_blacklists_refresh_token(self):
        login_res = self._login("member@fitgenius.test")
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        out = self.client.post(
            self.logout_url,
            {"refresh": refresh},
            format="json",
            **self._auth_header(access),
        )
        self.assertEqual(out.status_code, status.HTTP_200_OK)

        reuse = self.client.post(self.refresh_url, {"refresh": refresh}, format="json")
        self.assertEqual(reuse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_requires_auth_and_prevents_role_change(self):
        unauth = self.client.get(self.profile_url)
        self.assertEqual(unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        access = self._login("member@fitgenius.test").data["access"]
        res = self.client.patch(
            self.profile_url,
            {"first_name": "Maya Updated", "bio": "Focused on strength.", "role": "admin"},
            format="json",
            **self._auth_header(access),
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["first_name"], "Maya Updated")
        self.assertEqual(res.data["user"]["role"], User.Role.MEMBER)

    def test_profile_photo_upload_validation_and_delete(self):
        access = self._login("member@fitgenius.test").data["access"]

        # Valid PNG upload succeeds
        img = make_test_image()
        ok = self.client.patch(
            self.profile_url,
            {"profile_photo": img},
            format="multipart",
            **self._auth_header(access),
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(ok.data["user"]["profile_photo_url"])

        # Fake image payload is rejected
        fake = SimpleUploadedFile("evil.png", b"not-a-real-image", content_type="image/png")
        bad = self.client.patch(
            self.profile_url,
            {"profile_photo": fake},
            format="multipart",
            **self._auth_header(access),
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Delete removes photo
        deleted = self.client.delete(self.photo_delete_url, **self._auth_header(access))
        self.assertEqual(deleted.status_code, status.HTTP_200_OK)
        self.assertIsNone(deleted.data["user"]["profile_photo_url"])

    def test_change_password_flow(self):
        access = self._login("member@fitgenius.test").data["access"]

        wrong = self.client.post(
            self.change_password_url,
            {
                "old_password": "Nope!",
                "new_password": "NewStrongPassword!456",
                "new_password_confirm": "NewStrongPassword!456",
            },
            format="json",
            **self._auth_header(access),
        )
        self.assertEqual(wrong.status_code, status.HTTP_400_BAD_REQUEST)

        ok = self.client.post(
            self.change_password_url,
            {
                "old_password": "StrongPassword!123",
                "new_password": "NewStrongPassword!456",
                "new_password_confirm": "NewStrongPassword!456",
            },
            format="json",
            **self._auth_header(access),
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self._login("member@fitgenius.test", password="NewStrongPassword!456").status_code,
            status.HTTP_200_OK,
        )

    def test_forgot_and_reset_password_workflow(self):
        # Unknown email returns identical 200 message without sending email
        unknown = self.client.post(
            self.forgot_password_url, {"email": "ghost@fitgenius.test"}, format="json"
        )
        self.assertEqual(unknown.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 0)

        # Known email sends reset link
        req = self.client.post(
            self.forgot_password_url, {"email": "member@fitgenius.test"}, format="json"
        )
        self.assertEqual(req.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        match = re.search(r"/reset-password/([^/\s]+)/([^/\s]+)", mail.outbox[0].body)
        self.assertIsNotNone(match)
        uid, token = match.group(1), match.group(2)

        # Reset succeeds
        confirm = self.client.post(
            self.reset_password_url,
            {
                "uid": uid,
                "token": token,
                "new_password": "ResetPassword!789",
                "new_password_confirm": "ResetPassword!789",
            },
            format="json",
        )
        self.assertEqual(confirm.status_code, status.HTTP_200_OK)

        # Reusing the same token fails
        reuse = self.client.post(
            self.reset_password_url,
            {
                "uid": uid,
                "token": token,
                "new_password": "AnotherPassword!789",
                "new_password_confirm": "AnotherPassword!789",
            },
            format="json",
        )
        self.assertEqual(reuse.status_code, status.HTTP_400_BAD_REQUEST)

        # New password works for login
        self.assertEqual(
            self._login("member@fitgenius.test", password="ResetPassword!789").status_code,
            status.HTTP_200_OK,
        )

    def test_rbac_permission_classes(self):
        factory = APIRequestFactory()

        def make_req(user):
            r = factory.get("/")
            r.user = user
            return r

        self.assertTrue(IsAdmin().has_permission(make_req(self.admin), None))
        self.assertFalse(IsAdmin().has_permission(make_req(self.trainer), None))
        self.assertFalse(IsAdmin().has_permission(make_req(self.member), None))

        self.assertTrue(IsTrainer().has_permission(make_req(self.trainer), None))
        self.assertFalse(IsTrainer().has_permission(make_req(self.member), None))

        self.assertTrue(IsMember().has_permission(make_req(self.member), None))
        self.assertFalse(IsMember().has_permission(make_req(self.trainer), None))

        self.assertTrue(IsAdminOrTrainer().has_permission(make_req(self.admin), None))
        self.assertTrue(IsAdminOrTrainer().has_permission(make_req(self.trainer), None))
        self.assertFalse(IsAdminOrTrainer().has_permission(make_req(self.member), None))

        owner_perm = IsOwnerOrAdmin()
        self.assertTrue(owner_perm.has_object_permission(make_req(self.member), None, self.member))
        self.assertFalse(owner_perm.has_object_permission(make_req(self.member), None, self.trainer))
        self.assertTrue(owner_perm.has_object_permission(make_req(self.admin), None, self.member))
