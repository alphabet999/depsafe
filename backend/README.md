# DepSafe Backend (with multi-provider repo scanning)

FastAPI backend that:

- Scans dependency lists via OSV.dev (`/scan`)
- Scans GitHub, GitLab, Bitbucket repositories for manifests and then vulnerabilities (`/scan/repo`)

Additional notes:

- The `/scan/repo` endpoint accepts `queue` boolean to schedule the repo scan if provider rate limits the request. When `queue` is set, the server will enqueue the job and process it asynchronously with retries/backoff on rate limits.
