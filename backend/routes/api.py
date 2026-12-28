from flask import Blueprint, jsonify, request
from PIL import Image, UnidentifiedImageError
from io import BytesIO

from database.history import clear_history, create_prediction, get_history
from models.predictor import ModelUnavailableError, get_model_status, predict
from preprocessing.image import preprocess_image

api = Blueprint("api", __name__)
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg"}


@api.get("/health")
def health():
    return jsonify({"status": "ok", "service": "handwriting-recognition-api"})


@api.post("/recognize/<mode>")
def recognize(mode):
    if mode not in {"digit", "word"}:
        return jsonify({"error": "Mode must be 'digit' or 'word'."}), 404

    uploaded = request.files.get("image")
    if uploaded is None or not uploaded.filename:
        return jsonify({"error": "Choose an image before recognizing."}), 400

    extension = uploaded.filename.rsplit(".", 1)[-1].lower() if "." in uploaded.filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Unsupported file type. Upload a PNG, JPG, or JPEG image."}), 415

    image_bytes = uploaded.read()
    if not image_bytes:
        return jsonify({"error": "The uploaded image is empty."}), 400

    try:
        image = Image.open(BytesIO(image_bytes))
        if image.width < 2 or image.height < 2:
            return jsonify({"error": "The image is too small to recognize."}), 400
        if image.width * image.height > 20_000_000:
            return jsonify({"error": "Image dimensions exceed the 20 megapixel limit."}), 413
        image_mime = Image.MIME.get(image.format)
        if image_mime not in {"image/png", "image/jpeg"}:
            return jsonify({"error": "Image content must be PNG or JPEG."}), 415
        image.load()
    except (UnidentifiedImageError, OSError, ValueError):
        return jsonify({"error": "The uploaded file is not a valid image."}), 400

    try:
        handwriting = preprocess_image(image)
        result = predict(mode, handwriting)
    except ValueError as error:
        return jsonify({"error": str(error)}), 422
    except ModelUnavailableError as error:
        return jsonify({"error": str(error), "setup_required": True}), 503

    prediction_id = create_prediction(
        mode=mode,
        label=result["label"],
        confidence=result["confidence"],
        image_bytes=image_bytes,
        filename=uploaded.filename,
        image_mime=image_mime,
    )
    result.update({"id": prediction_id, "mode": mode})
    return jsonify(result)


@api.get("/history")
def history():
    query = request.args.get("q", "").strip()[:100]
    mode = request.args.get("mode", "").strip().lower()
    if mode not in {"", "digit", "word", "character"}:
        return jsonify({"error": "Mode filter must be digit or word."}), 400
    return jsonify(get_history(query=query, mode=mode))


@api.post("/history/clear")
def history_clear():
    clear_history()
    return jsonify({"status": "cleared"})


@api.get("/model/status")
def model_status():
    return jsonify(get_model_status())


