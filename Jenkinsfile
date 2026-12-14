// ai-gateway-ui：前端独立流水线占位。
// 迁 GitLab / 接入 Jenkins 后补全：npm ci → typecheck → build → 推静态资源或 Nginx 镜像。
// 分支建议与后端一致：develop 发测试，v*-pro 发正式。
pipeline {
    agent { label 'linux' }
    options {
        timestamps()
        disableConcurrentBuilds()
    }
    stages {
        stage('Placeholder') {
            steps {
                echo 'TODO: 接入 Node 构建与发布。规范见 docs/前端开发规范.md §6'
            }
        }
    }
}
