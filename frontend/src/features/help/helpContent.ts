export interface HelpArticle {
  id: string
  title: string
  category: string
  description: string
  steps: string[]
  route?: string
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting started with ChronosLab',
    category: 'Getting started',
    description:
      'ChronosLab turns historical time-series data into forecasts, statistical insights and machine learning experiments.',
    steps: [
      'Open Data Explorer from the sidebar.',
      'Upload your own dataset or import demonstration data.',
      'Review the statistical profile and data quality.',
      'Open Forecast Studio and select your target variable.',
      'Choose a forecasting algorithm and prediction horizon.',
      'Generate your forecast and explore the results.',
      'Use Backtesting Lab to evaluate forecasting accuracy.',
    ],
    route: '/',
  },
  {
    id: 'datasets',
    title: 'Uploading and preparing your dataset',
    category: 'Data preparation',
    description:
      'Import historical observations from your computer. Your data should contain a timestamp column and at least one numeric variable.',
    steps: [
      'Supported formats: CSV, TSV, XLSX, JSON and Parquet.',
      'The default upload limit is 100 MiB.',
      'The default dataset limits are one million rows and 500 columns.',
      'Use descriptive column names in the first row.',
      'Use consistent timestamps such as 2025-01-01.',
      'Keep numeric values in numeric columns without currency symbols.',
      'Review missing values, duplicate timestamps and sampling frequency.',
      'The default minimum training size is 30 observations. Some models require considerably more.',
      'Avoid uploading sensitive information unless you are authorized to process it.',
    ],
    route: '/datasets',
  },
  {
    id: 'forecasting',
    title: 'Generate your first forecast',
    category: 'Workspace guides',
    description:
      'Forecast Studio predicts future observations using patterns learned from historical data.',
    steps: [
      'Select a registered dataset.',
      'Choose the timestamp and numerical target columns.',
      'Confirm the sampling frequency.',
      'Start with a simple statistical baseline.',
      'Set the forecast horizon in observations.',
      'Run the forecast and inspect the prediction chart.',
      'Evaluate the model on historical observations before relying on future predictions.',
      'Register useful trained models for later reuse.',
    ],
    route: '/forecasting',
  },
  {
    id: 'anomalies',
    title: 'Detect unusual observations',
    category: 'Workspace guides',
    description:
      'Anomaly Intelligence identifies observations that differ from expected historical behavior.',
    steps: [
      'Select your dataset and target variable.',
      'Choose a detection algorithm.',
      'Use Rolling Z-score for local deviations or Ensemble for combined detection.',
      'Review highlighted anomalies and severity scores.',
      'Investigate whether detected anomalies represent errors or meaningful events.',
      'Export the results when needed.',
    ],
    route: '/anomalies',
  },
  {
    id: 'backtesting',
    title: 'Compare forecasting algorithms',
    category: 'Workspace guides',
    description:
      'Backtesting Lab evaluates models using chronological historical validation.',
    steps: [
      'Select a dataset and target variable.',
      'Choose at least one forecasting model.',
      'Configure training size, forecast horizon and validation folds.',
      'Include a simple baseline model for comparison.',
      'Run the benchmark and review the error metrics.',
      'Prefer lower error on comparable evaluation windows.',
      'Remember that historical accuracy does not guarantee future performance.',
    ],
    route: '/backtesting',
  },
  {
    id: 'explainability',
    title: 'Understand machine learning predictions',
    category: 'Workspace guides',
    description:
      'Explainable AI uses SHAP and permutation importance to investigate model behavior.',
    steps: [
      'Select a dataset and supported machine learning model.',
      'Configure the number of explanation samples.',
      'Run the explanation analysis.',
      'Review global feature importance.',
      'Inspect individual positive and negative contributions.',
      'Use permutation importance as a complementary explanation.',
      'Feature importance does not establish causation.',
    ],
    route: '/explainability',
  },
  {
    id: 'scenarios',
    title: 'Explore hypothetical scenarios',
    category: 'Workspace guides',
    description:
      'Scenario Simulator measures how a trained model responds to hypothetical changes in historical observations.',
    steps: [
      'Choose a dataset and machine learning algorithm.',
      'Define a percentage, absolute or replacement change.',
      'Choose how many historical observations to modify.',
      'Set the forecast horizon.',
      'Compare the hypothetical forecast with the baseline.',
      'Use sensitivity analysis to explore different magnitudes.',
      'Treat the results as model responses, not causal predictions.',
    ],
    route: '/scenarios',
  },
  {
    id: 'experiments',
    title: 'Track and compare experiments',
    category: 'Workspace guides',
    description:
      'Experiment History stores evaluation results, configurations and execution environments.',
    steps: [
      'Search or filter previously recorded experiments.',
      'Click the eye icon to inspect an individual experiment.',
      'Review metrics, configuration and dataset provenance.',
      'Select compatible completed experiments for comparison.',
      'Choose an evaluation metric.',
      'Export historical records or individual experiment metadata.',
    ],
    route: '/experiments',
  },
  {
    id: 'registry',
    title: 'Manage and reuse trained models',
    category: 'Workspace guides',
    description:
      'Model Registry stores trained forecasting artifacts and their version history.',
    steps: [
      'Select a registered model using the eye icon.',
      'Inspect its version, configuration and stored metrics.',
      'Verify the artifact integrity.',
      'Choose a horizon and generate a registered forecast.',
      'Forecast dates follow the saved training history.',
      'Export model metadata or forecast results.',
      'Archive only when you no longer need a version for forecasting.',
      'The current interface does not support unarchiving.',
    ],
    route: '/registry',
  },
  {
    id: 'algorithms',
    title: 'Which forecasting algorithm should I choose?',
    category: 'Algorithm guide',
    description:
      'No single forecasting algorithm is best for every dataset.',
    steps: [
      'Naive: uses the latest observation as a simple baseline.',
      'Seasonal Naive: repeats values from the previous seasonal cycle.',
      'Moving Average: smooths recent historical observations.',
      'Holt-Winters: models trend and seasonality.',
      'ARIMA and SARIMA: model temporal dependencies and seasonal patterns.',
      'Ridge: regularized linear regression using engineered temporal features.',
      'Random Forest and Extra Trees: nonlinear tree ensembles.',
      'Gradient Boosting and XGBoost: sequentially improved tree models.',
      'LSTM and GRU: neural networks for sequential observations.',
      'MLP: a feedforward neural network using historical windows.',
      'Use Backtesting Lab to compare suitable candidates.',
    ],
  },
  {
    id: 'privacy',
    title: 'Data storage and privacy',
    category: 'Platform information',
    description:
      'ChronosLab is designed as a locally hosted analytical workstation.',
    steps: [
      'Uploaded datasets are processed by the configured backend.',
      'The default backend runs on your own computer.',
      'Datasets and model artifacts are stored persistently.',
      'No external AI API is required for the built-in analytical engines.',
      'Do not load untrusted serialized model artifacts.',
      'Do not expose the local backend publicly without appropriate security controls.',
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting common problems',
    category: 'Troubleshooting',
    description:
      'Resolve common dataset, connection and forecasting issues.',
    steps: [
      'If the backend is offline, start python scripts/run_backend.py from the project root.',
      'Start npm run dev from the frontend directory.',
      'For unsupported files, convert your dataset to a supported format.',
      'For missing timestamps, check the date column and its formatting.',
      'For insufficient training data, increase the available historical observations.',
      'For unstable forecasts, compare simpler models and inspect the feature configuration.',
      'For failed jobs, review the displayed error before retrying.',
      'For missing model artifacts, verify integrity before generating predictions.',
    ],
  },
]

