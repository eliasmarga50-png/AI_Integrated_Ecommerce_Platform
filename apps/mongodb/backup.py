"""Database backup and restoration utilities for SQLite and MongoDB."""

from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import sqlite3
from typing import Any

from bson import json_util
from apps.mongodb.conventions import Collections, utc_now


@dataclass(frozen=True)
class BackupManifest:
    """Metadata and SHA-256 checksum for a database backup."""

    backup_path: str
    sha256: str
    created_at_iso: str
    record_counts: dict[str, int]


def compute_sha256(file_path: Path) -> str:
    """Compute SHA-256 digest of a file."""
    digest = hashlib.sha256()
    with file_path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def backup_sqlite_database(source_db: Path, backup_dir: Path) -> BackupManifest:
    """Create a consistent SQLite hot backup and write a SHA-256 manifest."""
    if not source_db.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {source_db}")

    backup_dir.mkdir(parents=True, exist_ok=True)
    timestamp = utc_now().strftime("%Y%m%dT%H%M%SZ")
    dest_path = backup_dir / f"sqlite_backup_{timestamp}.sqlite3"

    src_conn = sqlite3.connect(str(source_db))
    dst_conn = sqlite3.connect(str(dest_path))
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()

    checksum = compute_sha256(dest_path)
    manifest = BackupManifest(
        backup_path=str(dest_path),
        sha256=checksum,
        created_at_iso=utc_now().isoformat(),
        record_counts={"sqlite_bytes": dest_path.stat().st_size},
    )
    (backup_dir / f"sqlite_backup_{timestamp}.manifest.json").write_text(
        json.dumps(manifest.__dict__, indent=2), encoding="utf-8"
    )
    return manifest


def restore_sqlite_backup(backup_path: Path, target_db: Path, expected_sha256: str) -> None:
    """Verify checksum and restore a SQLite backup safely."""
    actual = compute_sha256(backup_path)
    if actual != expected_sha256:
        raise ValueError("Backup checksum mismatch; aborting restoration.")
    src_conn = sqlite3.connect(str(backup_path))
    dst_conn = sqlite3.connect(str(target_db))
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()


def backup_mongodb_collections(db: Any, backup_dir: Path) -> BackupManifest:
    """Export all MongoDB collections to Extended JSON files with counts."""
    backup_dir.mkdir(parents=True, exist_ok=True)
    timestamp = utc_now().strftime("%Y%m%dT%H%M%SZ")
    target_dir = backup_dir / f"mongo_backup_{timestamp}"
    target_dir.mkdir(parents=True, exist_ok=True)

    counts: dict[str, int] = {}
    for collection in Collections.all():
        docs = list(db[collection].find({}))
        counts[collection] = len(docs)
        out_file = target_dir / f"{collection}.json"
        out_file.write_text(json_util.dumps(docs, indent=2), encoding="utf-8")

    manifest_file = target_dir / "manifest.json"
    manifest_file.write_text(
        json.dumps({"created_at": utc_now().isoformat(), "counts": counts}, indent=2),
        encoding="utf-8",
    )
    return BackupManifest(
        backup_path=str(target_dir),
        sha256=compute_sha256(manifest_file),
        created_at_iso=utc_now().isoformat(),
        record_counts=counts,
    )
