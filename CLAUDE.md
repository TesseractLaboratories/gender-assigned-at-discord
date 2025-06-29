# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Java Spring Boot microservice that provides analytics for Discord user prediction data. The application processes JSON files containing user predictions (gender, age, etc.) and generates CSV outputs for analysis.

## Architecture

### Core Components

- **Models** (`com.analytics.discord.model`):
  - `PredictionRecord`: Parses JSON input with dynamic prediction fields (uses Lombok @Data)
  - `CsvOutputRecord`: Output model with clean field names and dynamic probability map (uses Lombok @Data/@AllArgsConstructor)
  - `GroupInfo`: Response model for available prediction groups (uses Lombok @Data/@AllArgsConstructor)

- **Services** (`com.analytics.discord.service`):
  - `FileProcessingService`: JSON line parsing and filtering by prediction group
  - `GroupDetectionService`: Extracts available prediction groups from data
  - `CsvGenerationService`: Converts records to CSV with dynamic column generation

- **Controllers** (`com.analytics.discord.controller`):
  - `AnalyticsController`: REST endpoints for file upload and analysis

### Key Design Patterns

- **Dynamic Field Mapping**: Uses Jackson JsonNode to handle variable prediction fields (`predicted_*`, `prob_*`)
- **Field Name Transformation**: Maps JSON `probability` → CSV `prediction_confidence`, `predicted_*` → `prediction`
- **Dynamic CSV Columns**: Automatically discovers and sorts probability columns for consistent output

## API Endpoints

- `POST /api/groups` - Upload file to detect available prediction groups
- `POST /api/analyze/{group}` - Generate CSV for specific prediction group
- `GET /api/health` - Health check endpoint

## Development Commands

### Build and Test
```bash
# Clean and compile
mvn clean compile

# Run tests
mvn test

# Package application
mvn package

# Run application
mvn spring-boot:run
```

### Running the Application
- Application runs on port 8080
- Maximum file upload size: 100MB
- Supports both filtered and unfiltered prediction data files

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

### CSV Output Structure
Column order: `day_pt, prediction, prediction_confidence, [sorted prob_ columns], model_version, user_id`

## Key Implementation Notes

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

- **FileUpload**: Drag-and-drop file upload with progress tracking
- **Button**: Reusable button component with variants and sizes
- **Alert**: Dismissible notification component with multiple types

### State Management

- **useApiState**: Custom hook managing API calls and response caching
- CSV result caching prevents redundant API calls during navigation
- Loading states and error handling throughout the application

### Data Visualization Features

- **Simple Mode (default)**: Clean table view with essential columns + basic stacked bar chart
- **Advanced Mode**: Full data visibility + advanced chart with overlays (planned)
- **Performance**: Lazy rendering, efficient CSV parsing, responsive design
- **UI/UX**: Info icon tooltips with multiline support using `&#10;` HTML entities

### Testing Strategy

- Comprehensive unit tests for all components using Vitest + React Testing Library
- Integration tests covering full user workflows and caching behavior
- Chart-specific tests for data processing and visualization logic
- 90+ tests ensuring reliability across all features
- **Important**: API service tests use `vi.useFakeTimers()` for retry logic testing

## Network Resilience & WAN Access

### API Service Retry Logic

The frontend `ApiService` includes exponential backoff retry logic for network resilience:
- **3 retry attempts** with 1s, 2s, 4s progression + 10% jitter
- **User feedback**: Live retry status with countdown timers
- **Applied to all endpoints**: detectGroups, analyzePredictions, healthCheck

### Backend HTTP Optimization

`SecurityConfig.java` includes router-friendly headers:
```java
// HTTP response optimization for better network compatibility
.addHeaderWriter(new StaticHeadersWriter("Connection", "keep-alive"))
.addHeaderWriter(new StaticHeadersWriter("Cache-Control", "no-cache"))
```

### WAN Access Setup - Python Proxy is ESSENTIAL

**CRITICAL**: The Python proxy (`python-proxy-WIN.py`) is **REQUIRED** for WAN access when developing in WSL.

