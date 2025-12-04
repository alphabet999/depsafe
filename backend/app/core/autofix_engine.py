import json
import os
import re
import shutil
from pathlib import Path
from typing import Dict, Any
import subprocess
from datetime import datetime
from git import Repo, GitCommandError

import aiofiles

# Workspace (same as repo_scanner)
WORKSPACE_DIR = Path(__file__).resolve().parent / "depsafe_workspace"


# ============================================================
# 🚀 PUSH FIXES BACK TO GITHUB
# ============================================================
async def push_autofix_changes(user: str, job_id: str, token: str, commit_author: str = "DepSafe Bot <bot@depsafe.ai>") -> Dict[str, Any]:
    """
    Commits and pushes all autofix changes to a new branch in the cloned repo.
    """
    job_dir = WORKSPACE_DIR / user / job_id
    repo_dir = job_dir / "repo"

    if not repo_dir.exists():
        raise FileNotFoundError(f"No repo found for {job_id}")

    repo = Repo(repo_dir)
    if repo.is_dirty(untracked_files=True):
        # Commit all manifest changes
        branch_name = f"depsafe-autofix-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        print(f"[AUTOFIX] Creating branch: {branch_name}")
        repo.git.checkout("-b", branch_name)
        repo.git.add(A=True)
        repo.index.commit("DepSafe AutoFix: Updated vulnerable dependencies", author=commit_author)

        # Prepare authenticated remote URL
        origin = repo.remote("origin")
        remote_url = origin.url
        if "github.com" in remote_url and "@" not in remote_url:
            remote_url = remote_url.replace("https://", f"https://{token}@")

        # Push the branch
        try:
            print(f"[AUTOFIX] Pushing branch {branch_name} to remote")
            repo.git.push(remote_url, f"HEAD:refs/heads/{branch_name}")
            print("[AUTOFIX] Push successful ✅")
        except GitCommandError as e:
            raise RuntimeError(f"Failed to push branch: {e}")

        return {
            "status": "success",
            "branch": branch_name,
            "message": f"Pushed autofix branch '{branch_name}' to remote.",
        }

    else:
        return {"message": "No changes to commit or push."}

# ============================================================
# 🧠 AUTO-FIX ENTRY POINT
# ============================================================
async def autofix_repo(user: str, job_id: str) -> Dict[str, Any]:
    """
    Automatically applies safe dependency version updates
    based on OSV results saved under depsafe_workspace/{user}/{job_id}/osv_results.json.
    """
    job_dir = WORKSPACE_DIR / user / job_id
    repo_dir = job_dir / "repo"
    osv_file = job_dir / "osv_results.json"
    scan_file = job_dir / "scan.json"

    if not repo_dir.exists():
        raise FileNotFoundError(f"Repo not found for job {job_id}")
    if not osv_file.exists():
        raise FileNotFoundError("OSV results not found (run vulnerability scan first)")

    print(f"[AUTOFIX] Loading OSV results from {osv_file}")
    async with aiofiles.open(osv_file, "r", encoding="utf-8") as f:
        osv_data = json.loads(await f.read())

    fixes = _extract_fixes_from_osv(osv_data)
    if not fixes:
        return {"message": "No fixes required, all dependencies are up to date."}

    print(f"[AUTOFIX] {len(fixes)} fixes will be applied")

    # Apply fixes across repo files
    fixed_files = []
    for root, _, files in os.walk(repo_dir):
        for fname in files:
            if _is_supported_manifest(fname):
                path = Path(root) / fname
                changed = await _apply_fixes_in_file(path, fixes)
                if changed:
                    fixed_files.append(str(path.relative_to(repo_dir)))

    # Save updated dependency list
    if scan_file.exists():
        async with aiofiles.open(scan_file, "r", encoding="utf-8") as f:
            scan_data = json.loads(await f.read())
        for dep in scan_data["dependencies"]:
            name = dep["name"]
            if name in fixes:
                dep["version"] = fixes[name]
        async with aiofiles.open(job_dir / "scan_fixed.json", "w", encoding="utf-8") as f:
            await f.write(json.dumps(scan_data, indent=2))

    return {
        "status": "success",
        "applied_fixes": fixes,
        "files_modified": fixed_files,
        "message": f"Applied {len(fixes)} fixes successfully",
    }


