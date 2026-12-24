<div align="center">

# ChronosLab

### Advanced Time-Series Intelligence, Machine Learning & Predictive Analytics Workstation

A local-first scientific computing platform for forecasting, anomaly detection,
explainable machine learning, scenario simulation, and reproducible experimentation.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)
![Version](https://img.shields.io/badge/version-0.1.0-blue?style=flat-square)
![Tests](https://img.shields.io/badge/tests-420_passing-brightgreen?style=flat-square)

**19 Forecasting Algorithms · 8 Anomaly Detection Methods · 9 Analytical Workspaces**

**6 Synthetic Datasets · 420 Passing Automated Tests**

</div>

---

## Overview

ChronosLab is a full-stack predictive analytics workstation designed to bring
scientific computing, time-series modeling, machine learning, and MLOps into
a unified interactive environment.

Users can import their own datasets, investigate statistical properties,
train forecasting models, identify unusual observations, evaluate historical
model performance, interpret predictions, simulate hypothetical scenarios,
and export professional analytical reports.

The platform combines a modular Python analytical engine with a responsive
React and TypeScript interface. Analytical operations execute locally without
requiring paid AI APIs or external inference services.

ChronosLab emphasizes chronological validation, reproducibility,
model transparency, artifact integrity, and practical analytical workflows.

## Table of Contents

- [Key Features](#key-features)
- [Application Workspaces](#application-workspaces)
- [Application Screenshots](#application-screenshots)
- [System Architecture](#system-architecture)
- [Analytical Workflow](#analytical-workflow)
- [Scientific Computing and Machine Learning](#scientific-computing-and-machine-learning)
- [Demonstration Datasets](#demonstration-datasets)
- [Technology Stack](#technology-stack)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Performance Optimization](#performance-optimization)
- [Security and Data Privacy](#security-and-data-privacy)
- [Known Limitations](#known-limitations)
- [Project Status](#project-status)

## Key Features

| Capability | Description |
|---|---|
| Dataset ingestion | CSV, TSV, Excel, JSON, and Parquet support |
| Data intelligence | Statistical profiling, missing-value analysis, correlations, distributions, and timestamp diagnostics |
| Feature engineering | Lag features, rolling statistics, temporal features, and cyclical encoding |
| Forecasting | Statistical, classical machine learning, and neural forecasting |
| Anomaly detection | Statistical and machine learning detection, ensemble analysis, and change-point investigation |
| Backtesting | Chronological validation and multi-model performance comparison |
| Explainable AI | SHAP contributions, local explanations, and permutation importance |
| Scenario analysis | Hypothetical historical perturbations and sensitivity analysis |
| Experiment tracking | Persistent configurations, evaluation metrics, and environment metadata |
| Model registry | Model versioning, artifact verification, restoration, and registered forecasting |
| Reporting | Direct PDF generation, standalone HTML reports, and JSON/CSV exports |
| User experience | Contextual help, onboarding, technical glossary, recommended settings, and responsive navigation |

## Application Workspaces

ChronosLab provides nine integrated analytical workspaces.

| Workspace | Purpose |
|---|---|
| Intelligence Overview | System health, analytical capabilities, and guided onboarding |
| Data Explorer | Import, inspect, profile, and visualize datasets |
| Forecast Studio | Configure forecasting models and evaluate predictions |
| Anomaly Intelligence | Detect and investigate unusual observations |
| Backtesting Lab | Compare forecasting algorithms using chronological validation |
| Explainable AI | Understand model behavior through feature contributions |
| Scenario Simulator | Explore hypothetical changes and forecast sensitivity |
| Experiment History | Search, investigate, and compare persistent experiments |
| Model Registry | Manage trained models, versions, and artifact integrity |


## Application Screenshots

### Intelligence Overview

The central workstation provides guided onboarding,
system health monitoring, and access to all analytical workspaces.

<p align="center">
  <img src="screenshots/01-overview.png"
       alt="ChronosLab Intelligence Overview" width="100%">
</p>

### Predictive Analytics and Scientific Computing

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/03-forecast-studio.png" alt="Forecast Studio" width="100%"><br>
<b>Forecast Studio</b>
</td>
<td width="50%" align="center">
<img src="screenshots/04-anomaly-intelligence.png" alt="Anomaly Detection" width="100%"><br>
<b>Anomaly Detection</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/13-model-comparison.png" alt="Model Performance Comparison" width="100%"><br>
<b>Model Performance Comparison</b>
</td>
<td width="50%" align="center">
<img src="screenshots/14-shap-explanations.png" alt="Global SHAP Feature Importance" width="100%"><br>
<b>Global SHAP Feature Importance</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/07-scenario-simulator.png" alt="Scenario Simulation" width="100%"><br>
<b>Scenario Simulation</b>
</td>
<td width="50%" align="center">
<img src="screenshots/06-explainable-ai.png" alt="Explainable AI" width="100%"><br>
<b>Explainable AI</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/02-data-explorer.png" alt="Dataset Ingestion" width="100%"><br>
<b>Dataset Ingestion</b>
</td>
<td width="50%" align="center">
<img src="screenshots/12-dataset-analysis.png" alt="Dataset Statistical Analysis" width="100%"><br>
<b>Dataset Statistical Analysis</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/08-experiment-history.png" alt="Experiment Tracking" width="100%"><br>
<b>Experiment Tracking</b>
</td>
<td width="50%" align="center">
<img src="screenshots/09-model-registry.png" alt="Model Registry" width="100%"><br>
<b>Model Registry</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/15-model-integrity.png" alt="Model Version History" width="100%"><br>
<b>Model Version History</b>
</td>
<td width="50%" align="center">
<img src="screenshots/10-help-center.png" alt="Interactive Help Center" width="100%"><br>
<b>Interactive Help Center</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/11-analytical-report.png" alt="HTML Analytical Report" width="100%"><br>
<b>HTML Analytical Report</b>
</td>
<td width="50%" align="center">
<img src="screenshots/16-pdf-report.png" alt="Professional PDF Report" width="100%"><br>
<b>Professional PDF Report</b>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" align="center">
<img src="screenshots/05-backtesting-lab.png" alt="Chronological Backtesting" width="100%"><br>
<b>Chronological Backtesting</b>
</td>
<td></td>
</tr>
</table>


All analytical results shown above were generated
using synthetic demonstration data.

## System Architecture

ChronosLab separates presentation, API communication, analytical execution,
and persistence into independently organized modules.

```mermaid
flowchart TD
    UI["React + TypeScript Workstation"]
    STATE["Zustand and TanStack Query"]
    API["FastAPI REST API"]
    JOBS["Background Job Execution"]
    SERVICES["Analytical Application Services"]
    DATA["Dataset Ingestion and Profiling"]
    FEATURES["Preprocessing and Temporal Features"]
    MODELS["Statistical, ML and Neural Models"]
    ANOMALY["Anomaly Detection"]
    EVAL["Evaluation and Backtesting"]
    XAI["Explainability and Scenarios"]
    MLOPS["Experiment Tracking and Model Registry"]
    DB[("SQLite Metadata")]
    FILES[("Local Datasets and Model Artifacts")]
    CHARTS["Plotly Scientific Visualizations"]
    REPORTS["PDF, HTML, JSON and CSV Exports"]

    UI --> STATE
    STATE <-->|HTTP / JSON| API
    API --> JOBS
    API --> DATA
    JOBS --> SERVICES
    SERVICES --> FEATURES
    FEATURES --> MODELS
    SERVICES --> ANOMALY
    SERVICES --> EVAL
    SERVICES --> XAI
    SERVICES --> MLOPS
    DATA --> FILES
    MLOPS --> DB
    MLOPS --> FILES
    UI --> CHARTS
    UI --> REPORTS
```

## Analytical Workflow

```mermaid
flowchart LR
    A["Import Dataset"] --> B["Inspect Data Quality"]
    B --> C["Configure Time Series"]
    C --> D["Select Analytical Model"]
    D --> E["Execute Analysis"]
    E --> F["Evaluate Results"]
    F --> G["Interpret Predictions"]
    G --> H["Export Report"]
    F --> I["Track Experiment"]
    I --> J["Register Model"]
    J --> K["Restore and Forecast"]
```

### Typical Workflow

1. Import a personal dataset or a built-in synthetic demonstration dataset.
2. Inspect dataset quality, distributions, correlations, and timestamps.
3. Select the timestamp column, numerical target, and observation frequency.
4. Configure a forecasting or anomaly detection algorithm.
5. Execute the analysis and monitor background job progress.
6. Investigate interactive visualizations and evaluation metrics.
7. Compare historical experiments or explain model predictions.
8. Register trained models when appropriate.
9. Export analytical results and professional reports.

## Scientific Computing and Machine Learning

### Forecasting

ChronosLab provides 19 forecasting algorithms across three model families.

- Statistical forecasting and baseline models
- Classical machine learning regression
- Neural forecasting using PyTorch

The forecasting engine supports future prediction, historical holdout
evaluation, configurable horizons, seasonal periods, and prediction
intervals where supported by the selected model.


### Supported Forecasting Algorithms

| Statistical (9) | Machine Learning (7) | Deep Learning (3) |
|---|---|---|
| Naive | Linear Regression | LSTM |
| Seasonal Naive | Ridge Regression | GRU |
| Drift | Random Forest | MLP |
| Moving Average | Extra Trees | |
| Simple Exponential Smoothing | Gradient Boosting | |
| Holt | Histogram Gradient Boosting | |
| Holt-Winters | XGBoost | |
| ARIMA | | |
| SARIMA | | |

### Temporal Feature Engineering

The preprocessing and feature engineering modules support:

- Chronological train/test separation
- Historical lag features
- Rolling statistical features
- Calendar-derived features
- Cyclical temporal encoding
- Configurable feature scaling
- Recursive multi-step forecasting

### Deep Learning

The neural forecasting engine includes:

- Long Short-Term Memory networks (LSTM)
- Gated Recurrent Units (GRU)
- Multilayer Perceptrons (MLP)

Training configurations support adjustable sequence lengths, hidden dimensions,
training epochs, and compatible hardware acceleration.

### Anomaly Intelligence

Eight anomaly detection methods support statistical and machine learning
analysis, including ensemble detection and change-point investigation.

Detected anomalies are presented as candidates for investigation rather than
automatically confirmed faults.


### Supported Anomaly Detection Methods

| Category | Algorithms |
|---|---|
| Statistical | Z-score, Modified Z-score, IQR, Rolling Z-score |
| Machine Learning | Isolation Forest, Local Outlier Factor |
| Change-point Detection | CUSUM |
| Ensemble | Configurable voting-based detection |

### Historical Model Evaluation

Chronological validation avoids randomly mixing future observations into
historical training windows.

Evaluation metrics include:

- Mean Absolute Error (MAE)
- Mean Squared Error (MSE)
- Root Mean Squared Error (RMSE)
- Mean Absolute Percentage Error (MAPE)
- Symmetric Mean Absolute Percentage Error (SMAPE)
- Mean Absolute Scaled Error (MASE)
- Coefficient of determination (R-squared)
- Mean prediction error

### Explainable AI

Supported classical machine learning models can be investigated using:

- SHAP feature contributions
- Global feature importance
- Local prediction explanations
- Contribution distributions
- Permutation importance

Feature contributions describe model behavior and do not establish causation.

### Scenario Simulation

Scenario analysis evaluates how a trained forecasting model responds to
hypothetical changes in recent historical observations.

Supported operations include percentage changes, absolute adjustments,
and replacement values.

Sensitivity analysis evaluates model responses across a configurable range
of historical perturbations.

### Experiment Tracking and Model Registry

Persistent experiment records include model configuration, evaluation metrics,
dataset fingerprints, execution status, duration, and environment metadata.

The model registry supports model versioning, local artifact storage,
integrity verification, archiving, and forecasting from registered models.

### Professional Reporting

Forecasting, anomaly detection, and backtesting results can be exported
as professional analytical reports.

Forecast reports include prediction charts, evaluation metrics, dataset
provenance, submitted model configuration, and analytical diagnostics.

PDF generation executes locally without requiring a browser print dialog.

## Demonstration Datasets

Six reproducible synthetic datasets are included with the repository.

| Dataset | Frequency | Observations | Suggested Application |
|---|---|---:|---|
| Energy Consumption | Hourly | Three years of data | Demand forecasting and anomaly detection |
| Retail Sales | Daily | 1,096 | Sales forecasting and weekly seasonality |
| Weather Monitoring | Hourly | 17,520 | Temperature forecasting |
| Financial Market | Business days | 1,000 | Volatility and historical evaluation |
| Industrial Sensors | 15 minutes | 8,640 | Equipment anomaly detection |
| Website Traffic | Hourly | 8,760 | Traffic forecasting and unexpected events |

All demonstration datasets are synthetic and intended for educational,
engineering, and analytical experimentation.

They do not represent actual customers, financial securities, industrial
equipment, or measured environmental conditions.

## Technology Stack

| Layer | Technologies |
|---|---|
| Programming languages | Python 3.12, TypeScript, JavaScript |
| Frontend | React, Vite, React Router |
| State management | Zustand, TanStack Query |
| API communication | Axios, REST, JSON |
| Backend | FastAPI, Uvicorn, Pydantic |
| Scientific computing | NumPy, Pandas, SciPy |
| Statistical modeling | Statsmodels |
| Machine learning | Scikit-learn, XGBoost |
| Deep learning | PyTorch |
| Explainability | SHAP |
| Visualization | Plotly |
| Persistence | SQLite, SQLAlchemy |
| Model serialization | Joblib and model-specific artifacts |
| Reporting | jsPDF, jsPDF-AutoTable |
| Backend testing | Pytest |
| Frontend testing | Vitest, React Testing Library |
| Browser testing | Playwright |
| Code quality | Ruff, ESLint, TypeScript |
| Version control | Git |

## Installation

### Prerequisites

- Python 3.12
- Node.js 22.12 or newer in the Node.js 22 release line
- npm
- Git
- A modern web browser

Development and verification were performed on macOS with Apple Silicon.
Other environments may require platform-specific scientific dependencies.

### 1. Clone the Repository

```bash
git clone https://github.com/vidhipatel2327/chronoslab.git
cd chronoslab
```

### 2. Configure the Python Environment

macOS and Linux:

```bash
python3.12 -m venv .venv
source .venv/bin/activate

python -m pip install --upgrade pip
python -m pip install -e ".[advanced,deep-learning,dev]"
```

Windows PowerShell:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
python -m pip install -e ".[advanced,deep-learning,dev]"
```

The optional dependency groups enable the advanced machine learning,
explainability, neural forecasting, and development testing features.

### 3. Install Frontend Dependencies

```bash
cd frontend
npm ci
cd ..
```

### 4. Verify the Environment

```bash
python scripts/verify_environment.py
python -m pip check
```

## Quick Start

Run the backend and frontend in separate terminals.

### Terminal 1: Backend

From the repository root, activate the Python virtual environment and run:

```bash
python -m uvicorn chronoslab.api.main:app --host 127.0.0.1 --port 8000
```

### Terminal 2: Frontend

```bash
cd frontend
npm run dev
```

Open the application at:

**http://127.0.0.1:5173/**

The backend must remain running while using the application.

### First Forecast

1. Open Data Explorer.
2. Expand Demonstration datasets.
3. Import Retail Sales.
4. Open Forecast Studio.
5. Select `timestamp` as the timestamp column.
6. Select `sales` as the target variable.
7. Set the frequency to `D`.
8. Select Machine Learning and Ridge Regression.
9. Set the forecast horizon to 14 and seasonal period to 7.
10. Execute a historical holdout evaluation.
11. Investigate the resulting chart and metrics.
12. Download the analytical report.

The Help Center provides additional workspace-specific guidance.

### Production Preview

```bash
cd frontend
npm run build
npm run preview
```

Open `http://127.0.0.1:4173/`.

The production preview is intended for local verification, not public hosting.

## API Documentation

The FastAPI backend provides interactive API documentation.

| Resource | Local Address |
|---|---|
| Swagger UI | http://127.0.0.1:8000/docs |
| ReDoc | http://127.0.0.1:8000/redoc |
| OpenAPI schema | http://127.0.0.1:8000/openapi.json |
| Health endpoint | http://127.0.0.1:8000/api/v1/system/health |

### Core API Endpoints

All paths below are relative to `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/system/health` | Backend health |
| GET | `/system/capabilities` | Available analytical capabilities |
| POST | `/datasets/upload` | Import a dataset |
| GET | `/datasets` | List registered datasets |
| GET | `/datasets/{id}/profile` | Statistical profiling |
| GET | `/samples` | List demonstration datasets |
| POST | `/samples/{id}/import` | Import synthetic data |
| POST | `/forecast` | Submit forecasting job |
| POST | `/anomalies` | Submit anomaly detection job |
| POST | `/backtest` | Submit backtesting job |
| POST | `/explainability/shap` | Calculate model explanations |
| POST | `/explainability/scenarios` | Simulate hypothetical scenarios |
| POST | `/explainability/sensitivity` | Evaluate sensitivity |
| GET | `/jobs/{id}` | Retrieve job status and results |
| GET | `/experiments` | Retrieve experiment history |
| POST | `/experiments/compare` | Compare compatible experiments |
| GET | `/registry` | List registered models |
| GET | `/registry/{id}/verify` | Verify artifact integrity |
| POST | `/registry/{id}/forecast` | Forecast using a registered model |

Long-running analytical requests return background job identifiers.
The frontend polls the job endpoint to retrieve progress and results.

## Project Structure

```text
chronoslab/
├── backend/
│   └── chronoslab/
│       ├── anomaly/
│       ├── api/
│       ├── core/
│       ├── data/
│       ├── database/
│       ├── deep_learning/
│       ├── evaluation/
│       ├── experiments/
│       ├── explainability/
│       ├── features/
│       ├── forecasting/
│       ├── ml/
│       ├── preprocessing/
│       ├── registry/
│       ├── services/
│       └── utils/
├── frontend/
│   ├── e2e/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── stores/
│       ├── styles/
│       ├── types/
│       └── utils/
├── data/
│   └── samples/
├── docs/
├── screenshots/
├── scripts/
├── tests/
│   ├── integration/
│   └── unit/
├── pyproject.toml
├── requirements-lock.txt
└── README.md
```

## Testing and Quality Assurance

The verified development baseline contains 420 distinct automated test cases.

| Test Suite | Passing Tests |
|---|---:|
| Python unit and integration tests | 351 |
| Vitest frontend tests | 53 |
| Playwright browser tests | 16 |
| **Total** | **420** |

The browser tests cover workspace navigation, onboarding-related functionality,
responsive navigation, upload validation, production code splitting, and
deferred loading of analytical libraries.

### Backend Tests

```bash
python -m pytest tests -q
ruff check backend tests scripts
```

### Frontend Tests

```bash
cd frontend
npm run test
npm run build
npm run lint
```

### Browser Tests

Keep the backend running.

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

Production verification on macOS and Linux:

```bash
npm run build
CHRONOSLAB_E2E_PRODUCTION=1 npm run test:e2e
```

Windows PowerShell:

```powershell
npm run build
$env:CHRONOSLAB_E2E_PRODUCTION = "1"
npm run test:e2e
Remove-Item Env:CHRONOSLAB_E2E_PRODUCTION
```

Two production-specific performance tests are intentionally skipped
during development-mode browser testing.

## Performance Optimization

ChronosLab uses route-based lazy loading for its eight non-overview workspaces.

| Main JavaScript Bundle | Before | After | Reduction |
|---|---:|---:|---:|
| Uncompressed | 600.67 kB | 398.50 kB | 33.66% |
| Gzip compressed | 173.14 kB | 128.92 kB | 25.54% |

The scientific visualization engine and PDF generation libraries are loaded
on demand rather than during initial Overview navigation.

Production browser tests verify that these heavy dependencies are deferred
and that Forecast Studio loads when requested.

These figures describe measured build artifact sizes, not guaranteed
improvements in real-world page loading times.

## Security and Data Privacy

ChronosLab is designed for local, single-user analytical experimentation.

- Backend services bind to the local loopback interface by default.
- Dataset uploads are subject to format and size validation.
- SHA-256 fingerprints support file integrity and duplicate detection.
- Analytical fingerprints identify experiment input content and schema.
- Model artifacts can be checked for integrity before reuse.
- Uploaded datasets, local databases, trained models, and runtime artifacts
  are excluded from Git tracking by default.
- Analytical computation does not require external AI inference services.

At the verified development checkpoint, npm audit and pip-audit reported
no known dependency vulnerabilities.

Dependency audits do not establish that an application is free of all
security vulnerabilities.

See [SECURITY.md](SECURITY.md) for deployment guidance.

## Known Limitations

- ChronosLab is a local workstation, not an authenticated multi-user service.
- The full Plotly engine is retained to preserve scientific chart functionality.
  Its on-demand bundle produces a build-size warning.
- PDF generation uses built-in fonts with limited Unicode coverage.
- Forecasting quality depends on dataset characteristics, model selection,
  and validation methodology.
- Scenario simulations and SHAP explanations do not establish causal effects.
- Sequential identical imports are deduplicated; simultaneous identical
  uploads are not guaranteed to be deduplicated.
- Existing duplicate dataset records are not automatically merged or deleted.
- Some dependency-level warnings remain during automated testing.
- Comprehensive cross-platform and cross-browser compatibility has not
  been established.

<div align="center">

**ChronosLab**

Time-Series Intelligence · Scientific Computing · Machine Learning · MLOps

</div>


## Author

**Vidhi Patel**

[GitHub Profile](https://github.com/vidhipatel2327)

Developed as a full-stack scientific computing and
machine learning software engineering portfolio project.
