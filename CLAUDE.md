# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Java Spring Boot microservice that provides analytics for Discord user prediction data. The application processes JSON files containing user predictions (gender, age, etc.) and generates CSV outputs for analysis.

## Architecture

### Core Components

- **Models** (`com.analytics.discord.model`):
  - `PredictionRecord`: Parses JSON input with dynamic prediction fields (uses Lombok @Data)
  - `CsvData`: **PRIMARY DATA FORMAT** - structured data model for both JSON API and CSV generation (uses Lombok @Data/@AllArgsConstructor)
  - `GroupInfo`: Response model for available prediction groups (uses Lombok @Data/@AllArgsConstructor)
  - `ApiResponseWrapper<T>`: **CONSISTENT API FORMAT** - wraps all API responses with success/error metadata (except raw CSV downloads)

- **Services** (`com.analytics.discord.service`):
  - `FileProcessingService`: JSON line parsing and filtering by prediction group
  - `GroupDetectionService`: Extracts available prediction groups from data
  - `CsvGenerationService`: **UNIFIED PIPELINE** - uses CsvData as primary format, eliminates duplicate processing

- **Controllers** (`com.analytics.discord.controller`):
  - `AnalyticsController`: REST endpoints for file upload and analysis

### Key Design Patterns

- **Unified Data Pipeline**: Single transformation path `PredictionRecord` → `CsvData` → (CSV string | JSON response)
- **Dynamic Field Mapping**: Uses Jackson JsonNode to handle variable prediction fields (`predicted_*`, `prob_*`)
- **Field Name Transformation**: Maps JSON `probability` → CSV `prediction_confidence`, `predicted_*` → `prediction`
- **Chronological Data Ordering**: All data automatically sorted by `day_pt` for temporal analysis
- **Network-Resilient Architecture**: JSON API + frontend CSV generation eliminates large HTTP response issues

## API Endpoints

All endpoints return `ApiResponseWrapper<T>` format (except `/analyze/{group}` which returns raw CSV):

- `POST /api/groups` - Upload file to detect available prediction groups → `ApiResponseWrapper<GroupInfo>`
- `POST /api/analyze-json/{group}` - **PREFERRED** - Generate structured JSON data for specific prediction group (network-friendly) → `ApiResponseWrapper<CsvData>`
- `POST /api/analyze/{group}` - Generate CSV for specific prediction group (raw CSV download, no wrapper)
- `GET /api/health` - Health check endpoint → `ApiResponseWrapper<String>`

## Development Commands

### Quick Start (Recommended)
```bash
# Start full application (backend + frontend)
make up

# Start with debug output
make debug

# Stop all processes
make down

# Build without running
make build

# Check status
make status

# View logs
make logs

# Clean up
make clean
```

See `DEVELOPMENT.md` for detailed Make command documentation.

### Manual Build and Test
```bash
# Clean and compile
mvn clean compile

# Run tests
mvn test

# Package application
mvn package

# Run application
mvn spring-boot:run

# Run application as background process
nohup mvn spring-boot:run > spring-boot.log 2>&1 &

# Stop background process
pkill -f "spring-boot:run"

# Check if application is running
ps aux | grep "[s]pring-boot"

# Verify application health
curl -s http://localhost:8080/api/health
```

### Running the Application
- Application runs on port 8080
- Maximum file upload size: 100MB
- Supports both filtered and unfiltered prediction data files
- Use background process mode for development to maintain terminal access
- Logs are written to `spring-boot.log` when running in background

### Testing with Sample Data
The repository includes `predictions.json` with sample data containing "gender" and "age" prediction groups.

## Data Format

### Input JSON Structure
Each line should contain a JSON object with:
- `user_id`: User identifier
- `day_pt`: Timestamp
- `predicted_<group>`: Predicted value (e.g., "male", "35+")
- `probability`: Confidence score
- `prob_<category>`: Individual category probabilities
- `model_version`: Model version timestamp

### Data Output Structure

