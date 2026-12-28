import base64
from contextlib import contextmanager
from io import BytesIO
import os
import sqlite3
from pathlib import Path

from PIL import Image

DATABASE_PATH = Path(os.environ.get(
    "HANDWRITING_DB_PATH",
    str(Path(__file__).resolve().parent / "predictions.sqlite3"),
))


@contextmanager
def _connect():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def init_db():
    with _connect() as connection:
        existing = connection.execute(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'predictions'"
        ).fetchone()
        if existing is None:
            connection.execute("""
                CREATE TABLE predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    mode TEXT NOT NULL CHECK (mode IN ('digit', 'character', 'word')),
                    label TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    filename TEXT,
                    image_mime TEXT NOT NULL DEFAULT 'image/jpeg',
                    image BLOB NOT NULL,
                    image_thumbnail BLOB,
                    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                )
            """)
            return
        columns = {row["name"] for row in connection.execute("PRAGMA table_info(predictions)")}
        if "image_mime" not in columns:
            connection.execute(
                "ALTER TABLE predictions ADD COLUMN image_mime TEXT NOT NULL DEFAULT 'image/jpeg'"
            )
        if "image_thumbnail" not in columns:
            connection.execute("ALTER TABLE predictions ADD COLUMN image_thumbnail BLOB")
        if "'word'" not in existing["sql"]:
            connection.execute("""
                CREATE TABLE predictions_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    mode TEXT NOT NULL CHECK (mode IN ('digit', 'character', 'word')),
                    label TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    filename TEXT,
                    image_mime TEXT NOT NULL DEFAULT 'image/jpeg',
                    image BLOB NOT NULL,
                    image_thumbnail BLOB,
                    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                )
            """)
            connection.execute("""
                INSERT INTO predictions_new
                    (id, mode, label, confidence, filename, image_mime, image, image_thumbnail, created_at)
                SELECT id, mode, label, confidence, filename, image_mime, image, image_thumbnail, created_at
                FROM predictions
            """)
            connection.execute("DROP TABLE predictions")
            connection.execute("ALTER TABLE predictions_new RENAME TO predictions")


def create_prediction(mode, label, confidence, image_bytes, filename, image_mime):
    with Image.open(BytesIO(image_bytes)) as source:
        thumbnail = source.convert("RGB")
        thumbnail.thumbnail((96, 96))
        output = BytesIO()
        thumbnail.save(output, format="JPEG", quality=65, optimize=True)
    with _connect() as connection:
        cursor = connection.execute(
            "INSERT INTO predictions "
            "(mode, label, confidence, filename, image_mime, image, image_thumbnail) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (mode, label, confidence, Path(filename).name[:255], image_mime,
             image_bytes, output.getvalue()),
        )
        return cursor.lastrowid


def get_history(query="", mode=""):
    conditions = []
    values = []
    if query:
        conditions.append("label LIKE ?")
        values.append(f"%{query}%")
    if mode:
        conditions.append("mode = ?")
        values.append(mode)
    where = f" WHERE {' AND '.join(conditions)}" if conditions else ""
    with _connect() as connection:
        total = connection.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
        rows = connection.execute(
            "SELECT id, mode, label, confidence, filename, image_mime, image, image_thumbnail, created_at "
            f"FROM predictions{where} ORDER BY id DESC LIMIT 200",
            values,
        ).fetchall()
    items = [
        {
            "id": row["id"],
            "mode": row["mode"],
            "label": row["label"],
            "confidence": row["confidence"],
            "filename": row["filename"],
            "image_data": (
                "data:image/jpeg;base64," + base64.b64encode(row["image_thumbnail"]).decode("ascii")
                if row["image_thumbnail"] is not None
                else f"data:{row['image_mime']};base64:" + base64.b64encode(row["image"]).decode("ascii")
            ),
            "created_at": row["created_at"],
        }
        for row in rows
    ]
    return {"total": total, "count": len(items), "items": items}


def clear_history():
    with _connect() as connection:
        connection.execute("DELETE FROM predictions")
