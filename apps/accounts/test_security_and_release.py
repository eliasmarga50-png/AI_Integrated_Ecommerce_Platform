"""
Security hardening, health check, RBAC, and backup/restore verification tests.
"""

from __future__ import annotations

import sqlite3
import tempfile
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from scripts.backup_and_restore import restore_sqlite

User = get_user_model()


class SecurityAndReleaseReadinessTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username="sec_customer",
            email="sec_customer@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
        )
        self.seller = User.objects.create_user(
            username="sec_seller",
            email="sec_seller@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )

    def test_health_endpoint_reports_up_without_secrets(self):
        res = self.client.get("/api/v1/health/")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["database"], "up")
        self.assertEqual(body["cache"], "up")
        self.assertNotIn("SECRET_KEY", str(body))

    def test_security_headers_and_throttling_configured(self):
        self.assertEqual(settings.X_FRAME_OPTIONS, "DENY")
        self.assertTrue(settings.SECURE_CONTENT_TYPE_NOSNIFF)
        self.assertTrue(settings.SESSION_COOKIE_HTTPONLY)
        self.assertTrue(len(settings.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"]) >= 2)

    def test_rbac_blocks_privilege_escalation(self):
        self.client.force_authenticate(user=self.customer)
        self.assertEqual(self.client.get("/api/v1/ai/admin/analytics/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/ai/seller/insights/").status_code, 403)

        self.client.force_authenticate(user=self.seller)
        self.assertEqual(self.client.get("/api/v1/ai/admin/analytics/").status_code, 403)

    def test_upload_validation_rejects_malicious_text_payload(self):
        fake = SimpleUploadedFile("exploit.html", b"<script>alert(1)</script>", content_type="text/html")
        res = self.client.post("/api/v1/ai/visual-search/", {"image": fake}, format="multipart")
        self.assertEqual(res.status_code, 400)

    def test_sqlite_backup_integrity_and_restore(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            src = Path(tmpdir) / "src.sqlite3"
            restored = Path(tmpdir) / "restored.sqlite3"
            src_conn = sqlite3.connect(src)
            try:
                src_conn.execute("CREATE TABLE sample (id INTEGER PRIMARY KEY, val TEXT)")
                src_conn.execute("INSERT INTO sample (val) VALUES ('ok')")
                src_conn.commit()
            finally:
                src_conn.close()

            restore_sqlite(src, restored)
            self.assertTrue(restored.exists())
            res_conn = sqlite3.connect(restored)
            try:
                row = res_conn.execute("SELECT val FROM sample").fetchone()
                self.assertEqual(row[0], "ok")
            finally:
                res_conn.close()
