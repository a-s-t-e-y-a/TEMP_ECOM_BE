pipeline {
    agent any

    stages {
        stage("Create .env file."){
            steps {
                    script {
                        withCredentials([file(credentialsId: 'env_akku_be', variable: 'SECRET_FILE_PATH')]) {
                            sh """
                                echo "Removing .env file"
                                rm -f .env
                                echo "Creating .env file from secret file"
                                touch .env
                                cat "\${SECRET_FILE_PATH}" > .env
                            """
                        }
                    }
            }
        }
        stage('Build') {
            steps {
                sh 'docker build -t api-image:${BUILD_NUMBER} .'
                echo 'remove running api container'
                sh 'docker stop api-container || true'
                sh 'docker rm api-container || true'
            }
        }
        stage('Deploy') {
            steps {
                sh 'docker run -d --network host --name api-container -p 8000:8000 api-image:${BUILD_NUMBER}'
            }
        }
        stage('Cleanup') {
            steps {
                echo 'removing unused artifacts'
                sh 'docker system prune -af'
            }
        }
    }
}
