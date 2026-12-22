"""Tests for SQLite and MongoDB backup & restoration procedures."""

from pathlib import Path
import sqlite3
import tempfile
import mongomock
from django.test import SimpleTestCase

from apps.mongodb.backup import (
    backup_mongodb_collections,
    backup_sqlite_database,
    restore_sqlite_backup,
)
from apps.mongodb.conventions import Collections


class DatabaseBackupTests(SimpleTestCase):
    def test_sqlite_backup_and_verified_restore(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            src = tmp_path / "source.sqlite3"
            conn = sqlite3.connect(str(src))
            conn.execute("CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT)")
            conn.execute("INSERT INTO items (name) VALUES ('Coffee')")
            conn.commit()
            conn.close()

            manifest = backup_sqlite_database(src, tmp_path / "backups")
            self.assertTrue(Path(manifest.backup_path).exists())

            restored = tmp_path / "restored.sqlite3"
            restore_sqlite_backup(Path(manifest.backup_path), restored, manifest.sha256)
            rconn = sqlite3.connect(str(restored))
            rows = rconn.execute("SELECT name FROM items").fetchall()
            rconn.close()
            self.assertEqual(rows, [("Coffee",)])

    def test_mongodb_collection_backup(self):
        db = mongomock.MongoClient()["backup_test_db"]
        db[Collections.USERS].insert_one({"username": "u1", "email": "u1@e.com"})
        with tempfile.TemporaryDirectory() as tmp:
            manifest = backup_mongodb_collections(db, Path(tmp))
            self.assertEqual(manifest.record_counts[Collections.USERS], 1)
            self.assertTrue((Path(manifest.backup_path) / "users.json").exists())
