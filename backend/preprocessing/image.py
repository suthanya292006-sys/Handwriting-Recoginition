import numpy as np
from PIL import Image, ImageOps


def preprocess_image(image):
    """Prepare a handwriting line for OCR while preserving its original aspect ratio."""
    gray_image = ImageOps.exif_transpose(image).convert("L")
    gray = np.asarray(gray_image)
    if gray.size == 0 or np.std(gray) < 3:
        raise ValueError("No handwriting was detected. Try a darker, clearer image.")
    border = np.concatenate((gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]))
    if np.median(border) < 127:
        gray_image = ImageOps.invert(gray_image)
        gray = np.asarray(gray_image)

    histogram = np.bincount(gray.ravel(), minlength=256).astype(np.float64)
    probabilities = histogram / gray.size
    levels = np.arange(256, dtype=np.float64)
    background_weight = np.cumsum(probabilities)
    background_mean = np.cumsum(probabilities * levels)
    denominator = background_weight * (1.0 - background_weight)
    between_class_variance = np.zeros(256, dtype=np.float64)
    valid = denominator > 0
    between_class_variance[valid] = (
        (background_mean[-1] * background_weight[valid] - background_mean[valid]) ** 2
        / denominator[valid]
    )
    threshold = int(np.argmax(between_class_variance))
    rows, columns = np.nonzero(gray <= threshold)
    if len(rows) < 4:
        raise ValueError("No handwriting was detected. Try a darker, clearer image.")
    x0, x1 = int(columns.min()), int(columns.max()) + 1
    y0, y1 = int(rows.min()), int(rows.max()) + 1
    width, height = x1 - x0, y1 - y0
    if width * height < 4:
        raise ValueError("No handwriting was detected. Try a darker, clearer image.")
    margin_x = max(4, int(width * 0.035))
    margin_y = max(4, int(height * 0.12))
    x0, y0 = max(0, x0 - margin_x), max(0, y0 - margin_y)
    x1, y1 = min(gray.shape[1], x1 + margin_x), min(gray.shape[0], y1 + margin_y)
    return gray_image.crop((x0, y0, x1, y1)).convert("RGB")
