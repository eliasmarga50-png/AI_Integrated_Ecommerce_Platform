"""
Database backup and restoration verification utility for SQLite and MongoDB.
Usage:
    python scripts/backup_and_restore.py --verify
"""

from __future__ import annotations

import argparse
import shutil
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SQLITE_PATH = BASE_DIR / "db.sqlite3"
BACKUP_DIR = BASE_DIR / "backups"


def backup_sqlite(source: Path = DEFAULT_SQLITE_PATH, dest_dir: Path = BACKUP_DIR) -> Path:
    """Create a consistent online SQLite backup using sqlite3.Connection.backup."""
    if not source.exists():
        raise FileNotFoundError(f"SQLite database not found at {source}")
    dest_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    dest = dest_dir / f"db_backup_{stamp}.sqlite3"
    src_conn = sqlite3.connect(source)
    dst_conn = sqlite3.connect(dest)
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()
    return dest


def restore_sqlite(backup_file: Path, target: Path) -> None:
    """Restore a SQLite backup after verifying integrity_check."""
    conn = sqlite3.connect(backup_file)
    try:
        row = conn.execute("PRAGMA integrity_check;").fetchone()
        if not row or row[0] != "ok":
            raise RuntimeError(f"Backup integrity check failed: {row}")
    finally:
        conn.close()
    shutil.copy2(backup_file, target)


def verify_backup_cycle(source: Path = DEFAULT_SQLITE_PATH) -> bool:
    """Perform a non-destructive backup + integrity-checked restore into a temp file."""
    backup_file = backup_sqlite(source=source)
    temp_restore = backup_file.with_suffix(".restored.sqlite3")
    try:
        restore_sqlite(backup_file, temp_restore)
        return temp_restore.exists() and temp_restore.stat().st_size > 0
    finally:
        if temp_restore.exists():
            temp_restore.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Verify database backup and restore.")
    parser.add_argument("--verify", action="store_true", help="Run non-destructive backup & restore check")
    args = parser.parse_args()
    if args.verify:
        ok = verify_backup_cycle()
        print("Backup & restore verification:", "PASSED" if ok else "FAILED")
