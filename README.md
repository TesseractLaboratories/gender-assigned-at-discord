# Discord Analytics Microservice

A Java Spring Boot microservice that processes Discord user prediction data and generates CSV analytics outputs.

## Overview

This microservice processes JSON files containing user predictions (gender, age, etc.) and provides REST APIs to:
- Detect available prediction groups in uploaded files
- Generate CSV analytics for specific prediction groups

## Quick Start

### Prerequisites
- Java 21
- Maven 3.6+

### Running the Application

```bash
# Build the project
mvn clean package

# Run the application
mvn spring-boot:run
```

The application will start on `http://localhost:8080`.

### API Endpoints

- **POST /api/groups** - Upload a file to detect available prediction groups
- **POST /api/analyze/{group}** - Generate CSV analytics for a specific group
- **GET /api/health** - Health check endpoint

### Example Usage

1. **Detect Groups**:
   ```bash
   curl -X POST -F "file=@predictions.json" http://localhost:8080/api/groups
   ```

2. **Generate Gender Analytics**:
   ```bash
   curl -X POST -F "file=@predictions.json" http://localhost:8080/api/analyze/gender
   ```

## Input Data Format

The service expects JSON files with one prediction record per line:
```json
{"user_id":"123","predicted_gender":"male","probability":0.75,"prob_male":0.75,"prob_female":0.25,"model_version":"2023-01-01T00:00:00.000000Z","day_pt":"2023-01-01 00:00:00 UTC"}
```

## CSV Output Format

Generated CSV files include columns:
`day_pt, prediction, prediction_confidence, [sorted prob_ columns], model_version, user_id`

## Development

See [CLAUDE.md](CLAUDE.md) for detailed development guidance and architecture information.

## Process Documentation

See [process.md](process.md) for insights on the development process using Claude Code.
