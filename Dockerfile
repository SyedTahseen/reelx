FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN mkdir -p /app/data && useradd -m appuser && chown -R appuser /app
USER appuser

EXPOSE 8000
VOLUME /app/data

# Exactly 1 worker so the scheduler runs once; threads handle web requests.
CMD ["gunicorn", "-w", "1", "--threads", "4", "--timeout", "3600", "-b", "0.0.0.0:8000", "app:app"]
