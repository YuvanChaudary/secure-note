FROM python:3.10

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PYTHONUNBUFFERED=1
ENV JWT_SECRET_KEY="securenote-jwt-secret-key-2024-change-in-production"
ENV BACKEND_ENCRYPTION_KEY="securenote-backend-key-2024"

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
