# DepSafe (Recursive Repo Scanning)

This bundle extends the previous multi-provider version by:

- Recursively scanning GitHub, GitLab, and Bitbucket repositories for dependency manifests
- Parsing all matching files and deduplicating dependencies across the whole repo

Queueing and rate-limits:

- The updated architecture includes a lightweight in-memory work queue (dev-only) that can schedule repo scans when providers rate-limit the scan. The `/scan/repo` endpoint supports a `queue` boolean to enqueue a job for asynchronous processing.