**CsvData Format** (Primary):
```json
{
  "headers": ["day_pt", "prediction", "prediction_confidence", "[sorted prob_ columns]", "model_version", "user_id"],
  "rows": [["2023-01-01", "male", "0.75", "0.25", "0.75", "2023-01-01", "123"]],
  "filename": "gender.csv", 
  "totalRecords": 1
}
```

**CSV Output Structure**: 
Column order: `day_pt, prediction, prediction_confidence, [sorted prob_ columns], model_version, user_id`
Data automatically sorted chronologically by `day_pt`

## Key Implementation Notes

- **Unified Data Pipeline**: `CsvGenerationService.generateCsvData()` is the single source of truth for data processing
- **Eliminated Intermediate Classes**: Removed `CsvOutputRecord` to reduce complexity and duplication
- **Chronological Ordering**: All data automatically sorted by `day_pt` for consistent temporal analysis
- **Network Optimization**: JSON API responses avoid large HTTP transfer issues over WAN
- **Lombok Integration**: Uses Lombok annotations (@Data, @AllArgsConstructor, @NoArgsConstructor) to reduce boilerplate code in data models
- **Apache Commons Integration**: Uses Commons Lang 3, Commons Collections 4, and Commons IO for improved utilities:
  - `StringUtils` for null-safe string operations and prefix removal
  - `CollectionUtils` for null-safe collection checking
  - `IOUtils.LineIterator` for efficient file line processing
- Processes JSON line-by-line for memory efficiency
- Filters lines containing "predicted_" for performance
- Handles parsing errors gracefully with console logging
- Uses OpenCSV for proper CSV escaping and formatting

## Frontend Architecture

### React/TypeScript Components

- **DataPane**: Collapsible data visualization component with table/chart toggle
  - Supports both simple and advanced viewing modes
  - Lazy rendering for performance optimization
  - Uses Recharts library for stacked bar charts
  - Advanced mode shows additional columns (user_id, model_version) and enhanced charts

- **FileUpload**: Intelligent drag-and-drop file upload with client-side filtering
  - **Large File Support**: Handles raw Discord files up to 1GB using File Stream API
  - **Automatic Filtering**: Files >1% of upload limit are automatically filtered for "predicted_" lines
  - **Memory Efficient**: Streams files without loading entire content into memory
  - **Early Exit Protection**: Stops processing if filtered output would exceed upload limits
  - **Progress Tracking**: Clear indicators during file processing operations
  - **Error Guidance**: Helpful messages with exact grep commands for manual filtering
- **Button**: Reusable button component with variants and sizes
- **Alert**: Dismissible notification component with multiple types

### State Management

- **useApiState**: Custom hook managing API calls and response caching using structured `CsvData`
- **Network-Resilient API**: Uses `/api/analyze-json/{group}` endpoint for improved WAN reliability
- **Frontend CSV Generation**: `csvUtils.ts` provides RFC 4180 compliant CSV conversion with UTF-8 BOM support
- Structured data caching prevents redundant API calls during navigation
- Loading states and error handling throughout the application

### Client-Side File Filtering

- **FileProcessingService**: Configurable service handling validation, filtering, and size checking
  - **Separation of Concerns**: UI logic (hooks) separate from processing logic (service)
  - **Configurable Limits**: Injectable size limits for testing with small mock files
  - **Validation Pipeline**: Type check → Absolute size limit → Filtering → Final size validation
- **Stream-Based Processing**: Uses File Stream API for memory-efficient large file handling
  - **1% Threshold**: Files exceeding 1% of upload limit trigger automatic filtering
  - **Early Exit**: Stops processing if filtered output would exceed upload limits
  - **100x Absolute Limit**: Prevents attempting to filter truly massive files (10GB for 100MB limit)
- **Error Handling**: Clear, actionable error messages with exact grep commands for manual filtering
- **Browser Compatibility**: Graceful fallback for browsers without File Stream API support

### Data Visualization Features

