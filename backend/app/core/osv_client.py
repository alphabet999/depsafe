from typing import List, Dict, Any
import httpx
import asyncio

OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch"
OSV_VULN_URL = "https://api.osv.dev/v1/vulns/"

async def fetch_vulnerability_details(client: httpx.AsyncClient, vuln_id: str) -> Dict[str, Any]:
    """Fetch full vulnerability details by ID."""
    try:
        resp = await client.get(f"{OSV_VULN_URL}{vuln_id}")
        resp.raise_for_status()
        return resp.json()
    except Exception as e:
        print(f"Warning: Failed to fetch details for {vuln_id}: {e}")
        return {"id": vuln_id}  # Return minimal data on error

async def query_dependencies(deps: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Query OSV.dev for a batch of dependencies.

    Each dep dict should have: name, version, ecosystem.
    """
    if not deps:
        return []

    queries = []
    for d in deps:
        name = d.get("name")
        version = d.get("version")
        ecosystem = d.get("ecosystem", "PyPI")
        
        # Skip if essential data is missing
        if not name or not version:
            continue
            
        queries.append({
            "package": {
                "name": name,
                "ecosystem": ecosystem,
            },
            "version": version,
        })

    async with httpx.AsyncClient(timeout=30) as client:
        # Step 1: Get vulnerability IDs from batch query
        payload = {"queries": queries}
        print(f"DEBUG: Sending {len(queries)} queries to OSV. Sample: {queries[:2]}")
        resp = await client.post(OSV_BATCH_URL, json=payload)
        try:
            resp.raise_for_status()
        except httpx.HTTPStatusError as e:
            print(f"OSV API Error: {e.response.text}")
            print(f"Payload causing error: {payload}")
            raise e
        data = resp.json()
        print(f"DEBUG: OSV Response: {len(data.get('results', []))} results")

        # Step 2: Fetch full details for each vulnerability
        results: List[Dict[str, Any]] = []
        for dep, res in zip(deps, data.get("results", [])):
            vulns_minimal = res.get("vulns") or []
            
            # Fetch full details for each vulnerability
            vuln_details = []
            if vulns_minimal:
                vuln_ids = [v.get("id") for v in vulns_minimal if v.get("id")]
                print(f"DEBUG: Fetching details for {len(vuln_ids)} vulnerabilities in {dep['name']}")
                
                # Fetch all vulnerability details concurrently
                detail_tasks = [fetch_vulnerability_details(client, vid) for vid in vuln_ids]
                vuln_details = await asyncio.gather(*detail_tasks)
            
            results.append({
                "package": dep["name"],
                "version": dep["version"],
                "ecosystem": dep.get("ecosystem", "PyPI"),
                "vulns": vuln_details,
            })
    
    return results
