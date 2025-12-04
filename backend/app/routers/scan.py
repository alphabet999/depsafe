from typing import List, Dict, Any, Literal
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel

from app.core import osv_client, risk_scoring, repo_scanner
from app.routers import auth

router = APIRouter(tags=["scan"])

class Dependency(BaseModel):
    name: str
    version: str
    ecosystem: str

class ScanRequest(BaseModel):
    dependencies: List[Dependency]

class RepoScanRequest(BaseModel):
    provider: Literal["github", "gitlab", "bitbucket"]
    repo_url: str
    token: str | None = None
    username: str | None = None  # for bitbucket app password
    queue: bool | None = False

@router.post("/scan")
async def scan_dependencies(
    payload: ScanRequest,
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    deps = [d.model_dump() for d in payload.dependencies]
    raw_results = await osv_client.query_dependencies(deps)
    scored = risk_scoring.score_results(raw_results)
    summary = risk_scoring.summarize(scored)
    return {"summary": summary, "results": scored}

@router.post("/scan/repo")
async def scan_repository(
    payload: RepoScanRequest,
    request: Request,
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    try:
        import asyncio
        print("[DEBUG] About to call fetch_repo_dependencies (in thread)")
        deps = await asyncio.to_thread(
            repo_scanner.fetch_repo_dependencies,
            provider=payload.provider,
            repo_url=payload.repo_url,
            token=payload.token,
            username=payload.username,
        )
        print(f"[DEBUG] fetch_repo_dependencies returned: {len(deps)} dependencies")
    except ValueError as e:
        print(f"[DEBUG] ValueError caught: {e}")
        # If this is a rate-limit case and the caller opted-in for queueing, enqueue the job
        if "rate limit" in str(e).lower() and payload.queue:
            # Enqueue job for background processing
            if not hasattr(request.app.state, "scan_queue"):
                raise HTTPException(status_code=500, detail="Background queue not available on server")
            job = {
                "provider": payload.provider,
                "repo_url": payload.repo_url,
                "token": payload.token,
                "username": payload.username,
                "user_id": current_user.get("id"),
                "attempts": 0,
            }
            await request.app.state.scan_queue.put(job)
            return {"status": "queued", "message": "Scan scheduled and will be processed asynchronously."}
        if "rate limit" in str(e).lower():
            # Suggest queueing the job for async retry
            raise HTTPException(status_code=429, detail=f"{str(e)} — consider re-submitting with 'queue': true to schedule asynchronous retry")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        print(f"ERROR TRACEBACK: {tb}")
        
        # Write to file for debugging
        with open("error_traceback.txt", "w") as f:
            f.write(tb)
        
        raise HTTPException(status_code=500, detail=f"Failed to fetch repo: {e}\nTraceback: {tb}")

    print(f"[DEBUG] Checking if deps is empty: {not deps}")
    if not deps:
        raise HTTPException(status_code=400, detail="No supported manifest files found in repository.")

    print(f"[DEBUG] About to call query_dependencies with {len(deps)} deps")
    raw_results = await osv_client.query_dependencies(deps)
    print(f"[DEBUG] query_dependencies returned {len(raw_results)} results")
    
    print("[DEBUG] About to call score_results")
    scored = risk_scoring.score_results(raw_results)
    print("[DEBUG] About to call summarize")
    summary = risk_scoring.summarize(scored)
    print("[DEBUG] Returning response")
    return {"summary": summary, "results": scored, "dependencies": deps}

@router.get("/test")
async def test_endpoint():
    """Test endpoint to verify server is running latest code"""
    return {"status": "ok", "message": "Server is running LATEST code - v2024-11-30-08:25", "fetch_is_async": str(type(repo_scanner.fetch_repo_dependencies))}
