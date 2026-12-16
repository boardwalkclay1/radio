#!/usr/bin/env python3

"""
BOARDWALK SKATE RADIO
PRIVATE ITUNES PURCHASE ASSISTANT

- Works on your Windows computer
- Uses your existing Apple sign-in
- Opens exact song purchase listings
- Prevents accidental repeat purchases
- Records purchases, failures and costs
- Exports CSV purchase logs
- Requires confirmation before marking purchased
"""

import argparse
import csv
import json
import sqlite3
import sys
import urllib.parse
import urllib.request
import webbrowser

from datetime import datetime, timezone
from pathlib import Path


BASE = Path(__file__).resolve().parent
LOG_DIR = BASE / "logs"
DATABASE = LOG_DIR / "purchases.db"

LOOKUP_URL = "https://itunes.apple.com/lookup"


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def connect():
    LOG_DIR.mkdir(parents=True, exist_ok=True)

    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row

    return db


def initialize():
    with connect() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                request_id TEXT,
                track_id TEXT NOT NULL,
                title TEXT NOT NULL,
                artist TEXT NOT NULL,
                album TEXT,
                purchase_url TEXT,
                listed_price REAL,
                actual_price REAL,
                customer_payment REAL,
                currency TEXT DEFAULT 'USD',
                receipt_reference TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL,
                completed_at TEXT,
                notes TEXT
            );

            CREATE INDEX IF NOT EXISTS
            idx_purchase_track
            ON purchases(track_id);

            CREATE INDEX IF NOT EXISTS
            idx_purchase_status
            ON purchases(status);

            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_unique_completed_track
            ON purchases(track_id)
            WHERE status = 'completed';
        """)


def lookup_song(track_id):
    if not str(track_id).isdigit():
        raise ValueError("Invalid track ID")

    parameters = urllib.parse.urlencode({
        "id": track_id,
        "country": "US"
    })

    request = urllib.request.Request(
        f"{LOOKUP_URL}?{parameters}",
        headers={"User-Agent": "BoardwalkJukebox/1.0"}
    )

    with urllib.request.urlopen(
        request,
        timeout=20
    ) as response:
        data = json.load(response)

    for song in data.get("results", []):
        if (
            song.get("kind") == "song"
            and str(song.get("trackId")) == str(track_id)
        ):
            return {
                "track_id": str(song["trackId"]),
                "title": song.get("trackName", ""),
                "artist": song.get("artistName", ""),
                "album": song.get("collectionName", ""),
                "price": song.get("trackPrice"),
                "currency": song.get("currency", "USD"),
                "url": song.get("trackViewUrl", "")
            }

    raise ValueError("Recording not found in iTunes")


def completed_purchase(track_id):
    with connect() as db:
        return db.execute("""
            SELECT *
            FROM purchases
            WHERE track_id = ?
              AND status = 'completed'
            LIMIT 1
        """, (str(track_id),)).fetchone()


def prepare_purchase(track_id, request_id=""):
    existing = completed_purchase(track_id)

    if existing:
        print("\nALREADY OWNED")
        print(f"Song: {existing['title']}")
        print(f"Artist: {existing['artist']}")
        print(f"Receipt: {existing['receipt_reference']}")
        print("No additional purchase needed.")
        return

    song = lookup_song(track_id)

    print("\n" + "=" * 50)
    print("BOARDWALK JUKEBOX PURCHASE ASSISTANT")
    print("=" * 50)

    print(f"Song: {song['title']}")
    print(f"Artist: {song['artist']}")
    print(f"Album: {song['album']}")
    print(f"Track ID: {song['track_id']}")
    print(f"Listed price: {song['price']} {song['currency']}")
    print(f"Purchase URL: {song['url']}")

    with connect() as db:
        pending = db.execute("""
            SELECT id
            FROM purchases
            WHERE track_id = ?
              AND status = 'pending'
            ORDER BY id DESC
            LIMIT 1
        """, (str(track_id),)).fetchone()

        if pending:
            task_id = pending["id"]
            print(f"\nExisting pending task: {task_id}")
        else:
            cursor = db.execute("""
                INSERT INTO purchases (
                    request_id,
                    track_id,
                    title,
                    artist,
                    album,
                    purchase_url,
                    listed_price,
                    currency,
                    status,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                request_id or None,
                song["track_id"],
                song["title"],
                song["artist"],
                song["album"],
                song["url"],
                song["price"],
                song["currency"],
                "pending",
                timestamp()
            ))

            task_id = cursor.lastrowid
