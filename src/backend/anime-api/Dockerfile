# backend/anime-api/Dockerfile  (Python + FastAPI)
FROM python:3.13-slim

WORKDIR /app

# Do not write .pyc files, and leave logs unbuffered (they show up at once in docker logs)
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 1) Dependencies first, to make use of the layer cache
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 2) Code
COPY app ./app

EXPOSE 8000

# --host 0.0.0.0 is required: with 127.0.0.1 (the default) the service would
# not be reachable from other containers
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--root-path", "/api/anime"]