# 🛡️ DepSafe

> **A powerful, enterprise-grade dependency vulnerability scanner for modern development teams**

**DepSafe** is a comprehensive security tool that automatically scans your software dependencies for known vulnerabilities across multiple platforms. Whether you're managing a single repository or an entire organization with hundreds of projects, DepSafe helps you identify, track, and remediate security risks in your dependency chain.

### Default Admin Credentials

On first run, DepSafe creates a default admin user:

- **Username**: `depsafe_admin`
- **Password**: `Sqli@1337`

> **⚠️ IMPORTANT**: You will be prompted to change this password on your first login for security reasons.

## 🔐 Admin Features

DepSafe includes a powerful admin system with the following privileges:

![Version](https://img.shields.io/badge/version-0.4.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Python](https://img.shields.io/badge/python-3.8+-blue)
![Next.js](https://img.shields.io/badge/next.js-14.2.0-black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115.0-009688)

## 🎯 What is DepSafe?

DepSafe integrates with the [OSV (Open Source Vulnerabilities)](https://osv.dev/) database to provide real-time vulnerability detection across your entire codebase. It supports multiple package ecosystems including npm, pip, Maven, Go modules, and more.

### Why DepSafe?

- **🔒 Proactive Security** - Catch vulnerabilities before they reach production
- **⚡ Fast & Efficient** - Async processing handles large-scale scans effortlessly
- **📊 Actionable Insights** - Clear severity ratings and risk scores help prioritize fixes
- **🔄 Continuous Monitoring** - Track vulnerability trends over time with scan history
- **👥 Team-Friendly** - Multi-user support with role-based access
- **🌐 Platform Agnostic** - Works with GitHub, GitLab, and Bitbucket

## ✨ Features

### Core Scanning Capabilities

- 🔍 **Multi-Platform Support** - Scan repositories from GitHub, GitLab, and Bitbucket
- 🌳 **Recursive Scanning** - Automatically discover and scan all repositories in an organization
- � **Real-Time Processing** - Live progress updates with WebSocket-like streaming
- 🎯 **Smart Detection** - Automatically identifies package managers and dependency files
- 🚀 **Background Jobs** - Async queue system handles large-scale scans without blocking

### Dashboard & Reporting

- �📊 **Rich Dashboard** - Beautiful Next.js dashboard with real-time scanning progress
- 📈 **Risk Scoring** - Advanced vulnerability scoring and severity analysis with CVSS integration
- 📄 **Multiple Export Formats** - Generate professional PDF reports, CSV data exports, and JSON dumps
- 📉 **Trend Analysis** - Visualize vulnerability trends with interactive charts (pie, bar, line)
- 🎨 **Dark Mode** - Eye-friendly dark theme with smooth transitions

### Security & Authentication

- 🔐 **Secure Authentication** - JWT-based auth with Argon2 password hashing
- 👤 **User Management** - Multi-user support with personal scan history
- 🔑 **Token Storage** - Encrypted storage for GitHub/GitLab/Bitbucket PATs
- 🛡️ **CORS Protection** - Configurable CORS middleware for API security

### Data Management

- 📜 **Scan History** - Track and compare vulnerability scans over time
- 🔍 **Search & Filter** - Advanced filtering by severity, ecosystem, and date
- 📊 **Statistics Dashboard** - Overview cards showing total vulnerabilities, critical issues, and trends
- 🗑️ **Auto Cleanup** - Automatic workspace cleanup for old scan data (configurable retention)

### Developer Experience

- 🖥️ **CLI Tool** - Command-line interface for CI/CD integration
- � **API Documentation** - Interactive Swagger/OpenAPI docs
- 🔧 **Easy Setup** - One-command launcher for Windows and Unix systems
- 🐛 **Debug Mode** - Comprehensive logging for troubleshooting

## 🌍 Supported Ecosystems

DepSafe can scan dependencies from the following package managers and ecosystems:

| Ecosystem              | Package Manager     | Files Detected                                   |
| ---------------------- | ------------------- | ------------------------------------------------ |
| **JavaScript/Node.js** | npm, yarn, pnpm     | `package.json`, `package-lock.json`, `yarn.lock` |
| **Python**             | pip, poetry, pipenv | `requirements.txt`, `Pipfile`, `pyproject.toml`  |
| **Java**               | Maven, Gradle       | `pom.xml`, `build.gradle`                        |
| **Go**                 | Go modules          | `go.mod`, `go.sum`                               |
| **Ruby**               | Bundler             | `Gemfile`, `Gemfile.lock`                        |
| **PHP**                | Composer            | `composer.json`, `composer.lock`                 |
| **Rust**               | Cargo               | `Cargo.toml`, `Cargo.lock`                       |
| **.NET**               | NuGet               | `packages.config`, `*.csproj`                    |

## 💡 Use Cases

### For Development Teams

- **Pre-Deployment Checks** - Scan before merging PRs to catch vulnerabilities early
- **Dependency Audits** - Regular security audits of all project dependencies
- **Compliance Reporting** - Generate reports for security compliance requirements

### For Security Teams

- **Organization-Wide Scans** - Monitor all repositories across your organization
- **Vulnerability Tracking** - Track remediation progress over time
- **Risk Assessment** - Prioritize fixes based on severity and exploitability

### For DevOps/SRE

- **CI/CD Integration** - Integrate with pipelines using the CLI tool
- **Automated Alerts** - Set up scheduled scans and get notified of new vulnerabilities
- **Infrastructure as Code** - Scan Terraform, CloudFormation, and other IaC dependencies

## 🏗️ Architecture

DepSafe consists of three main components:

1. **Backend** - FastAPI-based REST API (Python)
2. **Dashboard** - Next.js web application (React/TypeScript)
3. **CLI** - Command-line interface for quick scans

## 🚀 Quick Start

### Prerequisites

- Python 3.8+
- Node.js 18+
- Git

### Installation

#### Windows

Simply run the launcher script:

```bash
.\start_depsafe.bat
```

This will:

- Create Python virtual environment
- Install backend dependencies
- Install frontend dependencies
- Start both backend (port 8000) and dashboard (port 3000)

#### Linux/macOS

```bash
chmod +x start_depsafe.sh
./start_depsafe.sh
```

### Docker Deployment (Recommended)

DepSafe is fully containerized and ready for production deployment using Docker.

1. **Generate Certificates** (Required once):
   ```bash
   # Windows
   python generate_certs.py
   
   # Linux/macOS
   python3 generate_certs.py
   ```

2. **Start Services**:
   ```bash
   docker-compose up --build -d
   ```

3. **Access Application**:
   - Backend: https://localhost:8000
   - Dashboard: https://localhost:3000

### Manual Setup

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### Dashboard

```bash
cd dashboard
npm install
npm run dev
```

### Access the Application

- 🌐 **Backend API**: https://localhost:8000 (or https://192.168.56.1:8000)
- 💻 **Dashboard**: https://localhost:3000 (or https://192.168.56.1:3000)
- 📚 **API Docs**: https://localhost:8000/docs

> **Note**: The application runs on HTTPS by default with self-signed certificates. You may need to accept the security warning in your browser on first access.

### Default Admin Credentials

On first run, DepSafe creates a default admin user:

- **Username**: `depsafe_admin`
- **Password**: `Sqli@1337`

> **⚠️ IMPORTANT**: You will be prompted to change this password on your first login for security reasons.

## 🔐 Admin Features

DepSafe includes a powerful admin system with the following privileges:

### Admin Capabilities

- **View All Scans** - Access scan history from all users across the organization
- **Delete Any Scan** - Remove scan records regardless of ownership
- **Export All Reports** - Generate reports for any scan in the system
- **User Management** - Manage user accounts and permissions

### First-Time Login

When logging in with the default admin account for the first time:

1. You'll be automatically redirected to the profile page
2. An alert will prompt you to change your password
3. Update your password in the "Change Password" section
4. After changing your password, you can access all admin features

### Regular Users vs Admins

| Feature | Regular User | Admin |
|---------|-------------|-------|
| View own scans | ✅ | ✅ |
| View all scans | ❌ | ✅ |
| Delete own scans | ✅ | ✅ |
| Delete any scan | ❌ | ✅ |
| Export own reports | ✅ | ✅ |
| Export any report | ❌ | ✅ |

## ⚙️ Configuration

DepSafe uses a `.env` file in the root directory for configuration. This file is included in the repository with default values.

### Environment Variables

Create or modify the `.env` file:

```env
# Server Binding
# Set to 0.0.0.0 to allow network access, or 127.0.0.1 for localhost only
SERVER_HOST=0.0.0.0
API_PORT=8000
FRONTEND_PORT=3000
```

### Configuration Options

- **SERVER_HOST**: The IP address to bind the servers to
  - `0.0.0.0` - Listen on all network interfaces (allows remote access)
  - `127.0.0.1` - Listen only on localhost (local access only)
  - `192.168.x.x` - Bind to a specific IP address
  
- **API_PORT**: Port for the FastAPI backend (default: 8000)
- **FRONTEND_PORT**: Port for the Next.js dashboard (default: 3000)

### HTTPS & SSL Certificates

DepSafe automatically generates self-signed SSL certificates based on your `SERVER_HOST` configuration:

1. **Automatic Generation**: Certificates are generated on startup for the configured host
2. **Auto-Trust (Windows)**: On Windows, the certificate is automatically added to the Trusted Root store
3. **Auto-Trust (Linux)**: On Linux, you'll be prompted to install the certificate (requires sudo)
4. **Manual Trust**: If auto-trust fails, accept the certificate in your browser when first accessing the application

The certificates are valid for:
- `localhost` and `127.0.0.1`
- Your configured `SERVER_HOST` IP address

### Changing Configuration

To change the host or ports:

1. Edit the `.env` file
2. Restart the application using `start_depsafe.bat` or `start_depsafe.sh`
3. New SSL certificates will be generated automatically

## 📖 Usage

### Web Dashboard

1. **Register/Login** - Create an account or sign in
2. **Configure Token** - Add your GitHub/GitLab/Bitbucket personal access token
3. **Start Scan** - Enter repository URL or organization name
4. **View Results** - Analyze vulnerabilities with interactive charts
5. **Export Reports** - Download results as PDF, CSV, or JSON

### CLI

The CLI tool allows you to scan repositories and export reports from the command line, perfect for CI/CD integration.

#### Installation

The CLI is located in the `cli/` directory and requires the backend server to be running.

```bash
cd cli
pip install -r requirements.txt  # If not already installed
```

#### Available Commands

```bash
# View all available commands
python depsafe.py --help

# Get help for a specific command
python depsafe.py scan-repo --help
```

**Commands:**
- `login` - Authenticate with the DepSafe backend
- `scan-repo` - Scan a remote repository for vulnerabilities
- `export-csv` - Export scan results as CSV
- `export-json` - Export scan results as JSON
- `export-pdf` - Export scan results as PDF

#### Usage Examples

**1. Login to the backend:**

```bash
python depsafe.py --server https://localhost:8000 login
# Enter username: depsafe_admin
# Enter password: Sqli@1337
```

**2. Scan a single repository:**

```bash
# Scan a GitHub repository
python depsafe.py scan-repo https://github.com/owner/repo --provider github --token YOUR_GITHUB_TOKEN

# Scan with custom server
python depsafe.py --server https://192.168.56.1:8000 scan-repo https://github.com/owner/repo --provider github
```

**3. Export scan results:**

```bash
# Export as PDF
python depsafe.py export-pdf SCAN_ID

# Export as JSON
python depsafe.py export-json SCAN_ID

# Export as CSV
python depsafe.py export-csv SCAN_ID
```

#### CLI Options

**Global Options:**
- `--server TEXT` - DepSafe server URL (default: `https://localhost:8000`)
- `--insecure` - Ignore SSL certificate errors (useful for self-signed certificates)

**Scan Options:**
- `--provider` - Git provider: `github`, `gitlab`, or `bitbucket`
- `--token` - Personal access token for the git provider (optional)

#### CI/CD Integration Example

```yaml
# GitHub Actions example
- name: Scan dependencies with DepSafe
  run: |
    cd cli
    python depsafe.py --server https://depsafe.company.com \
      scan-repo ${{ github.repository }} \
      --provider github \
      --token ${{ secrets.GITHUB_TOKEN }}
```

#### Jenkins Pipeline

A complete Jenkins pipeline configuration is available in the repository:

- **Jenkinsfile** - Ready-to-use pipeline that auto-detects Git provider
- **.jenkins/README.md** - Detailed setup and configuration guide

**Features:**
- Auto-detects GitHub, GitLab, or Bitbucket
- Runs scans on every push
- Exports and archives results
- Supports webhook triggers

**Quick Setup:**
1. Copy `Jenkinsfile` to your repository
2. Configure credentials in Jenkins (see `.jenkins/README.md`)
3. Update `DEPSAFE_SERVER` environment variable
4. Set up webhooks in your Git provider

See [`.jenkins/README.md`](.jenkins/README.md) for complete documentation.

#### Using with Self-Signed Certificates

If you're using the default self-signed certificates:

```bash
# Option 1: Use --insecure flag
python depsafe.py --server https://192.168.56.1:8000 --insecure scan-repo https://github.com/owner/repo

# Option 2: Trust the certificate system-wide (recommended for production)
# See HTTPS & SSL Certificates section above
```

## 🛠️ Tech Stack

### Backend

- **FastAPI** - Modern Python web framework
- **SQLite** (aiosqlite) - Lightweight database
- **OSV API** - Vulnerability data source
- **ReportLab** - PDF generation
- **Passlib + Argon2** - Secure password hashing
- **python-jose** - JWT authentication

### Frontend

- **Next.js 14** - React framework
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS v4** - Utility-first styling
- **Recharts** - Data visualization
- **Lucide React** - Icon library
- **date-fns** - Date formatting

## 📁 Project Structure

```
depsafe_recursive_repo_scanning/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── core/           # Core functionality
│   │   │   ├── database.py
│   │   │   ├── osv_client.py
│   │   │   ├── repo_scanner.py
│   │   │   ├── risk_scoring.py
│   │   │   └── security.py
│   │   ├── routers/        # API endpoints
│   │   │   ├── auth.py
│   │   │   ├── scan.py
│   │   │   ├── export.py
│   │   │   └── history.py
│   │   └── main.py
│   └── requirements.txt
├── dashboard/              # Next.js frontend
│   ├── app/
│   │   ├── components/     # React components
│   │   ├── context/        # React context providers
│   │   ├── dashboard/      # Main dashboard page
│   │   ├── login/          # Authentication pages
│   │   └── profile/        # User profile
│   └── package.json
├── cli/                    # Command-line interface
│   └── depsafe.py
├── start_depsafe.bat       # Windows launcher
└── start_depsafe.sh        # Linux/macOS launcher
```

## 🔑 Additional Environment Variables

For advanced configuration, you can set additional environment variables in the backend:

```env
SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///./depsafe_scans.db
```

These are optional and have secure defaults.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 API Documentation

Once the backend is running, visit http://localhost:8000/docs for interactive API documentation (Swagger UI).

### Key Endpoints

- `POST /auth/register` - Register new user
- `POST /auth/token` - Login and get JWT token
- `POST /scan/repo` - Scan a single repository
- `POST /scan/recursive` - Scan organization recursively
- `GET /history/scans` - Get scan history
- `GET /export/pdf/{scan_id}` - Export scan as PDF

## 🐛 Troubleshooting

### Port Already in Use

If ports 8000 or 3000 are already in use:

```bash
# Backend - change port
uvicorn app.main:app --reload --port 8001

# Frontend - change port
npm run dev -- -p 3001
```

### Database Issues

Reset the database:

```bash
cd backend
rm depsafe.db
python -m uvicorn app.main:app --reload
```

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [OSV](https://osv.dev/) - Open Source Vulnerability database
- [FastAPI](https://fastapi.tiangolo.com/) - Modern Python web framework
- [Next.js](https://nextjs.org/) - React framework
- [Tailwind CSS](https://tailwindcss.com/) - CSS framework

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

Made with ❤️ by the DepSafe Team [Girish Ameta](https://www.linkedin.com/in/girishameta/) & [Tarun Joshi](https://www.linkedin.com/in/tarun--joshi/)
