# Development Quick Start

This document provides quick commands for common development tasks.

## Make Commands

The project includes a Makefile with convenient commands for development:

### Basic Usage

```bash
# Start the full application (backend + frontend)
make up

# Start with debug output enabled
make debug

# Stop all running processes
make down

# Build backend and frontend (no running)
make build

# Check if processes are running
make status

# View backend logs in real-time
make logs

# Clean all build artifacts and logs
make clean

# Show help
make help
```

### Command Details

#### `make up`
- Starts Spring Boot backend in background (port 8080)
- Waits for backend to be healthy (up to 30 seconds)
- Starts Vite frontend in foreground (port 5173)
- Frontend will exit when you press Ctrl+C

#### `make build`
- Builds Spring Boot backend (`mvn clean package`)
- Builds Vite frontend (`npm run build`)
- Creates production-ready artifacts without running them
- Useful for CI/CD pipelines and production deployment

#### `make debug` 
- Same as `up` but with debug output enabled
- Backend: Enables DEBUG logging for `com.analytics` package
- Frontend: Enables Vite debug output (`DEBUG="vite:*"`)

#### `make down`
- Safely stops backend using stored PID file
- Kills any running Vite/npm processes
- Cleans up PID files
- Graceful shutdown with fallback to force-kill if needed

#### `make status`
- Shows running status of backend and frontend
- Performs health checks on both services
- Displays process IDs when running

#### `make logs`
- Follows backend log output in real-time
- Automatically detects debug vs normal log files
- Press Ctrl+C to exit

#### `make clean`
- Runs `mvn clean` to clean backend build artifacts
- Removes frontend build cache and dist folders
- Cleans up log files and PID files

## Manual Commands

If you prefer to run services manually:

### Backend (Spring Boot)
```bash
# Foreground
mvn spring-boot:run

# Background
nohup mvn spring-boot:run > spring-boot.log 2>&1 &

# Stop background process
pkill -f "spring-boot:run"

# Check if running
ps aux | grep "[s]pring-boot"
curl -s http://localhost:8080/api/health
```

### Frontend (Vite)
```bash
cd frontend

# Start dev server
npm run dev

# With debug output
DEBUG="vite:*" npm run dev

# Stop (Ctrl+C or from another terminal)
pkill -f "npm run dev"
```

## Typical Development Workflow

1. **Start development environment:**
   ```bash
   make up
   ```

2. **Make code changes** (backend or frontend)
   - Frontend: Vite will auto-reload
   - Backend: You'll need to restart (see below)

3. **Restart backend after changes:**
   ```bash
   make down  # Stop everything
   make up    # Start everything
   ```

4. **Debug issues:**
   ```bash
   make status  # Check what's running
   make logs    # View backend logs
   ```

5. **Clean shutdown:**
   ```bash
   make down
   ```

## Process Management

The Makefile uses careful process management to avoid killing unrelated processes:

- **Backend**: Uses PID file (`.backend.pid`) to track exact process
- **Frontend**: Uses specific process name matching for Vite/npm
- **Safety**: Always checks if processes exist before attempting to kill them
- **Cleanup**: Removes stale PID files and logs on shutdown

## Ports

- **Backend**: http://localhost:8080
- **Frontend**: http://localhost:5173
- **API Base**: http://localhost:8080/api

## Troubleshooting

### Backend won't start
```bash
# Check if port 8080 is in use
lsof -i :8080

# View detailed logs
make logs

# Force cleanup and retry
make clean
make build
```

### Frontend won't start
```bash
# Check if port 5173 is in use
lsof -i :5173

# Force stop any Vite processes
pkill -f "vite.*dev"

# Clean frontend cache
cd frontend && rm -rf node_modules/.vite dist .vite
npm install
```

### "Process not stopping" issues
```bash
# Check what's actually running
make status

# Force cleanup
make down

# Last resort - manual cleanup
pkill -f "spring-boot:run"
pkill -f "npm run dev"
rm -f .backend.pid
```