export const GLOSSARY: Record<string, string> = {
  'Forecast horizon':
    'The number of future observations to predict. For hourly data, 24 means 24 hours; for daily data, it means 24 days.',
  'Seasonal period':
    'The number of observations in a repeating cycle. For hourly data with daily seasonality, use 24.',
  'History limit':
    'The maximum number of recent historical observations used for analysis.',
  'Model family':
    'A group of forecasting methods: statistical, machine learning or deep learning.',
  'Algorithm':
    'The mathematical method used to learn patterns and generate predictions.',
  'Regularization alpha':
    'Controls the strength of Ridge regression regularization. Larger values generally shrink model coefficients more strongly.',
  'Estimators':
    'The number of trees or boosting iterations used by an ensemble model.',
  'Maximum depth':
    'Limits tree complexity and may help reduce overfitting.',
  'Learning rate':
    'Controls how much the model changes during each learning step.',
  'Minimum leaf samples':
    'The minimum number of training observations required in a tree leaf.',
  'Parallel workers':
    'The number of CPU workers used for supported model operations.',
  'Calendar encoding':
    'Transforms calendar information into model features. Cyclical encoding represents repeating calendar patterns.',
  'Feature scaling':
    'Transforms numerical features to comparable scales.',
  'Missing-value strategy':
    'Determines how unavailable numerical feature values are filled.',
  'Lookback window':
    'The number of previous observations supplied to a neural forecasting model.',
  'Hidden size':
    'Controls the internal representation size of a neural network.',
  'Network layers':
    'The number of internal neural network layers.',
  'Dropout':
    'Randomly disables a fraction of neural activations during training to help reduce overfitting.',
  'Maximum epochs':
    'The maximum number of complete passes through the training dataset.',
  'Batch size':
    'The number of training examples processed together.',
  'Early stopping patience':
    'The number of epochs without sufficient improvement before training stops.',
  'Compute device':
    'The processor used for training, such as CPU, Apple MPS or NVIDIA CUDA.',
  'Confidence level':
    'The nominal coverage level of a supported prediction interval. Actual coverage depends on model assumptions.',
  'RMSE':
    'Root mean squared error. Measures prediction error and penalizes larger errors more strongly.',
  'MAE':
    'Mean absolute error. The average absolute difference between actual and predicted values.',
  'MSE':
    'Mean squared error. The average squared prediction error.',
  'MAPE':
    'Mean absolute percentage error. Can be unstable when actual values are near zero.',
  'SMAPE':
    'Symmetric mean absolute percentage error. A relative forecasting error measure.',
  'MASE':
    'Mean absolute scaled error. Values below one indicate lower error than the scaling baseline.',
  'R²':
    'Coefficient of determination. Measures fit relative to a mean baseline and can be negative.',
  'SHAP':
    'A method that attributes model predictions to individual feature contributions.',
  'Permutation importance':
    'Measures how model performance changes when a feature is shuffled.',
  'Contamination':
    'An expected proportion of unusual observations used by certain anomaly detectors.',
  'Backtesting':
    'Evaluating forecasts on historical observations in chronological order.',
  'Sliding window':
    'A training window that moves forward while maintaining a fixed size.',
  'Expanding window':
    'A training window that grows as more historical observations become available.',
  'Artifact integrity':
    'Checking that a stored model file matches its recorded cryptographic fingerprint.',
  'Sensitivity analysis':
    'Measuring how model predictions respond to different hypothetical input changes.',
}
