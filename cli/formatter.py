from typing import Dict, Any, List

def _color(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m"

def _severity_color(sev: str) -> str:
    sev = (sev or "").upper()
    if sev == "CRITICAL":
        return "31"   # red
    if sev == "HIGH":
        return "91"   # bright red
    if sev == "MEDIUM":
        return "33"   # yellow
    if sev == "LOW":
        return "32"   # green
    return "37"       # white

def print_report(result: Dict[str, Any]) -> None:
    summary = result.get("summary", {})
    items: List[Dict[str, Any]] = result.get("results", [])

    print("\nDependency Scan Report")
    print("-" * 60)

    for item in items:
        name = item.get("package", "unknown")
        version = item.get("version", "")
        severity = item.get("severity", "UNKNOWN")
        cve = ", ".join(item.get("cves", [])) or "-"
        desc = item.get("summary", "")
        fixed = item.get("fixed_version", "")

        sev_col = _severity_color(severity)
        sev_txt = _color(severity, sev_col)

        print(f"{name}=={version}  [{sev_txt}]")
        print(f"  CVE: {cve}")
        if desc:
            print(f"  {desc}")
        if fixed:
            print(f"  Fixed in: {fixed}")
        print()

    print("-" * 60)
    print("Summary:")
    for k, v in summary.items():
        print(f"  {k}: {v}")
    print()