- **Simple Mode (default)**: Clean table view with essential columns + basic stacked bar chart
- **Advanced Mode**: Full data visibility + advanced chart with overlays (planned)
- **Performance**: Lazy rendering, efficient CSV parsing, responsive design
- **UI/UX**: Info icon tooltips with multiline support using `&#10;` HTML entities

### Testing Strategy

- **Comprehensive Frontend Coverage**: 112+ tests using Vitest + React Testing Library
  - Component unit tests for all UI elements
  - Integration tests covering full user workflows and caching behavior
  - Chart-specific tests for data processing and visualization logic
- **Client-Side Filtering Tests**: 37 tests covering stream processing and file handling
  - **fileFiltering.test.ts**: 15 tests for stream processing, early exit, error handling
  - **fileProcessingService.test.ts**: 14 tests with configurable small limits (1KB vs 100MB)
  - **FileUpload.test.tsx**: 8 tests for UI integration with processing states
- **Test Infrastructure Innovation**: Uses KB-sized mock files instead of GB test data
- **Real Logic Testing**: Full filtering logic tested without massive data dependencies

## Network Architecture & WAN Access

### WAN Access Setup - Python Proxy is ESSENTIAL

**CRITICAL**: The Python proxy (`python-proxy-WIN.py`) is **REQUIRED** for WAN access when developing in WSL.

**Why the proxy exists**: 
- **WSL Limitation**: Direct port forwarding from router to WSL network interfaces does not work
- **Windows netsh portproxy**: Cannot handle external traffic sources properly  
- **Already tested**: Direct WSL forwarding and Windows port proxy have been tested and confirmed non-functional

**DO NOT suggest bypassing the proxy** - it exists because direct access is not possible in WSL environments.

**Network Flow** (Required for WAN):
1. External: `http://wan.tesseractworkshop.com:32000`
2. Router: 32000 → Windows host:5174
3. **Python proxy (ESSENTIAL)**: 5174 → WSL Vite server:5173
4. Vite proxy: `/api/*` → Spring Boot:8080

**Port Architecture** (CRITICAL - Proxy and Vite ports MUST be different):
- **External Port**: 32000 (public WAN access)
- **Proxy Port**: 5174 (router forwards to this, proxy listens here)
- **Vite Port**: 5173 (default Vite port, proxy forwards to this)
- **Backend Port**: 8080 (Spring Boot)

**Why different proxy/Vite ports are required**:
- If proxy listens on same port as Vite (5173), internal API calls get intercepted by proxy
- Vite's internal `/api/*` calls to `localhost:8080` would be caught by proxy and forwarded to Vite, creating a loop
- Solution: Router forwards external:32000 → Windows:5174 → WSL:5173 → Spring Boot:8080

**Files**:
- `python-proxy-WIN.py`: Windows proxy server (listens on 5174, forwards to WSL:5173)
- `dev-certs/`: Self-signed SSL certificates for HTTPS mode

**Usage**:
```bash
# HTTP mode (standard for development)
python python-proxy-WIN.py --http

# HTTPS mode (for SSL testing)
python python-proxy-WIN.py --https
```

### Development Workflow

**Local Development (No proxy needed)**:
```bash
# Backend (port 8080)
mvn spring-boot:run

# Frontend (port 5173)
npm run dev
# Access: http://localhost:5173
```

**WAN Development (Python proxy REQUIRED)**:
```bash
# Backend
mvn spring-boot:run

# Frontend  
npm run dev

# Python Proxy (ESSENTIAL - runs on Windows)
python python-proxy-WIN.py --http
# Access: http://wan.tesseractworkshop.com:32000
```

### Troubleshooting

1. **API calls failing with 403 on WAN**: Port confusion - proxy and Vite must use different ports or internal API calls get intercepted
2. **"Can't we bypass the proxy?"**: NO - proxy is required for WSL WAN access. Direct forwarding was tested and doesn't work.
3. **WAN access completely broken**: Confirm Python proxy is running on Windows and router forwards port 32000 → 5174