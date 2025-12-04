import os
import re
import json
import shutil
import uuid
import time
import subprocess
from pathlib import Path
from typing import List, Dict, Optional

# ------------------------------------------------------
# Persistent workspace root
# ------------------------------------------------------
WORKSPACE_DIR = Path(__file__).resolve().parent / "depsafe_workspace"
WORKSPACE_DIR.mkdir(exist_ok=True)

# ------------------------------------------------------
# Supported dependency manifest patterns
# ------------------------------------------------------
SUPPORTED_PATTERN = re.compile(
    r"(requirements\.txt|package\.json|package-lock\.json|yarn\.lock|"
    r"composer\.json|pom\.xml|build\.gradle|build\.gradle\.kts|build\.sbt|go\.mod|Gemfile|Gemfile\.lock|"
    r"Cargo\.toml|Cargo\.lock|Pipfile|Pipfile\.lock|\.csproj|\.nuspec|"
    r"Package\.swift|Package\.resolved|pubspec\.yaml|pubspec\.lock|mix\.exs|mix\.lock|"
    r"conanfile\.txt|conanfile\.py|conan\.lock|vcpkg\.json)$"
)

# ------------------------------------------------------
# Main Repo Fetcher - COMPLETELY SYNCHRONOUS
# ------------------------------------------------------
def fetch_repo_dependencies(
    provider: str,
    repo_url: str,
    token: Optional[str] = None,
    username: Optional[str] = None,
    job_id: Optional[str] = None,
    user: str = "default",
) -> List[Dict[str, str]]:
    """
    Clone the repository and extract dependency manifests.
    Completely synchronous - no async/await at all.
    """
    print(f"[DEBUG] fetch_repo_dependencies called with provider={provider}, repo_url={repo_url}")
    
    provider = provider.lower()
    job_id = job_id or f"job_{uuid.uuid4().hex[:8]}"

    job_dir = WORKSPACE_DIR / user / job_id
    clone_dir = job_dir / "clone"
    job_dir.mkdir(parents=True, exist_ok=True)

    print(f"[SCAN] Starting clone for {repo_url}")

    # Clean any previous run
    if clone_dir.exists():
        shutil.rmtree(clone_dir, ignore_errors=True)

    # Inject credentials if private repo
    repo_url_auth = _inject_token(provider, repo_url, token, username)

    # Clone using subprocess
    try:
        print("[SCAN] Cloning repository (depth=1)...")
        _run_git_clone(repo_url_auth, str(clone_dir), 1)
    except Exception as e:
        print(f"[WARN] Shallow clone failed, retrying full clone: {e}")
        try:
            _run_git_clone(repo_url_auth, str(clone_dir), None)
        except Exception as e2:
            print(f"[ERROR] Full clone also failed: {e2}")
            raise ValueError(f"Failed to clone repository: {e2}")

    print(f"[SCAN] ✅ Repository cloned successfully at {clone_dir}")

    # Extract dependencies
    deps = _extract_dependencies(clone_dir)

    # Save scan result
    scan_data = {
        "repo_url": repo_url,
        "provider": provider,
        "total_dependencies": len(deps),
        "dependencies": deps,
    }

    _save_scan_data(job_dir, scan_data)

    print(f"[SCAN] ✅ Found {len(deps)} dependencies")

    # Cleanup old jobs (synchronous)
    _cleanup_old_jobs(max_age_days=7)

    return deps


# ------------------------------------------------------
# Git clone using subprocess
# ------------------------------------------------------
def _run_git_clone(repo_url: str, target_dir: str, depth: Optional[int]):
    """Run git clone using subprocess."""
    cmd = ["git", "clone"]
    
    if depth:
        cmd.extend(["--depth", str(depth)])
    
    cmd.extend([repo_url, target_dir])
    
    # Prevent interactive prompts
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"
    
    result = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        timeout=300,  # 5 minute timeout
        env=env
    )
    
    if result.returncode != 0:
        raise RuntimeError(f"Git clone failed: {result.stderr}")


# ------------------------------------------------------
# Extract dependencies from cloned repo
# ------------------------------------------------------
def _extract_dependencies(clone_dir: Path) -> List[Dict[str, str]]:
    """Extract dependencies from all manifest files."""
    deps: List[Dict[str, str]] = []

    for root, _, files in os.walk(clone_dir):
        for f in files:
            if SUPPORTED_PATTERN.search(f):
                path = Path(root) / f
                try:
                    text = path.read_text(encoding="utf-8", errors="ignore")
                    deps.extend(_parse_manifest(f, text))
                except Exception as ex:
                    print(f"[WARN] Skipped {f}: {ex}")

    # Deduplicate
    return _dedupe_dependencies(deps)


# ------------------------------------------------------
# Save scan data to JSON
# ------------------------------------------------------
def _save_scan_data(job_dir: Path, scan_data: dict):
    """Save scan results to JSON file."""
    scan_file_path = job_dir / "scan.json"
    scan_file_path.write_text(
        json.dumps(scan_data, indent=2),
        encoding="utf-8"
    )


# ------------------------------------------------------
# Token Injection Helper
# ------------------------------------------------------
def _inject_token(provider: str, repo_url: str, token: Optional[str], username: Optional[str]) -> str:
    """Inject credentials into clone URL for private repos."""
    if not token:
        return repo_url

    if provider == "github":
        return repo_url.replace("https://", f"https://{token}@")
    elif provider == "gitlab":
        return repo_url.replace("https://", f"https://oauth2:{token}@")
    elif provider == "bitbucket" and username:
        return repo_url.replace("https://", f"https://{username}:{token}@")
    return repo_url


