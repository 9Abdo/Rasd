FROM python:3.13-slim

WORKDIR /app

COPY ai_service/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY ai/ ./ai/
COPY ai_service/ ./ai_service/
COPY data/sample_upload.csv ./data/sample_upload.csv

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

CMD ["sh", "-c", "uvicorn ai_service.app:app --host 0.0.0.0 --port ${PORT:-8000}"]
