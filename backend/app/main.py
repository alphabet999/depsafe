from fastapi import FastAPI
import asyncio
from fastapi.middleware.cors import CORSMiddleware
from app.routers import scan, export, history, auth
from app.core import database, repo_scanner  # 👈 added repo_scanner import

app = FastAPI(title="DepSafe Backend", version="0.4.0")

# ✅ Add CORS middleware before routes
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ✅ Initialize database & background tasks on startup
@app.on_event("startup")
async def startup_event():
    await database.init_db()

    # Background scan queue
    app.state.scan_queue = asyncio.Queue()
    app.state.scan_worker_task = asyncio.create_task(_scan_queue_worker(app.state.scan_queue))

    # 🧹 Start periodic cleanup task for workspace (every 12h)
    app.state.cleanup_task = asyncio.create_task(_periodic_workspace_cleanup())


# ✅ Worker that processes scheduled repo scan jobs
async def _scan_queue_worker(queue: asyncio.Queue):
    """Background worker that processes scheduled repo scan jobs."""
    from app.core import osv_client, risk_scoring, database as db
    import time

    MAX_ATTEMPTS = 5
    while True:
        job = await queue.get()
        try:
            provider = job.get("provider")
            repo_url = job.get("repo_url")
            token = job.get("token")
            username = job.get("username")
            user_id = job.get("user_id")
            attempts = job.get("attempts", 0)

            print(f"[scan_queue] Processing job for {repo_url} (attempt {attempts+1})")

            deps = await asyncio.to_thread(repo_scanner.fetch_repo_dependencies, provider, repo_url, token, username)
            if not deps:
                print(f"[scan_queue] No dependencies found for {repo_url}")
                continue

            raw_results = await osv_client.query_dependencies(deps)
            scored = risk_scoring.score_results(raw_results)
            summary = risk_scoring.summarize(scored)

            await db.save_scan(repo_url, provider, "repo", len(deps), summary, scored, user_id)
            print(f"[scan_queue] ✅ Completed job for {repo_url}: {len(deps)} dependencies saved")

        except ValueError as e:
            # Retry on rate limit errors
            attempts = job.get("attempts", 0) + 1
            if attempts < MAX_ATTEMPTS and "rate limit" in str(e).lower():
                backoff_seconds = min(60 * (2 ** (attempts - 1)), 3600)
                job["attempts"] = attempts
                print(f"[scan_queue] Rate-limited for {repo_url}. Retrying in {backoff_seconds}s.")
                asyncio.create_task(_delayed_requeue(queue, job, backoff_seconds))
            else:
                print(f"[scan_queue] ❌ Failed job for {repo_url}: {e}")

        except Exception as e:
            print(f"[scan_queue] ⚠️ Unhandled error processing {repo_url}: {e}")

        finally:
            queue.task_done()


async def _delayed_requeue(queue, job, delay):
    await asyncio.sleep(delay)
    await queue.put(job)


# ✅ Scheduled cleanup for workspace folders
async def _periodic_workspace_cleanup():
    """Deletes old workspace folders older than 7 days (runs every 12 hours)."""
    while True:
        try:
            repo_scanner._cleanup_old_jobs(max_age_days=7)
        except Exception as e:
            print(f"[CLEANUP] ⚠️ Error during scheduled cleanup: {e}")
        await asyncio.sleep(12 * 3600)  # Run every 12 hours


# ✅ Include routers
app.include_router(auth.router)
app.include_router(scan.router)
app.include_router(export.router)  # Legacy /export endpoints
app.include_router(history.router)


# ✅ Healthcheck routes
@app.get("/health")
async def health():
    return {"status": "ok"}


@app.options("/health")
async def health_options():
    return {"status": "ok"}

@app.post("/cleanup/workspace")
async def cleanup_workspace():
    """
    Manually trigger cleanup of old workspace folders.
    Keeps only the last 7 days of job directories.
    """
    repo_scanner._cleanup_old_jobs(max_age_days=7)
    return {"status": "ok", "message": "Workspace cleanup completed (kept last 7 days)."}

# Note: Server is started via command line with SSL certificates
# See start_depsafe.bat or start_depsafe.sh for startup configuration