# ------------------------------------------------------
# Manifest Parser
# ------------------------------------------------------
def _parse_manifest(fname: str, text: str) -> List[Dict[str, str]]:
    deps: List[Dict[str, str]] = []

    # === Python ===
    if fname == "requirements.txt":
        for line in text.splitlines():
            line = line.strip()
            if "==" in line and not line.startswith("#"):
                name, version = line.split("==", 1)
                deps.append({"name": name.strip(), "version": version.strip(), "ecosystem": "PyPI"})

    elif fname == "Pipfile":
        in_packages = False
        for line in text.splitlines():
            line = line.strip()
            if line == "[packages]":
                in_packages = True
                continue
            elif line.startswith("["):
                in_packages = False
            if in_packages and "=" in line:
                name, version = line.split("=", 1)
                deps.append({
                    "name": name.strip(),
                    "version": version.strip().strip('"').lstrip("=="),
                    "ecosystem": "PyPI",
                })

    elif fname == "Pipfile.lock":
        try:
            lock = json.loads(text)
            for name, info in lock.get("default", {}).items():
                version = info.get("version", "").lstrip("==")
                if version:
                    deps.append({"name": name, "version": version, "ecosystem": "PyPI"})
        except Exception:
            pass

    # === Node.js ===
    elif fname == "package.json":
        try:
            pkg = json.loads(text)
            for sec in ("dependencies", "devDependencies"):
                for name, version in (pkg.get(sec) or {}).items():
                    # Clean version string
                    v_str = str(version).strip()
                    
                    # Skip non-version strings (git urls, file paths, etc)
                    if "/" in v_str or ":" in v_str or v_str in ["latest", "*", ""]:
                        continue

                    # Remove common range indicators
                    v_str = v_str.lstrip("^~>=<")
                    
                    # Simple check for semver-like structure (digit.digit)
                    # This avoids sending "1.x" or other invalid formats that OSV rejects
                    if re.match(r"^\d+(\.\d+)*", v_str):
                        deps.append({
                            "name": name,
                            "version": v_str,
                            "ecosystem": "npm",
                        })
        except Exception:
            pass

    elif fname == "package-lock.json":
        try:
            data = json.loads(text)
            if "packages" in data:
                for k, v in data["packages"].items():
                    if "version" in v:
                        name = k.split("node_modules/")[-1]
                        deps.append({
                            "name": name,
                            "version": v["version"],
                            "ecosystem": "npm",
                        })
        except Exception:
            pass

    # === Java ===
    elif fname == "pom.xml":
        for m in re.finditer(r"<artifactId>(.*?)</artifactId>\s*<version>(.*?)</version>", text):
            deps.append({"name": m.group(1), "version": m.group(2), "ecosystem": "Maven"})

    elif fname in ("build.gradle", "build.gradle.kts"):
        for m in re.finditer(r"[\"']([^:]+):([^:]+):([^\"']+)[\"']", text):
            deps.append({"name": f"{m.group(1)}:{m.group(2)}", "version": m.group(3), "ecosystem": "Maven"})

    # === Go ===
    elif fname == "go.mod":
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith("//") or line.startswith("module"):
                continue
            parts = line.split()
            if len(parts) == 2:
                deps.append({"name": parts[0], "version": parts[1], "ecosystem": "Go"})

    # === PHP ===
    elif fname == "composer.json":
        try:
            data = json.loads(text)
            for sec in ("require", "require-dev"):
                for name, version in (data.get(sec) or {}).items():
                    deps.append({
                        "name": name,
                        "version": str(version).strip("^~"),
                        "ecosystem": "Packagist",
                    })
        except Exception:
            pass

    # === .NET / C# ===
    elif fname.endswith(".csproj"):
        for m in re.finditer(r"<PackageReference\s+Include=\"(.*?)\"\s+Version=\"(.*?)\"", text):
            deps.append({"name": m.group(1), "version": m.group(2), "ecosystem": "NuGet"})

    # === Ruby ===
    elif fname == "Gemfile":
        for m in re.finditer(r"gem ['\"](.+?)['\"], ['\"](.+?)['\"]", text):
            deps.append({"name": m.group(1), "version": m.group(2), "ecosystem": "RubyGems"})

    return deps


# ------------------------------------------------------
# Deduplication Helper
# ------------------------------------------------------
def _dedupe_dependencies(deps: List[Dict[str, str]]) -> List[Dict[str, str]]:
    seen: Dict[tuple, Dict[str, str]] = {}
    for d in deps:
        key = (d.get("name"), d.get("ecosystem"))
        if key not in seen:
            seen[key] = d
    return list(seen.values())


# ------------------------------------------------------
# Cleanup Logic — Retain only last 7 days
# ------------------------------------------------------
def _cleanup_old_jobs(max_age_days: int = 7):
    """Delete workspace folders older than N days."""
    now = time.time()
    cutoff = max_age_days * 86400
    deleted = 0

    for user_dir in WORKSPACE_DIR.iterdir():
        if not user_dir.is_dir():
            continue
        for job_dir in user_dir.iterdir():
            if not job_dir.is_dir():
                continue
            age = now - job_dir.stat().st_mtime
            if age > cutoff:
                try:
                    shutil.rmtree(job_dir, ignore_errors=True)
                    deleted += 1
                except Exception as e:
                    print(f"[CLEANUP] Failed to delete {job_dir}: {e}")

    if deleted:
        print(f"[CLEANUP] 🧹 Deleted {deleted} old job(s) older than {max_age_days} days.")
