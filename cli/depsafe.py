import sys
import os
import json
import click
import requests
import urllib3
from pathlib import Path
from typing import Optional

# Disable warnings for insecure requests
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Configuration
DEFAULT_BACKEND_URL = "http://localhost:8000"
CONFIG_DIR = Path.home() / ".depsafe"
CONFIG_FILE = CONFIG_DIR / "config.json"

class Config:
    def __init__(self):
        self.base_url = os.getenv("DEPSAFE_API_URL", DEFAULT_BACKEND_URL)
        self.verify_ssl = True
        self.token = None

pass_config = click.make_pass_decorator(Config, ensure=True)

def save_token(token: str, username: str):
    """Save JWT token to local config."""
    CONFIG_DIR.mkdir(exist_ok=True)
    config = {"token": token, "username": username}
    CONFIG_FILE.write_text(json.dumps(config))

def load_token() -> Optional[str]:
    """Load JWT token from local config."""
    if not CONFIG_FILE.exists():
        return None
    try:
        config = json.loads(CONFIG_FILE.read_text())
        return config.get("token")
    except Exception:
        return None

def get_auth_header():
    """Get Authorization header with JWT token."""
    token = load_token()
    if not token:
        click.echo(click.style("Error: Not logged in. Run 'depsafe login' first.", fg="red"))
        sys.exit(1)
    return {"Authorization": f"Bearer {token}"}

@click.group()
@click.option("--server", help="DepSafe server URL (e.g., https://api.depsafe.com)")
@click.option("--insecure", is_flag=True, help="Ignore SSL certificate errors")
@pass_config
def cli(config, server, insecure):
    """DepSafe - Enterprise Dependency Scanner CLI."""
    if server:
        config.base_url = server.rstrip("/")
    if insecure:
        config.verify_ssl = False

@cli.command()
@click.option("--username", prompt=True, help="Your username")
@click.option("--password", prompt=True, hide_input=True, help="Your password")
@pass_config
def login(config, username, password):
    """Log in to DepSafe backend."""
    url = f"{config.base_url}/token"
    try:
        resp = requests.post(
            url, 
            data={"username": username, "password": password},
            verify=config.verify_ssl
        )
        if resp.status_code == 200:
            token = resp.json().get("access_token")
            save_token(token, username)
            click.echo(click.style(f"✅ Successfully logged in as {username}", fg="green"))
        else:
            click.echo(click.style(f"❌ Login failed: {resp.json().get('detail')}", fg="red"))
    except requests.exceptions.SSLError:
        click.echo(click.style("❌ SSL Error: Certificate verification failed. Use --insecure to ignore.", fg="red"))
    except Exception as e:
        click.echo(click.style(f"❌ Connection error: {e}", fg="red"))

@cli.command()
@click.argument("repo_url")
@click.option("--provider", default="github", type=click.Choice(["github", "gitlab", "bitbucket"]), help="Git provider")
@click.option("--token", help="Git provider access token (optional)")
@pass_config
def scan_repo(config, repo_url, provider, token):
    """Scan a remote repository."""
    headers = get_auth_header()
    payload = {
        "repo_url": repo_url,
        "provider": provider,
        "token": token
    }
    
    click.echo(f"🚀 Starting scan for {repo_url}...")
    
    try:
        # 1. Start Scan
        resp = requests.post(
            f"{config.base_url}/scan/repo", 
            json=payload, 
            headers=headers,
            verify=config.verify_ssl
        )
        
        if resp.status_code == 200:
            data = resp.json()
            summary = data.get("summary", {})
            results = data.get("results", [])
            
            # Save scan to history to get ID
            history_payload = {
                "repo_url": repo_url,
                "provider": provider,
                "scan_type": "repo",
                "total_dependencies": len(data.get("dependencies", [])),
                "summary": summary,
                "results": results,
                "metadata": {"timestamp": "now"}
            }
            
            save_resp = requests.post(
                f"{config.base_url}/history/save", 
                json=history_payload, 
                headers=headers,
                verify=config.verify_ssl
            )
            scan_id = "UNKNOWN"
            if save_resp.status_code == 200:
                scan_id = save_resp.json().get("scan_id")
            
            click.echo(click.style("\n✅ Scan Complete!", fg="green"))
            click.echo(f"Scan ID: {scan_id}")
            click.echo("\nSummary:")
            for severity, count in summary.items():
                color = "red" if severity in ["CRITICAL", "HIGH"] else "yellow" if severity == "MEDIUM" else "green"
                click.echo(click.style(f"  {severity}: {count}", fg=color))
                
            click.echo(f"\nTo export PDF:  depsafe export-pdf {scan_id}")
            click.echo(f"To export CSV:  depsafe export-csv {scan_id}")
            click.echo(f"To export JSON: depsafe export-json {scan_id}")
            
        elif resp.status_code == 401:
             click.echo(click.style("❌ Session expired. Please login again.", fg="red"))
        else:
            click.echo(click.style(f"❌ Scan failed: {resp.text}", fg="red"))
            
    except requests.exceptions.SSLError:
        click.echo(click.style("❌ SSL Error: Certificate verification failed. Use --insecure to ignore.", fg="red"))
    except Exception as e:
        click.echo(click.style(f"❌ Error: {e}", fg="red"))

@cli.command()
@click.argument("scan_id")
@click.option("--output", default="report.pdf", help="Output filename")
@pass_config
def export_pdf(config, scan_id, output):
    """Export scan report as PDF."""
    _export_report(config, scan_id, "pdf", output)

@cli.command()
@click.argument("scan_id")
@click.option("--output", default="report.csv", help="Output filename")
@pass_config
def export_csv(config, scan_id, output):
    """Export scan report as CSV."""
    _export_report(config, scan_id, "csv", output)

@cli.command()
@click.argument("scan_id")
@click.option("--output", default="report.json", help="Output filename")
@pass_config
def export_json(config, scan_id, output):
    """Export scan report as JSON."""
    _export_report(config, scan_id, "json", output)

def _export_report(config, scan_id, format_type, output):
    """Helper to export reports."""
    headers = get_auth_header()
    click.echo(f"📄 Generating {format_type.upper()} for Scan #{scan_id}...")
    
    try:
        resp = requests.get(
            f"{config.base_url}/export/{format_type}/{scan_id}", 
            headers=headers,
            verify=config.verify_ssl
        )
        
        if resp.status_code == 200:
            mode = "wb" if format_type == "pdf" else "w"
            encoding = None if format_type == "pdf" else "utf-8"
            
            with open(output, mode, encoding=encoding) as f:
                f.write(resp.content if mode == "wb" else resp.text)
            click.echo(click.style(f"✅ Report saved to {output}", fg="green"))
        elif resp.status_code == 401:
             click.echo(click.style("❌ Session expired. Please login again.", fg="red"))
        else:
            click.echo(click.style(f"❌ Export failed: {resp.text}", fg="red"))
            
    except requests.exceptions.SSLError:
        click.echo(click.style("❌ SSL Error: Certificate verification failed. Use --insecure to ignore.", fg="red"))
    except Exception as e:
        click.echo(click.style(f"❌ Error: {e}", fg="red"))

if __name__ == "__main__":
    cli()
