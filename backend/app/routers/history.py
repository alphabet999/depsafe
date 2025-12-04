"""
DepSafe - History Router
------------------------
API endpoints for managing scan history
"""

from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from app.core import database
from app.routers import auth

router = APIRouter(prefix="/history", tags=["history"])


class SaveScanRequest(BaseModel):
    repo_url: Optional[str] = None
    provider: Optional[str] = None
    scan_type: str  # "repo" or "manual"
    total_dependencies: int
    summary: Dict[str, int]
    results: List[Dict[str, Any]]
    metadata: Optional[Dict[str, Any]] = None


@router.post("/save")
async def save_scan(
    payload: SaveScanRequest, 
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    """Save a scan to the database."""
    try:
        scan_id = await database.save_scan(
            repo_url=payload.repo_url,
            provider=payload.provider,
            scan_type=payload.scan_type,
            total_dependencies=payload.total_dependencies,
            summary=payload.summary,
            results=payload.results,
            metadata=payload.metadata,
            user_id=current_user["id"]
        )
        return {"success": True, "scan_id": scan_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save scan: {str(e)}")


@router.get("/list")
async def list_scans(
    limit: int = 50, 
    offset: int = 0, 
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    """List all saved scans with pagination."""
    try:
        is_admin = current_user.get("is_admin", False)
        scans = await database.list_scans(
            limit=limit, 
            offset=offset, 
            user_id=current_user["id"],
            is_admin=is_admin
        )
        total = await database.get_scan_count()
        return {
            "scans": scans,
            "total": total,
            "limit": limit,
            "offset": offset
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list scans: {str(e)}")


@router.get("/{scan_id}")
async def get_scan(
    scan_id: int, 
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    """Retrieve a specific scan by ID."""
    scan = await database.get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Admin can view any scan, regular users only their own
    is_admin = current_user.get("is_admin", False)
    if not is_admin and scan.get("user_id") is not None and scan["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to view this scan")
        
    return scan


@router.delete("/{scan_id}")
async def delete_scan(
    scan_id: int, 
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    """Delete a scan by ID."""
    scan = await database.get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Admin can delete any scan, regular users only their own
    is_admin = current_user.get("is_admin", False)
    if not is_admin and scan.get("user_id") is not None and scan["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this scan")

    deleted = await database.delete_scan(scan_id, current_user["id"], is_admin=is_admin)
    if not deleted:
        raise HTTPException(status_code=404, detail="Scan not found")
    return {"success": True, "message": "Scan deleted successfully"}


@router.get("/compare/{scan_id_1}/{scan_id_2}")
async def compare_scans(
    scan_id_1: int, 
    scan_id_2: int, 
    current_user: dict = Depends(auth.get_current_user)
) -> Dict[str, Any]:
    """Compare two scans and return the differences."""
    try:
        scan1 = await database.get_scan(scan_id_1)
        scan2 = await database.get_scan(scan_id_2)
        
        if not scan1 or not scan2:
             raise ValueError("One or both scans not found")
        
        # Admin can compare any scans, regular users only their own
        is_admin = current_user.get("is_admin", False)
        if not is_admin:
            if (scan1.get("user_id") is not None and scan1["user_id"] != current_user["id"]) or \
               (scan2.get("user_id") is not None and scan2["user_id"] != current_user["id"]):
                raise HTTPException(status_code=403, detail="Not authorized to compare these scans")

        comparison = await database.compare_scans(scan_id_1, scan_id_2)
        return comparison
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to compare scans: {str(e)}")
