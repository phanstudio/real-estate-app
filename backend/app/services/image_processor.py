import io
from pathlib import Path
from typing import Any, Dict

from PIL import Image, ImageOps, UnidentifiedImageError

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAIN_MAX_SIZE = (1920, 1440)
MAIN_QUALITY = 82
THUMB_MAX_SIZE = (640, 480)
THUMB_QUALITY = 76
MAX_IMAGE_PIXELS = 40_000_000

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


def process_uploaded_image(content: bytes, upload_dir: Path, file_id: str) -> Dict[str, Any]:
    """Convert uploaded raster images into WebP main + thumbnail variants for fast CDN delivery."""
    try:
        with Image.open(io.BytesIO(content)) as opened:
            img = ImageOps.exif_transpose(opened)
            if img.mode == "P" and "transparency" in img.info:
                img = img.convert("RGBA")
            elif img.mode in ("RGBA", "LA"):
                img = img.convert("RGBA")
            else:
                img = img.convert("RGB")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as exc:
        raise ValueError("Invalid or corrupted image file") from exc

    upload_dir.mkdir(parents=True, exist_ok=True)

    main_img = img.copy()
    main_img.thumbnail(MAIN_MAX_SIZE, Image.Resampling.LANCZOS)
    main_filename = f"{file_id}_main.webp"
    main_path = upload_dir / main_filename
    main_img.save(main_path, format="WEBP", quality=MAIN_QUALITY, method=6)

    thumb_img = img.copy()
    thumb_img.thumbnail(THUMB_MAX_SIZE, Image.Resampling.LANCZOS)
    thumb_filename = f"{file_id}_thumb.webp"
    thumb_path = upload_dir / thumb_filename
    thumb_img.save(thumb_path, format="WEBP", quality=THUMB_QUALITY, method=6)

    return {
        "url": f"/uploads/{main_filename}",
        "thumbnail_url": f"/uploads/{thumb_filename}",
        "format": "webp",
        "content_type": "image/webp",
        "width": main_img.width,
        "height": main_img.height,
        "thumb_width": thumb_img.width,
        "thumb_height": thumb_img.height,
        "size_bytes": main_path.stat().st_size,
        "thumb_size_bytes": thumb_path.stat().st_size,
    }
