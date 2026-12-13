// Release Board: CI pipeline with security gates (Lesson 5)
// Runs on every branch and every pull request (multibranch pipeline).
// Order = fail fast: the cheapest checks run first.

pipeline {
    agent any

    options {
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
        disableConcurrentBuilds()
    }

    environment {
        IMAGE_NAME       = 'release-board'
        IMAGE_TAG        = "ci-${env.BUILD_NUMBER}"
        NPM_CONFIG_CACHE = "${WORKSPACE}/.npm-cache"
        SCANNER_HOME     = tool 'sonar-scanner'          // configured in Manage Jenkins → Tools
        // Scanner tool versions. In a real company you pin exact versions, then update them on purpose.
        GITLEAKS_IMAGE   = 'zricethezav/gitleaks:latest'
        TRIVY_IMAGE      = 'aquasec/trivy:latest'
        SEMGREP_IMAGE    = 'semgrep/semgrep:latest'
    }

    stages {

        stage('Build info') {
            steps {
                echo "Branch: ${env.BRANCH_NAME}  Build: #${env.BUILD_NUMBER}  Commit: ${env.GIT_COMMIT}"
                sh 'git log -1 --pretty=format:"%h %an: %s"'
            }
        }

        // 1. SECRETS: scan the whole Git history for passwords, keys and tokens.
        stage('Secret scan (Gitleaks)') {
            steps {
                sh '''
                    docker run --rm -u $(id -u):$(id -g) \
                      -v "$WORKSPACE:/repo" \
                      $GITLEAKS_IMAGE git /repo --redact --verbose
                '''
            }
        }

        // 2. CODE QUALITY: inside a throwaway Node.js container.
        stage('Node.js checks') {
            agent {
                docker {
                    image 'node:22-alpine'
                    reuseNode true
                }
            }
            stages {
                stage('Install') {
                    steps { sh 'npm ci' }
                }
                stage('Lint') {
                    steps { sh 'npm run lint' }
                }
                stage('Unit tests + coverage') {
                    steps { sh 'npm run test:ci' }
                    post {
                        always { junit 'reports/junit.xml' }
                    }
                }
                // 3. SCA (part 1): known vulnerabilities in npm packages.
                stage('Dependency audit (npm)') {
                    steps { sh 'npm audit --audit-level=high' }
                }
            }
        }

        // 4a. SAST (pattern rules): Semgrep's open rules catch dangerous calls that
        // SonarQube Community misses, e.g. user input reaching child_process.exec (command injection).
        // Read-only mount, report only to the console; --error fails the build on any finding.
        stage('SAST (Semgrep)') {
            steps {
                sh '''
                    docker run --rm \
                      -v "$WORKSPACE:/src:ro" \
                      $SEMGREP_IMAGE semgrep scan \
                      --config p/javascript --config p/nodejs \
                      --exclude .npm-cache --exclude node_modules \
                      --exclude reports --exclude .scannerwork \
                      --metrics=off --error /src
                '''
            }
        }

        // 4b. SAST (quality): SonarQube reads the code (and the coverage report) for bugs and code smells.
        stage('SAST (SonarQube)') {
            steps {
                withSonarQubeEnv('sonarqube') {
                    sh '$SCANNER_HOME/bin/sonar-scanner'
                }
            }
        }

        // The quality gate is SonarQube's pass/fail verdict. A failed gate stops the pipeline.
        stage('Quality gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        // 5. SCA (part 2): Trivy scans package files for known CVEs.
        stage('Dependency scan (Trivy)') {
            steps {
                sh '''
                    docker run --rm \
                      -v "$WORKSPACE:/src:ro" \
                      -v trivy-cache:/root/.cache/ \
                      $TRIVY_IMAGE fs --scanners vuln \
                      --severity HIGH,CRITICAL --exit-code 1 /src
                '''
            }
        }

        stage('Docker build') {
            steps {
                sh '''
                    docker build -t $IMAGE_NAME:$IMAGE_TAG \
                      --build-arg BUILD_NUMBER=$BUILD_NUMBER \
                      --build-arg GIT_COMMIT=$GIT_COMMIT \
                      --build-arg BUILD_TIME="$(date -u +%Y-%m-%dT%H:%MZ)" .
                '''
            }
        }

        // 6. IMAGE SCAN: CVEs in the base OS and everything inside the container.
        stage('Image scan (Trivy)') {
            steps {
                sh '''
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      $TRIVY_IMAGE image --severity CRITICAL \
                      --ignore-unfixed --exit-code 1 $IMAGE_NAME:$IMAGE_TAG
                '''
            }
        }
    }

    post {
        success { echo 'All checks passed: safe to merge.' }
        failure { echo 'A check failed: read the first red stage.' }
        always {
            sh 'docker rmi $IMAGE_NAME:$IMAGE_TAG || true'
            deleteDir()
        }
    }
}
