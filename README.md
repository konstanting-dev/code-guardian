# Code Guardian

A security vulnerability scanner that uses Trivy to scan Git repositories for critical vulnerabilities.

## Prerequisites

- Docker and Docker Compose

## Quick Start

```bash
docker compose up --build
```

This starts:

- **Frontend** at http://localhost:50000
- **Backend API** at http://localhost:3001
- MongoDB and Redis

## API Endpoints

POST `/api/scan` Start a new scan. Body: `{ "repositoryUrl": "https://github.com/owner/repo" }`
GET `/api/scan/:scanId` Get scan status and results
