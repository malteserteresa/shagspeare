FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
COPY data ./data
COPY static ./static
RUN useradd --system --no-create-home bard
USER bard
EXPOSE 8095
CMD ["gunicorn", "--bind", "0.0.0.0:8095", "--workers", "2", "--worker-tmp-dir", "/tmp", "app:app"]
