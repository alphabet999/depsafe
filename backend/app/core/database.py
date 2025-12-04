"""
DepSafe - Database Module
--------------------------
SQLite database for storing scan history and enabling comparisons.
Uses aiosqlite for async operations.
"""

import aiosqlite
import json
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
import os
from app.core import security

DB_PATH = os.getenv("DEPSAFE_DB_PATH", "depsafe_scans.db")


async def init_db():
    """Initialize the database schema."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                hashed_password TEXT NOT NULL,
                full_name TEXT,
                email TEXT,
                disabled INTEGER DEFAULT 0,
                is_admin INTEGER DEFAULT 0,
                must_change_password INTEGER DEFAULT 0
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                timestamp TEXT NOT NULL,
                repo_url TEXT,
                provider TEXT,
                scan_type TEXT,
                total_dependencies INTEGER,
                summary_json TEXT NOT NULL,
                results_json TEXT NOT NULL,
                metadata_json TEXT,
                FOREIGN KEY(user_id) REFERENCES users(id)
            )
        """)
        
        # Check if user_id column exists in scans (for migration)
        try:
            await db.execute("SELECT user_id FROM scans LIMIT 1")
        except Exception:
            print("Migrating scans table: Adding user_id column")
            await db.execute("ALTER TABLE scans ADD COLUMN user_id INTEGER REFERENCES users(id)")
        
        # Check if is_admin column exists in users (for migration)
        try:
            await db.execute("SELECT is_admin FROM users LIMIT 1")
        except Exception:
            print("Migrating users table: Adding is_admin column")
            await db.execute("ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0")
        
        # Check if must_change_password column exists in users (for migration)
        try:
            await db.execute("SELECT must_change_password FROM users LIMIT 1")
        except Exception:
            print("Migrating users table: Adding must_change_password column")
            await db.execute("ALTER TABLE users ADD COLUMN must_change_password INTEGER DEFAULT 0")

        await db.commit()
        
    await seed_default_user()

async def seed_default_user():
    """Seed the default admin user if it doesn't exist."""
    user = await get_user_by_username("depsafe_admin")
    if not user:
        print("Seeding default admin user 'depsafe_admin'")
        hashed_pwd = security.get_password_hash("Sqli@1337")
        await create_user("depsafe_admin", hashed_pwd, full_name="DepSafe Administrator", is_admin=True, must_change_password=True)


