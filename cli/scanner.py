import json
from pathlib import Path
from typing import List, Dict, Any

def _parse_requirements_txt(path: Path) -> List[Dict[str, str]]:
    deps = []
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if "==" in line:
            name, version = line.split("==", 1)
        else:
            name, version = line, ""
        deps.append({
            "name": name.strip(),
            "version": version.strip(),
            "ecosystem": "PyPI",
        })
    return deps

def _parse_package_json(path: Path) -> List[Dict[str, str]]:
    data = json.loads(path.read_text())
    deps = []
    for section in ("dependencies", "devDependencies"):
        for name, version in data.get(section, {}).items():
            deps.append({
                "name": name,
                "version": version.lstrip("^~"),
                "ecosystem": "npm",
            })
    return deps

def scan_project(root: str = ".") -> List[Dict[str, Any]]:
    """Detects manifest files and returns a flat list of dependencies."""
    root_path = Path(root)
    deps: List[Dict[str, str]] = []

    req = root_path / "requirements.txt"
    pkg = root_path / "package.json"

    if req.exists():
        deps.extend(_parse_requirements_txt(req))
    if pkg.exists():
        deps.extend(_parse_package_json(pkg))

    if not deps:
        raise FileNotFoundError(
            "No supported manifest found (requirements.txt or package.json)."
        )
    return deps
