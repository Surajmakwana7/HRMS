FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8008
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn surhrms_api.wsgi --bind 0.0.0.0:8008 --workers 3 --timeout 120"]
