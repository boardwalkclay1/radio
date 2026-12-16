#!/usr/bin/env python3

"""
BOARDWALK SKATE RADIO
SONG FINDER

Search iTunes, find exact recordings,
and send selected songs to the buyer.
"""

import argparse
import json
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent

SEARCH_URL = "https://itunes.apple.com/search"
LOOKUP_URL = "https://itunes.apple.com/lookup"


def fetch_json(url, parameters):
    query = urllib.parse.urlencode(parameters)
    address = f"{url}?{query}"

    request = urllib.request.Request(
        address,
        headers={
            "User-Agent": "BoardwalkJukebox/1.0",
            "Accept": "application/json"
        }
    )

    with urllib.request.urlopen(
        request,
        timeout=20
    ) as response:
        return json.load(response)


def normalize(song):
    return {
        "track_id": str(song.get("trackId", "")),
        "title": song.get("trackName", ""),
        "artist": song.get("artistName", ""),
        "album": song.get("collectionName", ""),
        "genre": song.get("primaryGenreName", ""),
        "price": song.get("trackPrice"),
        "currency": song.get("currency", "USD"),
        "purchase_url": song.get("trackViewUrl", "")
    }


def search_songs(query):
    data = fetch_json(
        SEARCH_URL,
        {
            "term": query,
            "media": "music",
            "entity": "song",
            "country": "US",
            "limit": 25
        }
    )

    return [
        normalize(song)
        for song in data.get("results", [])
        if song.get("kind") == "song"
        and song.get("trackId")
    ]


def lookup_song(track_id):
    if not str(track_id).isdigit():
        raise ValueError("Invalid iTunes track ID")

    data = fetch_json(
        LOOKUP_URL,
        {
            "id": track_id,
            "country": "US"
        }
    )

    for song in data.get("results", []):
        if (
            song.get("kind") == "song"
            and str(song.get("trackId")) == str(track_id)
        ):
            return normalize(song)

    raise ValueError("Recording not found")


def send_to_buyer(track_id, request_id=""):
    buyer = BASE / "itunes-buyer.py"

    if not buyer.exists():
        raise FileNotFoundError("itunes-buyer.py is missing")

    command = [
        sys.executable,
        str(buyer),
        "prepare",
        str(track_id)
    ]

    if request_id:
        command.extend(["--request-id", request_id])

    return subprocess.call(command)


def main():
    parser = argparse.ArgumentParser(
        description="Boardwalk Jukebox Song Finder"
    )

    commands = parser.add_subparsers(
        dest="command",
        required=True
    )

    search_parser = commands.add_parser("search")
    search_parser.add_argument("query", nargs="+")

    lookup_parser = commands.add_parser("lookup")
    lookup_parser.add_argument("track_id")

    buy_parser = commands.add_parser("buy")
    buy_parser.add_argument("track_id")
    buy_parser.add_argument("--request-id", default="")

    args = parser.parse_args()

    if args.command == "search":
        songs = search_songs(" ".join(args.query))

        for index, song in enumerate(songs, 1):
            print(
                f"{index}. {song['artist']} - "
                f"{song['title']}"
            )
            print(f"   Album: {song['album']}")
            print(f"   Track ID: {song['track_id']}")
            print(
                f"   Price: {song['price']} "
                f"{song['currency']}"
            )
            print()

    elif args.command == "lookup":
        song = lookup_song(args.track_id)
        print(json.dumps(song, indent=2))

    elif args.command == "buy":
        return send_to_buyer(
            args.track_id,
            args.request_id
        )

    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr)
        sys.exit(1)