**Why the proxy exists**: 
- **WSL Limitation**: Direct port forwarding from router to WSL network interfaces does not work
- **Windows netsh portproxy**: Cannot handle external traffic sources properly  
- **Already tested**: Direct WSL forwarding and Windows port proxy have been tested and confirmed non-functional

**DO NOT suggest bypassing the proxy** - it exists because direct access is not possible in WSL environments.

**Files**:
- `python-proxy-WIN.py`: Windows proxy server (external port 32000 → WSL port 5173)
- `dev-certs/`: Self-signed SSL certificates for HTTPS mode

**Usage**:
```bash
# HTTP mode (standard for development)
python python-proxy-WIN.py --http

# HTTPS mode (for SSL testing)
python python-proxy-WIN.py --https
```

**Network Flow** (Required for WAN):
1. External: `http://wan.example.com:32000`
2. Router: → Windows host:32000
3. **Python proxy (ESSENTIAL)**: → WSL Vite server:5173
4. Vite proxy: `/api/*` → Spring Boot:8080

**Port Architecture**:
- **External Port**: 32000 (router forwards to this)
- **Internal Port**: 5173 (Vite dev server in WSL)
- **Backend Port**: 8080 (Spring Boot)

## Updated Architecture Details

### Backend Modernization

- **API Responses**: Standardized with `ApiResponseWrapper<T>` containing `success`, `body`, `code`, `messages`
- **Java Records**: `GroupInfo` converted to Record for immutability
- **Constructor Injection**: Uses `@RequiredArgsConstructor` instead of field injection
- **Validation**: Input validation with `IllegalArgumentException` for client errors

### Frontend Build Configuration

**Vite Config** (`vite.config.ts`):
- Proxy: `/api` → `http://localhost:8080` (for local development)
- Host: `0.0.0.0` for WAN access
- Test config: Fake timers for retry logic, unhandled rejection handling

**Key Dependencies**:
- Recharts for data visualization
- html2canvas for chart export
- Vitest + React Testing Library for testing

### Chart Export Feature

- **Implementation**: Uses html2canvas to capture chart as PNG
- **UI**: Export button appears only in chart view mode
- **Background**: Matches data pane styling for consistency

## Development Workflow

### Local Development (No proxy needed)
```bash
# Backend (port 8080)
mvn spring-boot:run

# Frontend (port 5173)
npm run dev
# Access: http://localhost:5173
```

### WAN Development (Python proxy REQUIRED)
```bash
# Backend
mvn spring-boot:run

# Frontend  
npm run dev

# Python Proxy (ESSENTIAL - runs on Windows)
python python-proxy-WIN.py --http
# Access: http://wan.example.com:32000
```

### Testing
```bash
# Backend
mvn test

# Frontend
npm test
```

## Security & Production Notes

- **Spring Security**: Configured with CORS for frontend access
- **File Upload**: 100MB max size, multipart/form-data
- **HTTPS**: Self-signed certificates in `dev-certs/` for development
- **Error Handling**: Global exception handler with correlation IDs
- **Network Resilience**: Multi-layer approach handling router NAT limitations

## Troubleshooting

### Common Issues

1. **API calls failing with 403 on WAN**: Likely port confusion - ensure external port (32000) differs from internal port (5173)
2. **"Can't we bypass the proxy?"**: NO - proxy is required for WSL WAN access. Direct forwarding was tested and doesn't work.
3. **Retry timeouts in tests**: Ensure `vi.useFakeTimers()` and `vi.runAllTimersAsync()` in test setup
4. **Chart export not working**: Verify html2canvas dependency and container styling
5. **WAN access completely broken**: Confirm Python proxy is running on Windows and router forwards port 32000

### WSL Network Architecture Context

**Why we can't use direct port forwarding**:
- WSL network interfaces (172.25.x.x) are not accessible from external router traffic
- Windows `netsh interface portproxy` fails with external traffic sources
- Router → WSL direct forwarding does not work

**The Python proxy solves this by**:
- Running natively on Windows (accessible to router)
- Forwarding traffic to WSL internal network
- Handling both HTTP and HTTPS termination