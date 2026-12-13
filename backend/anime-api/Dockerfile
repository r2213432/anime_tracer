# services/anime-api/Dockerfile  (Python + FastAPI)
FROM python:3.13-slim

WORKDIR /app

# No generar .pyc y sacar los logs sin buffer (se ven al instante en docker logs)
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 1) Dependencias primero, para aprovechar la caché de capas
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 2) Código
COPY app ./app

EXPOSE 8000

# --host 0.0.0.0 es imprescindible: con 127.0.0.1 (el valor por defecto)
# el servicio no sería accesible desde otros contenedores
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--root-path", "/api/anime"]