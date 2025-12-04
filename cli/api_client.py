import os
from typing import List, Dict, Any
import requests

BACKEND_URL = os.getenv("DEPSAFE_API_URL", "http://localhost:8000")

def send_scan_request(deps: List[Dict[str, Any]]) -> Dict[str, Any]:
    url = f"{BACKEND_URL}/scan"
    resp = requests.post(url, json={"dependencies": deps}, timeout=60)
    resp.raise_for_status()
    return resp.json()
