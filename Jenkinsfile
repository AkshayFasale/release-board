// Release Board: CI pipeline (Lesson 4)
// Runs on every branch and every pull request (multibranch pipeline).
// Security scans are added in Lesson 5, image push in Lesson 6, deploys in Lesson 7.

pipeline {
    agent any

    options {
        timestamps()                                    // time on every log line
        timeout(time: 20, unit: 'MINUTES')              // kill stuck builds
        buildDiscarder(logRotator(numToKeepStr: '20'))  // keep disk usage under control
        disableConcurrentBuilds()                       // one build per branch at a time
    }

    environment {
        IMAGE_NAME       = 'release-board'
        NPM_CONFIG_CACHE = "${WORKSPACE}/.npm-cache"    // writable npm cache inside the container
    }

    stages {

        stage('Build info') {
            steps {
                echo "Branch: ${env.BRANCH_NAME}  Build: #${env.BUILD_NUMBER}  Commit: ${env.GIT_COMMIT}"
                sh 'git log -1 --pretty=format:"%h %an: %s"'
            }
        }

        // These stages run inside a throwaway Node.js container,
        // so the Jenkins server never needs Node installed.
        stage('Node.js checks') {
            agent {
                docker {
                    image 'node:22-alpine'
                    reuseNode true      // use the same workspace as the rest of the pipeline
                }
            }
            stages {
                stage('Install') {
                    steps {
                        sh 'npm ci'
                    }
                }
                stage('Lint') {
                    steps {
                        sh 'npm run lint'
                    }
                }
                stage('Unit tests + coverage') {
                    steps {
                        sh 'npm run test:ci'
                    }
                    post {
                        always {
                            junit 'reports/junit.xml'   // test results appear in the Jenkins UI
                        }
                    }
                }
            }
        }

        stage('Docker build') {
            steps {
                sh """
                    docker build -t ${IMAGE_NAME}:ci-${BUILD_NUMBER} \
                      --build-arg BUILD_NUMBER=${BUILD_NUMBER} \
                      --build-arg GIT_COMMIT=${GIT_COMMIT} \
                      --build-arg BUILD_TIME="\$(date -u +%Y-%m-%dT%H:%MZ)" .
                """
            }
        }
    }

    post {
        success {
            echo 'CI passed: this change is safe to merge.'
        }
        failure {
            echo 'CI failed: read the first red stage above.'
        }
        always {
            sh "docker rmi ${IMAGE_NAME}:ci-${BUILD_NUMBER} || true"   // don't fill the disk with CI images
            deleteDir()                                                  // clean the workspace
        }
    }
}
