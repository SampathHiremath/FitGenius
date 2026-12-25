"""
Validation helpers for user-uploaded files (profile photos, etc.).
"""
from pathlib import Path

from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


def validate_profile_photo(uploaded_file):
    """Ensure uploaded profile photo is a safe, valid image under 5 MB."""
    if not uploaded_file:
        return uploaded_file

    ext = Path(uploaded_file.name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_IMAGE_EXTENSIONS))
        raise ValidationError(
            f"Unsupported image format '{ext}'. Allowed formats: {allowed}."
        )

    if uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError("Profile photo must be 5 MB or smaller.")

    try:
        image = Image.open(uploaded_file)
        image.verify()
    except (UnidentifiedImageError, OSError):
        raise ValidationError("Uploaded file is not a valid image.")
    finally:
        uploaded_file.seek(0)

    return uploaded_file
