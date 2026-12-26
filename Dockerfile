FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml uv.lock README.md ./
COPY src ./src

RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir ".[llm]"

ENV PYTHONUNBUFFERED=1
ENV LEADSIGNAL_PUBLIC_MODE=1
ENV COOKIE_SECURE=1

EXPOSE 8000

CMD ["sh", "-c", "uvicorn leadsignal.web.app:create_app --factory --host 0.0.0.0 --port ${PORT:-8000}"]