async def save_scan(
    repo_url: Optional[str],
    provider: Optional[str],
    scan_type: str,
    total_dependencies: int,
    summary: Dict[str, Any],
    results: List[Dict[str, Any]],
    user_id: Optional[int] = None,
    metadata: Optional[Dict[str, Any]] = None
) -> int:
    """Save a scan to the database. Returns the scan ID."""
    timestamp = datetime.now(timezone.utc).isoformat()
    
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute("""
            INSERT INTO scans (
                timestamp, repo_url, provider, scan_type, 
                total_dependencies, summary_json, results_json, metadata_json, user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            timestamp,
            repo_url,
            provider,
            scan_type,
            total_dependencies,
            json.dumps(summary),
            json.dumps(results),
            json.dumps(metadata) if metadata else None,
            user_id
        ))
        await db.commit()
        return cursor.lastrowid


async def get_scan(scan_id: int) -> Optional[Dict[str, Any]]:
    """Retrieve a specific scan by ID."""
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)) as cursor:
            row = await cursor.fetchone()
            if row:
                return {
                    "id": row["id"],
                    "user_id": row["user_id"],
                    "timestamp": row["timestamp"],
                    "repo_url": row["repo_url"],
                    "provider": row["provider"],
                    "scan_type": row["scan_type"],
                    "total_dependencies": row["total_dependencies"],
                    "summary": json.loads(row["summary_json"]),
                    "results": json.loads(row["results_json"]),
                    "metadata": json.loads(row["metadata_json"]) if row["metadata_json"] else None
                }
    return None


async def list_scans(limit: int = 50, offset: int = 0, user_id: Optional[int] = None, is_admin: bool = False) -> List[Dict[str, Any]]:
    """List all scans with pagination, optionally filtered by user."""
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        
        query = "SELECT * FROM scans"
        params = []
        
        # Admin can see all scans, regular users only see their own
        if not is_admin and user_id is not None:
            query += " WHERE user_id = ?"
            params.append(user_id)
            
        query += " ORDER BY timestamp DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])
        
        async with db.execute(query, tuple(params)) as cursor:
            rows = await cursor.fetchall()
            return [
                {
                    "id": row["id"],
                    "timestamp": row["timestamp"],
                    "repo_url": row["repo_url"],
                    "provider": row["provider"],
                    "scan_type": row["scan_type"],
                    "total_dependencies": row["total_dependencies"],
                    "summary": json.loads(row["summary_json"]),
                }
                for row in rows
            ]


async def delete_scan(scan_id: int, user_id: int, is_admin: bool = False) -> bool:
    """Delete a scan by ID (admin can delete any, users only their own)."""
    async with aiosqlite.connect(DB_PATH) as db:
        if is_admin:
            cursor = await db.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
        else:
            cursor = await db.execute(
                "DELETE FROM scans WHERE id = ? AND user_id = ?",
                (scan_id, user_id)
            )
        await db.commit()
        return cursor.rowcount > 0


async def compare_scans(scan_id_1: int, scan_id_2: int) -> Dict[str, Any]:
    """Compare two scans and return the differences."""
    scan1 = await get_scan(scan_id_1)
    scan2 = await get_scan(scan_id_2)
    
    if not scan1 or not scan2:
        raise ValueError("One or both scans not found")
    
    # Compare summaries
    summary_diff = {
        "scan_1": {
            "id": scan1["id"],
            "timestamp": scan1["timestamp"],
            "summary": scan1["summary"]
        },
        "scan_2": {
            "id": scan2["id"],
            "timestamp": scan2["timestamp"],
            "summary": scan2["summary"]
        },
        "changes": {
            "critical": scan2["summary"].get("CRITICAL", 0) - scan1["summary"].get("CRITICAL", 0),
            "high": scan2["summary"].get("HIGH", 0) - scan1["summary"].get("HIGH", 0),
            "medium": scan2["summary"].get("MEDIUM", 0) - scan1["summary"].get("MEDIUM", 0),
            "low": scan2["summary"].get("LOW", 0) - scan1["summary"].get("LOW", 0),
        }
    }
    
    # Find new vulnerabilities
    scan1_packages = {r["package"] for r in scan1["results"] if r.get("severity") != "NONE"}
    scan2_packages = {r["package"] for r in scan2["results"] if r.get("severity") != "NONE"}
    
    summary_diff["new_vulnerabilities"] = list(scan2_packages - scan1_packages)
    summary_diff["resolved_vulnerabilities"] = list(scan1_packages - scan2_packages)
    
    return summary_diff


async def get_scan_count() -> int:
    """Get total number of scans in database."""
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute("SELECT COUNT(*) FROM scans") as cursor:
            row = await cursor.fetchone()
            return row[0] if row else 0


# User Management Functions

async def create_user(username: str, hashed_password: str, full_name: str = None, email: str = None, is_admin: bool = False, must_change_password: bool = False) -> int:
    """Create a new user."""
    async with aiosqlite.connect(DB_PATH) as db:
        try:
            cursor = await db.execute(
                "INSERT INTO users (username, hashed_password, full_name, email, is_admin, must_change_password) VALUES (?, ?, ?, ?, ?, ?)",
                (username, hashed_password, full_name, email, 1 if is_admin else 0, 1 if must_change_password else 0)
            )
            await db.commit()
            return cursor.lastrowid
        except aiosqlite.IntegrityError:
            return None

async def get_user_by_username(username: str) -> Optional[Dict[str, Any]]:
    """Get user by username."""
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM users WHERE username = ?", (username,)) as cursor:
            row = await cursor.fetchone()
            if row:
                return dict(row)
    return None

async def update_user_profile(username: str, full_name: Optional[str], email: Optional[str]) -> bool:
    """Update user's profile information."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "UPDATE users SET full_name = ?, email = ? WHERE username = ?",
            (full_name, email, username)
        )
        await db.commit()
        return True

async def update_user_password(username: str, hashed_password: str) -> bool:
    """Update user password."""
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "UPDATE users SET hashed_password = ? WHERE username = ?",
            (hashed_password, username)
        )
        await db.commit()
        return cursor.rowcount > 0

async def clear_must_change_password(username: str) -> bool:
    """Clear the must_change_password flag after user changes password."""
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "UPDATE users SET must_change_password = 0 WHERE username = ?",
            (username,)
        )
        await db.commit()
        return cursor.rowcount > 0