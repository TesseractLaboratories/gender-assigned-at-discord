# Discord Analytics Dashboard - Development Commands
# 
# Usage:
#   make up       - Start backend in background, then frontend in foreground
#   make debug    - Start both with debug output enabled
#   make down     - Stop all running processes safely
#   make build    - Build backend and frontend (no running)
#   make status   - Check if processes are running
#   make logs     - Show backend logs
#   make clean    - Clean build artifacts and logs

.PHONY: up debug down build status logs clean help

# Default target
help:
	@echo "Discord Analytics Dashboard - Development Commands"
	@echo ""
	@echo "Available targets:"
	@echo "  make up       - Start backend in background, then frontend"
	@echo "  make debug    - Start both with debug output enabled" 
	@echo "  make down     - Stop all running processes safely"
	@echo "  make build    - Build backend and frontend (no running)"
	@echo "  make status   - Check if processes are running"
	@echo "  make logs     - Show backend logs (tail -f)"
	@echo "  make clean    - Clean build artifacts and logs"
	@echo "  make help     - Show this help message"
	@echo ""
	@echo "Backend runs on: http://localhost:8080"
	@echo "Frontend runs on: http://localhost:5173"

# Start backend in background, then frontend in foreground
up:
	@echo "🚀 Starting Discord Analytics Dashboard..."
	@echo "📦 Starting backend (Spring Boot) in background..."
	@cd . && nohup mvn spring-boot:run > spring-boot.log 2>&1 & echo $$! > .backend.pid
	@echo "⏳ Waiting for backend to start..."
	@timeout 30 bash -c 'until curl -s http://localhost:8080/api/health > /dev/null 2>&1; do sleep 1; done' || (echo "❌ Backend failed to start within 30 seconds. Check logs with 'make logs'" && make down && exit 1)
	@echo "✅ Backend running on http://localhost:8080"
	@echo "🎨 Starting frontend (Vite)..."
	@cd frontend && npm run dev

# Start both with debug output enabled
debug:
	@echo "🐛 Starting Discord Analytics Dashboard in DEBUG mode..."
	@echo "📦 Starting backend (Spring Boot) in background with debug output..."
	@cd . && nohup mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Dlogging.level.com.analytics=DEBUG" > spring-boot-debug.log 2>&1 & echo $$! > .backend.pid
	@echo "⏳ Waiting for backend to start..."
	@timeout 30 bash -c 'until curl -s http://localhost:8080/api/health > /dev/null 2>&1; do sleep 1; done' || (echo "❌ Backend failed to start within 30 seconds. Check logs with 'make logs'" && make down && exit 1)
	@echo "✅ Backend running on http://localhost:8080 (debug mode)"
	@echo "🎨 Starting frontend (Vite) with debug output..."
	@cd frontend && DEBUG="vite:*" npm run dev

# Safely stop all processes
down:
	@echo "🛑 Stopping Discord Analytics Dashboard..."
	@# First, try to stop via PID file if it exists
	@if [ -f .backend.pid ]; then \
		BACKEND_PID=$$(cat .backend.pid); \
		if ps -p $$BACKEND_PID > /dev/null 2>&1; then \
			echo "📦 Stopping backend process via PID file (PID: $$BACKEND_PID)..."; \
			kill $$BACKEND_PID; \
			timeout 10 bash -c "while ps -p $$BACKEND_PID > /dev/null 2>&1; do sleep 1; done" || kill -9 $$BACKEND_PID; \
			echo "✅ Backend stopped via PID file"; \
		else \
			echo "ℹ️  Backend PID file references dead process"; \
		fi; \
		rm -f .backend.pid; \
	else \
		echo "ℹ️  No backend PID file found"; \
	fi
	@# Then, check for orphaned Spring Boot processes for this project
	@SPRING_PIDS=$$(ps aux | grep -E "spring-boot:run.*gender-assigned-at-discord|DiscordAnalyticsApplication" | grep -v grep | awk '{print $$2}' || true); \
	if [ -n "$$SPRING_PIDS" ]; then \
		echo "⚠️  Found additional Spring Boot processes that may belong to this project:"; \
		ps aux | grep -E "spring-boot:run.*gender-assigned-at-discord|DiscordAnalyticsApplication" | grep -v grep | while read user pid cpu mem vsz rss tty stat start time cmd; do \
			echo "  PID: $$pid, User: $$user, Command: $${cmd##*/}"; \
		done; \
		echo ""; \
		echo "These processes match the project path or main class name, suggesting they are"; \
		echo "orphaned backend processes from this project that weren't tracked by make."; \
		echo ""; \
		echo -n "Kill these processes? [y/N]: "; \
		read -r REPLY; \
		if [ "$$REPLY" = "y" ] || [ "$$REPLY" = "Y" ]; then \
			for PID in $$SPRING_PIDS; do \
				echo "  Stopping PID $$PID..."; \
				kill $$PID 2>/dev/null || true; \
			done; \
			sleep 3; \
			REMAINING=$$(ps aux | grep -E "spring-boot:run.*gender-assigned-at-discord|DiscordAnalyticsApplication" | grep -v grep | awk '{print $$2}' || true); \
			if [ -n "$$REMAINING" ]; then \
				echo "  Some processes didn't stop gracefully. Force-kill them? [y/N]: "; \
				read -r FORCE_REPLY; \
				if [ "$$FORCE_REPLY" = "y" ] || [ "$$FORCE_REPLY" = "Y" ]; then \
					for PID in $$REMAINING; do kill -9 $$PID 2>/dev/null || true; done; \
					echo "✅ All processes force-killed"; \
				else \
					echo "⚠️  Some processes may still be running"; \
				fi; \
			else \
				echo "✅ All Spring Boot processes stopped"; \
			fi; \
		else \
			echo "ℹ️  Skipping additional process cleanup"; \
		fi; \
	else \
		echo "ℹ️  No additional Spring Boot processes found"; \
	fi
	@echo "🎨 Checking for frontend processes..."
	@VITE_PIDS=$$(pgrep -f "npm run dev\|vite.*dev" 2>/dev/null || true); \
	if [ -n "$$VITE_PIDS" ]; then \
		echo "🛑 Found running Vite dev server processes: $$VITE_PIDS"; \
		pkill -f "npm run dev\|vite.*dev" || echo "⚠️  Some Vite processes may still be running"; \
	else \
		echo "ℹ️  No frontend processes found"; \
	fi
	@echo "✅ Shutdown complete"