# ============================================================
# 🧩 EXTRACT FIXES FROM OSV DATA
# ============================================================
def _extract_fixes_from_osv(osv_data: Dict[str, Any]) -> Dict[str, str]:
    """
    Converts OSV results into a {dependency_name: fixed_version} mapping.
    """
    fixes = {}
    vulns = osv_data.get("vulnerabilities", [])
    for v in vulns:
        affected = v.get("affected", [])
        for a in affected:
            pkg = a.get("package", {}).get("name")
            ranges = a.get("ranges", [])
            for r in ranges:
                for event in r.get("events", []):
                    if "fixed" in event:
                        fixes[pkg] = event["fixed"]
    return fixes


# ============================================================
# 🧰 APPLY FIXES IN MANIFEST FILES
# ============================================================
async def _apply_fixes_in_file(path: Path, fixes: Dict[str, str]) -> bool:
    """
    Update versions in known manifest files directly.
    """
    text = path.read_text(encoding="utf-8", errors="ignore")
    original_text = text

    fname = path.name

    # --- Python ---
    if fname == "requirements.txt":
        lines = []
        for line in text.splitlines():
            match = re.match(r"([a-zA-Z0-9_.\-]+)==([0-9a-zA-Z_.\-]+)", line)
            if match:
                pkg, _ = match.groups()
                if pkg in fixes:
                    line = f"{pkg}=={fixes[pkg]}"
            lines.append(line)
        text = "\n".join(lines)

    # --- Node.js ---
    elif fname == "package.json":
        try:
            data = json.loads(text)
            for sec in ("dependencies", "devDependencies"):
                if sec in data:
                    for pkg in data[sec]:
                        if pkg in fixes:
                            data[sec][pkg] = fixes[pkg]
            text = json.dumps(data, indent=2)
        except Exception as e:
            print(f"[WARN] Failed to patch {fname}: {e}")

    # --- Java (Maven) ---
    elif fname == "pom.xml":
        for name, version in fixes.items():
            pattern = rf"(<artifactId>{re.escape(name)}</artifactId>\s*<version>)(.*?)(</version>)"
            text = re.sub(pattern, rf"\1{version}\3", text)

    # --- Gradle ---
    elif fname in ("build.gradle", "build.gradle.kts"):
        for name, version in fixes.items():
            pattern = rf"(['\"]{re.escape(name)}:[^:]+:)([^'\"]+)(['\"])"
            text = re.sub(pattern, rf"\g<1>{version}\3", text)

    # --- Go ---
    elif fname == "go.mod":
        for name, version in fixes.items():
            pattern = rf"({re.escape(name)}\s+)(v[0-9]+\.[0-9]+\.[0-9]+)"
            text = re.sub(pattern, rf"\g<1>{version}", text)

    # --- PHP ---
    elif fname == "composer.json":
        try:
            data = json.loads(text)
            for sec in ("require", "require-dev"):
                if sec in data:
                    for pkg in data[sec]:
                        if pkg in fixes:
                            data[sec][pkg] = fixes[pkg]
            text = json.dumps(data, indent=2)
        except Exception as e:
            print(f"[WARN] Failed to patch composer.json: {e}")

    if text != original_text:
        async with aiofiles.open(path, "w", encoding="utf-8") as f:
            await f.write(text)
        print(f"[AUTOFIX] Updated {path}")
        return True

    return False


# ============================================================
# 🧩 HELPER
# ============================================================
def _is_supported_manifest(fname: str) -> bool:
    return bool(re.search(
        r"(requirements\.txt|package\.json|pom\.xml|build\.gradle|build\.gradle\.kts|go\.mod|composer\.json)$",
        fname
    ))


# ============================================================
# 🧹 OPTIONAL CLEANUP
# ============================================================
async def cleanup_autofix(user: str, job_id: str):
    """Remove workspace for a job if no longer needed."""
    job_dir = WORKSPACE_DIR / user / job_id
    if job_dir.exists():
        shutil.rmtree(job_dir, ignore_errors=True)
        print(f"[CLEANUP] Removed {job_dir}")
