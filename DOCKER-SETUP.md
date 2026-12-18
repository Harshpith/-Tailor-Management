# THREAD & NEEDLE — Docker Setup Guide

**The Digital Bespoke Tailoring Platform**
*Where Craftsmanship Meets Technology.*

This guide helps our three developers run the same development environment.

## 1. Team Environment

| Developer | Operating System |
|---|---|
| Developer 1 | macOS — Apple Silicon M5 |
| Developer 2 | Windows — WSL 2 |
| Developer 3 | Windows — WSL 2 |

Docker provides a consistent Node.js, Express and MongoDB environment.

## 2. Prerequisites

Every developer needs:

- Git
- Visual Studio Code
- Docker Desktop
- Access to the private THREAD & NEEDLE GitHub repository

### macOS

1. Download Docker Desktop for Mac.
2. Select the correct Apple Silicon version.
3. Install and launch Docker Desktop.
4. Verify:

```bash
docker --version
docker compose version
```

### Windows

1. Install or update WSL 2.
2. Install Docker Desktop for Windows.
3. Enable the WSL 2 backend in Docker Desktop.
4. Enable WSL integration for the developer's Linux distribution.
5. Restart Docker Desktop.
6. Open a WSL 2 terminal and verify:

```bash
docker --version
docker compose version
```

Keep the repository inside the WSL Linux filesystem when working through WSL, rather than under `/mnt/c`, for better file performance.

## 3. Clone the Repository

Clone the private GitHub repository:

```bash
git clone <YOUR_PRIVATE_GITHUB_REPOSITORY_URL>
cd tailor-management

git switch phase-11-premium-ui
```
The phase-11-premium-ui branch contains the current team development version. Do not switch to main unless the team lead specifically instructs you to.

Replace the placeholder with the actual repository URL.

## 4. Configure Private Environment Files

Each developer must create their own private environment files.

### Docker MongoDB credentials

Generate a strong random password:

```bash
openssl rand -hex 32
```

Create `.env.docker` in the project root:

```dotenv
MONGO_ROOT_USERNAME=threadneedle_admin
MONGO_ROOT_PASSWORD=REPLACE_WITH_YOUR_OWN_RANDOM_PASSWORD
```

Never commit or share this file.

### Backend environment

Create the backend environment file:

```bash
cp server/.env.example server/.env
```

Generate a private JWT secret:

```bash
openssl rand -hex 32
```

Open `server/.env` and replace the placeholder JWT_SECRET with the generated value.

Keep the existing PORT and MONGO_URI template values. Docker Compose overrides them for the container environment.

Never commit or share `server/.env`.

## 5. Build and Start the Application

From the project root:

```bash
docker compose --env-file .env.docker up -d --build
```

Check the containers:

```bash
docker compose --env-file .env.docker ps
```

View backend logs:

```bash
docker compose --env-file .env.docker logs --tail=50 backend
```

Open the application:

- Frontend: http://localhost:5173
- Backend: http://localhost:5001

## 6. Development Database and Uploads

Every developer initially has an independent Docker MongoDB volume.

To work with the existing development records, the team administrator must privately provide:

- A MongoDB backup of the `tailor_management` database.
- The corresponding `server/uploads` archive.

These files contain private customer and business information. Transfer them only through an approved private channel. Never commit them to GitHub.

Restore the supplied database backup using the administrator's instructions. Do not restore over an existing database without confirming that it is safe to do so.

Extract the uploads archive into the project's `server/uploads` directory, preserving its folder structure.

The Compose configuration mounts this directory into the backend container.

**Important:** A restored database is a snapshot. Each developer's database is independent; changes made on one computer do not automatically appear on the others.

## 7. Everyday Docker Commands

Start the environment:

```bash
docker compose --env-file .env.docker up -d
```

Stop containers without deleting database data:

```bash
docker compose --env-file .env.docker stop
```

Restart containers:

```bash
docker compose --env-file .env.docker restart
```

View running containers:

```bash
docker compose --env-file .env.docker ps
```

View all service logs:

```bash
docker compose --env-file .env.docker logs --tail=100
```

Rebuild after application dependency or source changes:

```bash
docker compose --env-file .env.docker up -d --build
```

## 8. Updating from GitHub

Before pulling changes, preserve your own work.

```bash
git status
git pull
```

If Docker configuration or application dependencies have changed, rebuild:

```bash
docker compose --env-file .env.docker up -d --build
```

Follow any migration or setup instructions supplied with the update.

## 9. Important Data Safety Rules

- Never run `docker compose down -v` during normal development. It deletes the named MongoDB volume.
- Never delete the MongoDB volume to troubleshoot a routine startup issue.
- Never commit `.env.docker` or `server/.env`.
- Never upload database backups or customer uploads to a public repository.
- Do not overwrite a teammate's database without a verified backup.
- Keep personal development credentials private.
- Back up important database changes before migrations or restoration.

## 10. Project Services

| Service | Technology | Port |
|---|---|---|
| Frontend | React + Vite | 5173 |
| Backend | Node.js + Express | 5001 |
| Database | MongoDB 9.0.8 | Internal Docker network |

MongoDB is not published to the host port. The frontend and backend communicate through the published application ports.

---

**THREAD & NEEDLE**
The Digital Bespoke Tailoring Platform
Where Craftsmanship Meets Technology.
