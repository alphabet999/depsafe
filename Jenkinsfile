pipeline {
    agent any
    
    environment {
        DEPSAFE_SERVER = 'https://depsafe.company.com'  // Change to your DepSafe server URL
        DEPSAFE_CLI_PATH = 'cli'
    }
    
    stages {
        stage('Setup') {
            steps {
                script {
                    echo 'Setting up DepSafe CLI...'
                    sh """
                        cd ${DEPSAFE_CLI_PATH}
                        pip install -r requirements.txt
                    """
                }
            }
        }
        
        stage('Authenticate with DepSafe') {
            steps {
                script {
                    echo 'Authenticating with DepSafe backend...'
                    withCredentials([usernamePassword(
                        credentialsId: 'depsafe-credentials',
                        usernameVariable: 'DEPSAFE_USER',
                        passwordVariable: 'DEPSAFE_PASS'
                    )]) {
                        sh """
                            cd ${DEPSAFE_CLI_PATH}
                            # Login to DepSafe (stores session token)
                            echo "${DEPSAFE_PASS}" | python depsafe.py --server ${DEPSAFE_SERVER} --insecure login --username ${DEPSAFE_USER}
                        """
                    }
                }
            }
        }
        
        stage('DepSafe Scan') {
            steps {
                script {
                    def provider = ''
                    def token = ''
                    def repoUrl = ''
                    
                    // Detect Git provider and set credentials
                    if (env.GIT_URL.contains('github.com')) {
                        provider = 'github'
                        token = credentials('github-token')  // Jenkins credential ID
                        repoUrl = env.GIT_URL
                        echo 'Detected GitHub repository'
                    } else if (env.GIT_URL.contains('gitlab.com')) {
                        provider = 'gitlab'
                        token = credentials('gitlab-token')  // Jenkins credential ID
                        repoUrl = env.GIT_URL
                        echo 'Detected GitLab repository'
                    } else if (env.GIT_URL.contains('bitbucket.org')) {
                        provider = 'bitbucket'
                        token = credentials('bitbucket-token')  // Jenkins credential ID
                        repoUrl = env.GIT_URL
                        echo 'Detected Bitbucket repository'
                    } else {
                        error 'Unknown Git provider'
                    }
                    
                    echo "Scanning ${repoUrl} with DepSafe..."
                    
                    // Run DepSafe scan
                    sh """
                        cd ${DEPSAFE_CLI_PATH}
                        python depsafe.py --server ${DEPSAFE_SERVER} --insecure \
                            scan-repo ${repoUrl} \
                            --provider ${provider} \
                            --token ${token}
                    """
                }
            }
        }
        
        stage('Export Results') {
            steps {
                script {
                    echo 'Exporting scan results...'
                    // Get the latest scan ID (you may need to implement this)
                    sh """
                        cd ${DEPSAFE_CLI_PATH}
                        # Export as JSON for archiving
                        python depsafe.py --server ${DEPSAFE_SERVER} --insecure \
                            export-json \${SCAN_ID} > scan-results.json
                        
                        # Export as PDF for reporting
                        python depsafe.py --server ${DEPSAFE_SERVER} --insecure \
                            export-pdf \${SCAN_ID}
                    """
                }
            }
        }
    }
    
    post {
        always {
            // Archive scan results
            archiveArtifacts artifacts: 'cli/scan-results.json', allowEmptyArchive: true
            archiveArtifacts artifacts: 'cli/*.pdf', allowEmptyArchive: true
        }
        success {
            echo 'DepSafe scan completed successfully!'
        }
        failure {
            echo 'DepSafe scan failed!'
            // You can add notifications here (email, Slack, etc.)
        }
    }
}
