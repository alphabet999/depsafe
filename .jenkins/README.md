# Jenkins Pipeline Configuration for DepSafe

This directory contains Jenkins pipeline configurations for integrating DepSafe vulnerability scanning into your CI/CD workflow.

## Quick Start

1. **Copy the Jenkinsfile** to your repository root
2. **Configure Jenkins credentials** for your Git provider
3. **Update the DEPSAFE_SERVER** environment variable
4. **Push to trigger** the pipeline

## Prerequisites

### Jenkins Setup

1. **Install Required Plugins:**
   - Git Plugin
   - Pipeline Plugin
   - Credentials Plugin

2. **Configure Credentials:**

   Add the following credentials in Jenkins (Manage Jenkins → Credentials):

   **DepSafe Authentication:**
   - **DepSafe Credentials**: ID `depsafe-credentials`
     - Kind: Username with password
     - Username: `depsafe_admin` (or your DepSafe username)
     - Password: Your DepSafe password
     - Description: DepSafe backend authentication

   **Git Provider Tokens:**
   - **GitHub Token**: ID `github-token`
     - Kind: Secret text
     - Secret: Your GitHub Personal Access Token
   
   - **GitLab Token**: ID `gitlab-token`
     - Kind: Secret text
     - Secret: Your GitLab Personal Access Token
   
   - **Bitbucket Token**: ID `bitbucket-token`
     - Kind: Secret text
     - Secret: Your Bitbucket App Password

### DepSafe Server

Ensure your DepSafe server is accessible from Jenkins:

```bash
# Test connectivity
curl -k https://depsafe.company.com/health
```

## Configuration

### Environment Variables

Edit the `Jenkinsfile` and update:

```groovy
environment {
    DEPSAFE_SERVER = 'https://depsafe.company.com'  // Your DepSafe server URL
    DEPSAFE_CLI_PATH = 'cli'                        // Path to CLI directory
}
```

### Credential IDs

If you use different credential IDs, update these lines:

```groovy
token = credentials('github-token')   // Change to your credential ID
token = credentials('gitlab-token')   // Change to your credential ID
token = credentials('bitbucket-token') // Change to your credential ID
```

## Pipeline Stages

The pipeline consists of three stages:

### 1. Setup
- Installs DepSafe CLI dependencies
- Prepares the environment

### 2. DepSafe Scan
- Auto-detects Git provider (GitHub/GitLab/Bitbucket)
- Retrieves appropriate credentials
- Runs vulnerability scan on the repository

### 3. Export Results
- Exports scan results as JSON
- Generates PDF report
- Archives artifacts

## Webhook Configuration

### GitHub

1. Go to your repository → Settings → Webhooks
2. Add webhook:
   - Payload URL: `http://jenkins.company.com/github-webhook/`
   - Content type: `application/json`
   - Events: `Just the push event`

### GitLab

1. Go to your project → Settings → Webhooks
2. Add webhook:
   - URL: `http://jenkins.company.com/project/YOUR_PROJECT`
   - Trigger: `Push events`
   - SSL verification: Enable (if using HTTPS)

### Bitbucket

1. Go to your repository → Settings → Webhooks
2. Add webhook:
   - Title: `Jenkins`
   - URL: `http://jenkins.company.com/bitbucket-hook/`
   - Triggers: `Repository push`

## Advanced Configuration

### Fail Build on Critical Vulnerabilities

Add this to the scan stage:

```groovy
script {
    def scanOutput = sh(
        script: "cd ${DEPSAFE_CLI_PATH} && python depsafe.py scan-repo ...",
        returnStdout: true
    )
    
    // Parse output and fail if critical vulnerabilities found
    if (scanOutput.contains('CRITICAL')) {
        error 'Critical vulnerabilities detected!'
    }
}
```

### Notifications

Add to the `post` section:

```groovy
post {
    failure {
        emailext (
            subject: "DepSafe Scan Failed: ${env.JOB_NAME}",
            body: "Vulnerability scan failed for ${env.BUILD_URL}",
            to: 'security-team@company.com'
        )
    }
}
```

### Scheduled Scans

Add to the pipeline:

```groovy
triggers {
    cron('H 2 * * *')  // Run daily at 2 AM
}
```

## Troubleshooting

### SSL Certificate Errors

If using self-signed certificates, the `--insecure` flag is already included:

```bash
python depsafe.py --server ${DEPSAFE_SERVER} --insecure scan-repo ...
```

For production, install the certificate on Jenkins agents.

### Authentication Issues

Verify credentials are correctly configured:

```bash
# Test from Jenkins agent
python depsafe.py --server https://depsafe.company.com login
```

### Network Connectivity

Ensure Jenkins can reach the DepSafe server:

```bash
# From Jenkins agent
curl -k https://depsafe.company.com/docs
```

## Example Output

```
[Pipeline] stage (DepSafe Scan)
Detected GitHub repository
Scanning https://github.com/company/repo with DepSafe...
✓ Scan completed successfully
Found 3 vulnerabilities: 1 HIGH, 2 MEDIUM

[Pipeline] stage (Export Results)
Exporting scan results...
✓ Results exported to scan-results.json
✓ PDF report generated
```

## Support

For issues or questions:
- Check the [DepSafe Documentation](../README.md)
- Review Jenkins logs: `${JENKINS_HOME}/jobs/${JOB_NAME}/builds/${BUILD_NUMBER}/log`
