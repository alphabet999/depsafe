#!/bin/bash
set -e

echo "==========================================="
echo "🚀 Starting DepSafe (Backend + Dashboard)"
echo "==========================================="

# Navigate to the folder where the script is located
cd "$(dirname "$0")"
ROOT=$(pwd)

# Load Configuration
if [ -f .env ]; then
  echo "Loading configuration from .env..."
  # Export variables from .env, skipping comments and empty lines
  while IFS='=' read -r key value; do
    # Skip comments and empty lines
    if [[ ! "$key" =~ ^#.* ]] && [ -n "$key" ]; then
      export "$key=$value"
      echo "  Loaded: $key=$value"
    fi
  done < .env
else
  echo "⚠️  .env file not found. Using defaults."
  SERVER_HOST="0.0.0.0"
  API_PORT="8000"
  FRONTEND_PORT="3000"
fi

# Generate SSL Certificates
echo
echo "[1/5] Generating SSL certificates for $SERVER_HOST..."
python3 generate_certs.py
if [ $? -ne 0 ]; then
  echo "⚠️  Failed to generate certificates. Continuing anyway..."
fi

# Trust SSL Certificate (optional, requires sudo)
echo
echo "[2/5] SSL Certificate Trust"
if [ -f "certs/cert.pem" ]; then
  echo "Would you like to install the SSL certificate to your system trust store?"
  echo "This requires sudo privileges but will prevent browser security warnings."
  echo -n "Install certificate? (y/N): "
  read -r response
  
  if [[ "$response" =~ ^[Yy]$ ]]; then
    # Detect OS and install certificate
    if [ -f /etc/debian_version ]; then
      # Debian/Ubuntu
      echo "Detected Debian/Ubuntu. Installing certificate..."
      sudo cp certs/cert.pem /usr/local/share/ca-certificates/depsafe.crt 2>/dev/null && \
      sudo update-ca-certificates 2>/dev/null && \
      echo "✅ Certificate added to system trust store." || \
      echo "⚠️  Could not auto-trust certificate. You may need to accept it in your browser."
    elif [ -f /etc/redhat-release ]; then
      # RHEL/CentOS/Fedora
      echo "Detected RHEL/CentOS/Fedora. Installing certificate..."
      sudo cp certs/cert.pem /etc/pki/ca-trust/source/anchors/depsafe.crt 2>/dev/null && \
      sudo update-ca-trust 2>/dev/null && \
      echo "✅ Certificate added to system trust store." || \
      echo "⚠️  Could not auto-trust certificate. You may need to accept it in your browser."
    else
      echo "⚠️  Unknown OS. Please manually trust the certificate or accept it in your browser."
    fi
  else
    echo "Skipped certificate installation. You'll need to accept the certificate in your browser."
  fi
else
  echo "⚠️  Certificate file not found."
fi

# ---------------------------
echo
echo "[3/5] Setting up Python backend..."
cd "$ROOT/backend"

# Create venv if not exists
if [ ! -d "venv" ]; then
  echo "Creating virtual environment..."
  python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

echo "Installing Python dependencies..."
pip install --upgrade pip >/dev/null
pip install -r requirements.txt

echo "✅ Backend dependencies ready."

# ---------------------------
echo
echo "[4/5] Starting FastAPI backend on $SERVER_HOST:$API_PORT..."
# Run backend in background and log output
nohup python -m uvicorn app.main:app --reload --host $SERVER_HOST --port $API_PORT --ssl-keyfile=../certs/key.pem --ssl-certfile=../certs/cert.pem &> "$ROOT/backend.log" 2>&1 &
BACKEND_PID=$!

# ---------------------------
echo
echo "[5/5] Setting up Next.js dashboard..."
cd "$ROOT/dashboard"

if [ ! -d "node_modules" ]; then
  echo "Installing Node.js dependencies..."
  npm install
fi

echo "✅ Dashboard dependencies ready."

# Start frontend in background and log output
echo "Starting dashboard on $SERVER_HOST:$FRONTEND_PORT..."

# Construct API URL dynamically
if [ "$SERVER_HOST" = "0.0.0.0" ]; then
  # If binding to all interfaces, default to localhost for browser access
  export NEXT_PUBLIC_API_URL="https://localhost:$API_PORT"
else
  # Use the specific host IP
  export NEXT_PUBLIC_API_URL="https://$SERVER_HOST:$API_PORT"
fi

echo "Setting NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL"

export PORT=$FRONTEND_PORT
export SERVER_HOST=$SERVER_HOST
nohup npm run dev:ssl > "$ROOT/dashboard.log" 2>&1 &
FRONTEND_PID=$!

# ---------------------------
echo
echo "==========================================="
echo "✅ DepSafe is running!"
echo
echo "   🌐 Backend  → https://localhost:$API_PORT  (or https://$SERVER_HOST:$API_PORT)"
echo "   💻 Dashboard → https://localhost:$FRONTEND_PORT  (or https://$SERVER_HOST:$FRONTEND_PORT)"
echo
echo "🧾 Logs:"
echo "  - $ROOT/backend.log"
echo "  - $ROOT/dashboard.log"
echo