# Build backend and frontend without running
build:
	@echo "🔨 Building Discord Analytics Dashboard..."
	@echo "📦 Building backend (Maven)..."
	@mvn clean package -DskipTests
	@echo "✅ Backend build complete"
	@echo "🎨 Building frontend (Vite)..."
	@cd frontend && npm run build
	@echo "✅ Frontend build complete"
	@echo "📦 Build artifacts created:"
	@echo "  Backend: target/*.jar"
	@echo "  Frontend: frontend/dist/"

# Check process status
status:
	@echo "📊 Discord Analytics Dashboard Status"
	@echo "======================================"
	@echo -n "Backend (Spring Boot): "
	@if [ -f .backend.pid ]; then \
		BACKEND_PID=$$(cat .backend.pid); \
		if ps -p $$BACKEND_PID > /dev/null 2>&1; then \
			echo "✅ Running (PID: $$BACKEND_PID - tracked by make)"; \
			curl -s http://localhost:8080/api/health > /dev/null 2>&1 && echo "  Health check: ✅ Healthy" || echo "  Health check: ❌ Unhealthy"; \
		else \
			echo "❌ Not running (stale PID file)"; \
			rm -f .backend.pid; \
		fi; \
	else \
		SPRING_PIDS=$$(ps aux | grep -E "spring-boot:run.*gender-assigned-at-discord|DiscordAnalyticsApplication" | grep -v grep | awk '{print $$2}' || true); \
		if [ -n "$$SPRING_PIDS" ]; then \
			echo "⚠️  Running but not tracked by make (PID: $$SPRING_PIDS)"; \
			curl -s http://localhost:8080/api/health > /dev/null 2>&1 && echo "  Health check: ✅ Healthy" || echo "  Health check: ❌ Unhealthy"; \
			echo "  Note: Process was likely started manually. Use 'make down' to stop it."; \
		else \
			echo "❌ Not running"; \
		fi; \
	fi
	@echo -n "Frontend (Vite): "
	@VITE_PIDS=$$(pgrep -f "npm run dev\|vite.*dev" 2>/dev/null || true); \
	if [ -n "$$VITE_PIDS" ]; then \
		echo "✅ Running (PID: $$VITE_PIDS)"; \
		curl -s http://localhost:5173 > /dev/null 2>&1 && echo "  Health check: ✅ Reachable" || echo "  Health check: ⚠️  Not reachable"; \
	else \
		echo "❌ Not running"; \
	fi

# Show backend logs
logs:
	@echo "📋 Backend logs (press Ctrl+C to exit):"
	@if [ -f spring-boot.log ]; then \
		tail -f spring-boot.log; \
	elif [ -f spring-boot-debug.log ]; then \
		tail -f spring-boot-debug.log; \
	else \
		echo "❌ No log files found. Backend may not be running."; \
	fi

# Clean build artifacts and logs
clean:
	@echo "🧹 Cleaning up..."
	@echo "📦 Cleaning backend artifacts..."
	@mvn clean > /dev/null 2>&1 || echo "⚠️  Maven clean failed or no pom.xml found"
	@echo "🎨 Cleaning frontend artifacts..."
	@cd frontend && (rm -rf node_modules/.vite dist .vite || true)
	@echo "📋 Cleaning log files..."
	@rm -f spring-boot.log spring-boot-debug.log .backend.pid
	@echo "✅ Cleanup complete"