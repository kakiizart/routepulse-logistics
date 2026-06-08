# services/api — FastAPI backend

## Run locally (without Docker)

```bash
cd services/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # PowerShell on Windows
# source .venv/bin/activate           # macOS / Linux
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Then:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"routepulse-api","version":"0.0.0","environment":"local"}
```

Interactive docs: <http://localhost:8000/docs>.

## Test

```bash
pytest
```

## Lint / typecheck

```bash
ruff check .
mypy app
```

## Build container image

```bash
docker build -t routepulse-api .
docker run --rm -p 8000:8000 --env-file .env routepulse-api
```

## Structure

```
services/api/
├── app/
│   ├── __init__.py
│   ├── main.py           # FastAPI app factory + middleware
│   ├── config.py         # Pydantic Settings (env-driven)
│   └── routers/
│       └── health.py     # /health endpoint
├── tests/
│   └── test_health.py
├── requirements.txt       # runtime deps
├── requirements-dev.txt   # + test/lint deps
├── pyproject.toml         # ruff / mypy / pytest config
├── Dockerfile
└── .env.example
```
