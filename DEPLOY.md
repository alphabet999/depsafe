# DepSafe Deployment Guide

This guide explains how to deploy DepSafe using Docker Compose. The setup includes:
1.  **Backend**: FastAPI server (HTTPS on port 8000)
2.  **Dashboard**: Next.js frontend (HTTPS on port 3000 via Nginx)
3.  **Nginx**: Reverse proxy for the dashboard

## Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed
- [Docker Compose](https://docs.docker.com/compose/install/) installed

## Quick Start

1.  **Build and Start Services**
    Run this command in the project root (where `docker-compose.yml` is):
    ```bash
    docker-compose up -d --build
    ```
    *   `-d`: Detached mode (runs in background)
    *   `--build`: Forces rebuilding of images

2.  **Verify Deployment**
    Check if containers are running:
    ```bash
    docker-compose ps
    ```

3.  **Access the Application**
    *   **Dashboard**: [https://localhost:3000](https://localhost:3000) (Accept the self-signed certificate warning)
    *   **Backend API**: [https://localhost:8000/docs](https://localhost:8000/docs)

## Stopping the Services

To stop and remove the containers:
```bash
docker-compose down
```

## Logs

To view logs for all services:
```bash
docker-compose logs -f
```
To view logs for a specific service (e.g., backend):
```bash
docker-compose logs -f backend
```

## Cloud Deployment
If deploying to a cloud server (e.g., AWS EC2, DigitalOcean):
1.  Copy the entire project folder to the server.
2.  Update `docker-compose.yml` environment variables if needed (e.g., replace `localhost` with your server IP).
3.  Run `docker-compose up -d --build`.
