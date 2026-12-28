import logging
import os
from pathlib import Path
from threading import Lock

MODEL_ID = "microsoft/trocr-small-handwritten"
_processor = None
_model = None
_lock = Lock()
logger = logging.getLogger(__name__)


class ModelUnavailableError(Exception):
    pass


def _get_runtime():
    try:
        import torch
        from huggingface_hub.errors import HfHubHTTPError
        from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    except (ImportError, OSError, RuntimeError) as error:
        return None, None, str(error)
    return (torch, (TrOCRProcessor, VisionEncoderDecoderModel, HfHubHTTPError), None)


def _load_model():
    global _processor, _model
    if _model is not None:
        return _processor, _model
    with _lock:
        if _model is not None:
            return _processor, _model
        torch, runtime, runtime_error = _get_runtime()
        if runtime_error:
            raise ModelUnavailableError(
                "The OCR runtime could not start. Install the CPU dependencies from "
                f"README.md and restart the backend. Details: {runtime_error}"
            )
        TrOCRProcessor, VisionEncoderDecoderModel, HfHubHTTPError = runtime
        try:
            _processor = TrOCRProcessor.from_pretrained(MODEL_ID)
            _model = VisionEncoderDecoderModel.from_pretrained(MODEL_ID).to("cpu").eval()
        except (ImportError, OSError, RuntimeError, ValueError, HfHubHTTPError) as error:
            logger.exception("Unable to load the handwritten OCR model %s", MODEL_ID)
            raise ModelUnavailableError(
                "The handwriting model could not be loaded. Check the OCR dependencies and "
                "your internet connection for its first download, then try again. Details: "
                + str(error)
            ) from error
        torch.set_num_threads(min(os.cpu_count() or 1, 4))
    return _processor, _model


def predict(mode, image):
    processor, model = _load_model()
    torch, _, _ = _get_runtime()
    pixel_values = processor(images=image, return_tensors="pt").pixel_values
    with torch.inference_mode():
        generated = model.generate(
            pixel_values,
            do_sample=False,
            num_beams=1,
            max_new_tokens=64,
            return_dict_in_generate=True,
            output_scores=True,
        )
    label = processor.batch_decode(generated.sequences, skip_special_tokens=True)[0].strip()
    if not label:
        raise ValueError("No handwriting could be read. Try a clearer image.")
    if mode == "digit":
        label = "".join(label.split())
        if not label.isascii() or not label.isdigit():
            raise ValueError(
                "The image did not read as digits. Try a clear, single-line image containing only numbers."
            )

    transition_scores = model.compute_transition_scores(
        generated.sequences,
        generated.scores,
        normalize_logits=True,
    )
    generated_tokens = generated.sequences[:, -transition_scores.shape[1]:]
    valid_tokens = generated_tokens.ne(model.config.eos_token_id)
    if model.config.pad_token_id is not None:
        valid_tokens &= generated_tokens.ne(model.config.pad_token_id)
    confidence = (
        float(transition_scores[valid_tokens].mean().exp().item())
        if valid_tokens.any()
        else 0.0
    )
    return {
        "label": label,
        "confidence": confidence,
    }


def get_model_status():
    torch, _, runtime_error = _get_runtime()
    cache_root = Path(os.environ.get(
        "HF_HUB_CACHE",
        str(Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface")) / "hub"),
    ))
    snapshots = cache_root / f"models--{MODEL_ID.replace('/', '--')}" / "snapshots"
    model_cached = any(
        (snapshot / "config.json").is_file()
        and any((snapshot / filename).is_file() for filename in ("model.safetensors", "pytorch_model.bin"))
        for snapshot in snapshots.iterdir()
    ) if snapshots.is_dir() else False
    return {
        "status": "ready" if torch is not None else "dependencies_required",
        "runtime_available": torch is not None,
        "runtime_error": runtime_error,
        "model_id": MODEL_ID,
        "model_cached": model_cached,
        "model_download_required": not model_cached,
        "supported_modes": ["digit", "word"],
    }
