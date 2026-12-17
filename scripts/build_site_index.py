import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import deque
from datetime import datetime, timezone
from pathlib import Path

API_KEY = os.environ.get("GOOGLE_DRIVE_API_KEY")
if not API_KEY:
    raise SystemExit("Missing GOOGLE_DRIVE_API_KEY environment variable")

GALLERY_ROOT_ID = "1wmSbw2Klg-AmOL0kczy5q4SszjVMmaQB"
LOGOS_FOLDER_ID = "1EAz-Ix8TmKGHKdoKy9yXZB045vZyjXot"
ACTIVITIES_FILE_ID = "1hYYgzZEM-t9kzh6oIrL7xESHEWE7XdVF"
FOLDER_MIME = "application/vnd.google-apps.folder"


def drive_get(url, params):
    params["key"] = API_KEY
    request_url = f"{url}?{urllib.parse.urlencode(params)}"
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request_url, timeout=30) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                detail = error.read().decode("utf-8", errors="replace")
                raise RuntimeError(f"Drive API HTTP {error.code}: {detail}") from error
            time.sleep(2 ** attempt)


def list_folder(folder_id):
    files = []
    page_token = None
    while True:
        params = {
            "q": f"'{folder_id}' in parents and trashed = false",
            "fields": "nextPageToken,files(id,name,mimeType,modifiedTime)",
            "pageSize": 1000,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page_token:
            params["pageToken"] = page_token
        payload = json.loads(drive_get("https://www.googleapis.com/drive/v3/files", params))
        files.extend(payload.get("files", []))
        page_token = payload.get("nextPageToken")
        if not page_token:
            return files


def build_gallery():
    queue = deque([(GALLERY_ROOT_ID, "", [], [])])
    photos = []
    folders = {}
    while queue:
        folder_id, event, path, parent_ids = queue.popleft()
        for item in list_folder(folder_id):
            if item["mimeType"] == FOLDER_MIME:
                child_path = [*path, item["name"]]
                child_parent_ids = [*parent_ids, folder_id]
                queue.append((item["id"], item["name"], child_path, child_parent_ids))
                folders[item["id"]] = {
                    "id": item["id"],
                    "label": " / ".join(child_path),
                    "parentId": folder_id,
                }
            elif item["mimeType"].startswith("image/"):
                photos.append({
                    "id": item["id"],
                    "name": item["name"],
                    "modifiedTime": item.get("modifiedTime"),
                    "event": event or item["name"],
                    "folderIds": [*parent_ids, folder_id],
                })
    parent_ids = {folder["parentId"] for folder in folders.values()}
    leaf_folders = [folder for folder_id, folder in folders.items() if folder_id not in parent_ids]
    photos.sort(key=lambda photo: (photo.get("modifiedTime") or "", photo["name"]), reverse=True)
    leaf_folders.sort(key=lambda folder: folder["label"].casefold())
    return photos, leaf_folders


def build_logos():
    return {
        item["name"].lower(): item["id"]
        for item in list_folder(LOGOS_FOLDER_ID)
        if item["mimeType"].startswith("image/")
    }


def main():
    gallery, folders = build_gallery()
    activities = json.loads(drive_get(
        f"https://www.googleapis.com/drive/v3/files/{ACTIVITIES_FILE_ID}",
        {"alt": "media"},
    ))
    if not isinstance(activities, list):
        raise RuntimeError("Activities file must contain a JSON array")

    index = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "gallery": gallery,
        "folders": folders,
        "activities": activities,
        "logos": build_logos(),
    }
    output = Path("data/site-index.json")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {output}: {len(gallery)} photos, {len(folders)} albums, {len(index['logos'])} logos")


if __name__ == "__main__":
    main()
