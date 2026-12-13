import json
import os
import re
import uuid
from pathlib import Path


def documents_dir() -> Path:
    path = Path(os.environ.get("DAAMA_DOCUMENTS_DIR", "/data/documents"))
    path.mkdir(parents=True, exist_ok=True)
    return path


def _manifest_path() -> Path:
    return documents_dir() / "manifest.json"


def _load_manifest() -> dict:
    path = _manifest_path()
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _save_manifest(manifest: dict) -> None:
    _manifest_path().write_text(json.dumps(manifest, indent=2), encoding="utf-8")


def store_upload(patient_id: str, filename: str, content_type: str | None, data: bytes) -> dict:
    stored_id = str(uuid.uuid4())
    suffix = Path(filename).suffix.lstrip(".").lower()
    suffix = re.sub(r"[^a-z0-9]", "", suffix)[:10]
    stored_name = stored_id + (f".{suffix}" if suffix else "")
    (documents_dir() / stored_name).write_bytes(data)
    record = {
        "id": stored_id,
        "name": Path(filename).name[:300] or "Document",
        "type": (content_type or "application/octet-stream")[:160],
        "size": len(data),
        "patient_id": patient_id,
        "filename": stored_name,
    }
    manifest = _load_manifest()
    manifest[stored_id] = record
    _save_manifest(manifest)
    return {
        "id": stored_id,
        "name": record["name"],
        "type": record["type"],
        "size": record["size"],
        "url": f"/api/documents/{stored_id}",
    }


def get_document(stored_id: str) -> tuple[Path, dict] | None:
    record = _load_manifest().get(stored_id)
    if not record:
        return None
    path = documents_dir() / record["filename"]
    return (path, record) if path.exists() else None


def delete_document(stored_id: str) -> bool:
    manifest = _load_manifest()
    record = manifest.pop(stored_id, None)
    if record is None:
        return False
    _save_manifest(manifest)
    try:
        (documents_dir() / record["filename"]).unlink(missing_ok=True)
    except OSError:
        pass
    return True


def delete_for_patient(patient_id: str) -> None:
    for stored_id, record in list(_load_manifest().items()):
        if record.get("patient_id") == patient_id:
            delete_document(stored_id)
