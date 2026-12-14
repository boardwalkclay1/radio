import json
import subprocess
import urllib.request
from pathlib import Path

# ==========================================
# BOARDWALK SKATE RADIO
# AUTOMATIC VIDEO CONVERTER
# ==========================================

SOURCE_JSON = Path("data/backgrounds2.json")
OUTPUT_JSON = Path("data/backgrounds2.json")

OUTPUT_DIR = Path("converted-videos")
DOWNLOAD_DIR = Path("original-videos")

# GitHub repository containing the videos
RELEASE_REPO = "boardwalkclay1/boardwalkclay"
RELEASE_TAG = "mobile-backgrounds"

DESKTOP_WIDTH = 1280
DESKTOP_HEIGHT = 720

MOBILE_WIDTH = 640
MOBILE_HEIGHT = 360

OUTPUT_DIR.mkdir(exist_ok=True)
DOWNLOAD_DIR.mkdir(exist_ok=True)


def run(command):
    subprocess.run(command, check=True)


def download_video(url, destination):

    if destination.exists():
        print(f"Already downloaded: {destination.name}")
        return

    print(f"Downloading: {destination.name}")

    urllib.request.urlretrieve(
        url,
        destination
    )


def convert_video(source, destination, width, height, crf):

    if destination.exists():
        print(f"Already converted: {destination.name}")
        return

    print(f"Converting: {destination.name}")

    # Fit within target dimensions without stretching.
    # Preserve original aspect ratio.
    video_filter = (
        f"scale={width}:{height}:"
        "force_original_aspect_ratio=decrease:"
        "force_divisible_by=2,"
        "setsar=1"
    )

    command = [
        "ffmpeg",
        "-y",
        "-i", str(source),

        "-map", "0:v:0",

        "-vf", video_filter,

        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", str(crf),

        "-pix_fmt", "yuv420p",

        "-an",

        "-movflags", "+faststart",

        str(destination)
    ]

    run(command)


def upload_video(path):

    print(f"Uploading: {path.name}")

    run([
        "gh",
        "release",
        "upload",
        RELEASE_TAG,
        str(path),
        "--repo",
        RELEASE_REPO,
        "--clobber"
    ])


def release_url(filename):

    return (
        f"https://github.com/{RELEASE_REPO}"
        f"/releases/download/{RELEASE_TAG}/{filename}"
    )


def main():

    if not SOURCE_JSON.exists():
        raise FileNotFoundError(
            f"Missing {SOURCE_JSON}"
        )

    with SOURCE_JSON.open(
        "r",
        encoding="utf-8"
    ) as file:

        config = json.load(file)

    videos = config.get("backgrounds", [])

    if not videos:
        print("No videos found.")
        return

    # Create release if it does not exist.
    result = subprocess.run(
        [
            "gh", "release", "view",
            RELEASE_TAG,
            "--repo", RELEASE_REPO
        ],
        capture_output=True
    )

    if result.returncode != 0:

        run([
            "gh", "release", "create",
            RELEASE_TAG,
            "--repo", RELEASE_REPO,
            "--title", "Boardwalk Skate Radio Mobile Videos",
            "--notes", "Optimized background videos"
        ])

    converted = []

    for video in videos:

        name = video.get("name", "video")
        source_url = video.get("src")

        if not source_url:
            continue

        filename = source_url.split("/")[-1]

        source_path = DOWNLOAD_DIR / filename

        safe_name = Path(filename).stem

        desktop_name = f"{safe_name}-desktop.mp4"
        mobile_name = f"{safe_name}-mobile.mp4"

        desktop_path = OUTPUT_DIR / desktop_name
        mobile_path = OUTPUT_DIR / mobile_name

        try:

            download_video(
                source_url,
                source_path
            )

            # Desktop version
            convert_video(
                source_path,
                desktop_path,
                DESKTOP_WIDTH,
                DESKTOP_HEIGHT,
                25
            )

            # Mobile version
            convert_video(
                source_path,
                mobile_path,
                MOBILE_WIDTH,
                MOBILE_HEIGHT,
                28
            )

            upload_video(desktop_path)
            upload_video(mobile_path)

            converted.append({
                "name": name,
                "src": release_url(desktop_name),
                "mobile": release_url(mobile_name),
                "type": "video/mp4"
            })

            print(f"Finished: {name}")

        except Exception as error:

            print(f"Failed: {name}")
            print(error)

    if not converted:
        print("No videos converted successfully.")
        return

    new_config = {
        "type": "video",
        "backgrounds": converted
    }

    with OUTPUT_JSON.open(
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            new_config,
            file,
            indent=2
        )

    print("\nConversion complete!")
    print(f"Updated: {OUTPUT_JSON}")


if __name__ == "__main__":
    main()
