# AI Developer Onboarding Copilot - Phase 8 deployment image.
# Reproducible, offline-capable by default (hashing embedder, no LLM key needed).
FROM python:3.12-slim

# Production-style defaults; override at runtime with -e as needed.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    APP_ENV=production \
    LOG_FORMAT=json \
    LOG_LEVEL=INFO \
    EMBEDDING_PROVIDER=hashing

WORKDIR /app

# Install dependencies first for better layer caching.
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy the application.
COPY . .

EXPOSE 8501

# Container health uses the same offline health check as the CLI.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python main.py --health || exit 1

CMD ["streamlit", "run", "app.py", "--server.port=8501", "--server.address=0.0.0.0"]
