FROM python:3.11-slim

# Install system dependencies (Git is required for repo scanning)
RUN apt-get update && apt-get install -y \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first for caching
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/app ./app
COPY certs ./certs

# Copy existing database if it exists (snapshot)
COPY backend/depsafe_scans.db /app/depsafe_scans.db

# Expose port
EXPOSE 8000

# Run the application (will use SSL if certs exist)
# Run the application with SSL
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--ssl-keyfile=/app/certs/key.pem", "--ssl-certfile=/app/certs/cert.pem"]
