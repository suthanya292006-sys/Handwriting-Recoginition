# Inkwise — Handwritten Digit and Word Recognition

Inkwise is a local web app for recognizing handwritten **digits** and **words/text lines**. The React frontend sends drawings and PNG/JPG images to a Flask API. The API crops and normalizes the handwriting, then uses Microsoft's pretrained TrOCR small model (`microsoft/trocr-small-handwritten`) through PyTorch Transformers. Predictions and source images are stored in SQLite.

The pretrained model is downloaded from Hugging Face on the first recognition request (about 246 MB); an internet connection is needed once. Recognition runs locally after the download. The model was fine-tuned on the IAM handwritten text-line dataset. It is a sequence OCR model, not a single-character CNN. Digit mode accepts one or more digits; word mode reads one word or one short text line. Neither mode claims full-page or multi-line document OCR.

## Requirements

- Python 3.10–3.12
- Node.js 20.19+ or 22.12+
- Internet access for Python package installation and the first model download
- At least 2 GB of free disk space for the model, Python packages, and cache

## Install

From the project root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
```

Install the CPU-only PyTorch wheel first (recommended on Windows):

```powershell
python -m pip install --no-deps --force-reinstall torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
```

Then install the app and OCR dependencies:

```powershell
python -m pip install -r backend\requirements.txt
Push-Location frontend
npm.cmd install
Pop-Location
```

If PyTorch cannot load `c10.dll`, rerun the CPU-only PyTorch command above from the active `.venv`, then restart the terminal and backend.

## Run

Start the backend from the project root:

```powershell
.\.venv\Scripts\Activate.ps1
python backend\app.py
```

In another terminal:

```powershell
cd frontend
npm.cmd run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The API listens on `http://127.0.0.1:5000`. The first prediction downloads the model and can take a few minutes; subsequent requests use the local cache. Keep the backend terminal open while recognizing.

Set `VITE_API_URL` before starting Vite if the API is hosted elsewhere. `FRONTEND_ORIGIN`, `HOST`, and `PORT` configure the Flask CORS origin, bind address, and port. `HANDWRITING_DB_PATH` overrides the SQLite database location. `HF_HOME` or `HF_HUB_CACHE` changes the Hugging Face model cache.

## Use

- Select **Digits** to recognize handwritten numbers. Write one or more digits on a single line.
- Select **Words** to recognize a handwritten word or short, single-line phrase.
- Draw with a mouse, trackpad, or touchscreen, or upload a PNG/JPG/JPEG image up to 5 MB.
- Use **Undo**, **Clear**, and **Remove uploaded image** as needed.
- Review, search, filter, and clear saved results under **History**.

Use high contrast and write large, clearly separated characters. Avoid multiple text lines in one image. The displayed confidence is the OCR decoder's mean generated-token probability, not a guaranteed accuracy percentage.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check the backend |
| `POST` | `/api/recognize/digit` | Recognize handwritten digits (`multipart/form-data`, field `image`) |
| `POST` | `/api/recognize/word` | Recognize a handwritten word or text line (`multipart/form-data`, field `image`) |
| `GET` | `/api/history?q=hello&mode=word` | Search/filter the latest saved results |
| `POST` | `/api/history/clear` | Clear saved results |
| `GET` | `/api/model/status` | Check OCR runtime and local model cache |

Invalid modes, unsupported file formats, corrupted images, blank handwriting, and non-digit output in digit mode return explicit errors. If PyTorch is unavailable or cannot initialize, recognition returns HTTP 503 with setup guidance instead of a dummy result. Existing digit/letter history is preserved when the SQLite database is upgraded.
