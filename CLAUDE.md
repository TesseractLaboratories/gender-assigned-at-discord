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
- 62+ tests ensuring reliability across all features