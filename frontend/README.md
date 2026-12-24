# ChronosLab Frontend

The interactive presentation layer of the ChronosLab predictive
analytics workstation.

## Technology

- React and TypeScript
- Vite
- React Router
- TanStack Query
- Zustand
- Axios
- Plotly
- jsPDF and jsPDF-AutoTable

## Development

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

The Python backend must be running on port 8000.

## Quality Assurance

```bash
npm run test
npm run lint
npm run build
```

Browser integration testing:

```bash
npx playwright install chromium
npm run test:e2e
```

Production preview:

```bash
npm run preview
```

## Architecture

- `src/api`: Typed API communication
- `src/components`: Shared interface and visualization components
- `src/features`: Analytical workspaces
- `src/hooks`: Data retrieval and background job polling
- `src/stores`: Shared workspace state
- `src/styles`: Design system and responsive styles
- `src/types`: API and application data contracts
- `src/utils`: Analytical formatting and export utilities
- `e2e`: Browser integration and performance tests

The application uses route-based lazy loading and on-demand
scientific visualization and PDF generation libraries.

See the [main project README](../README.md) for complete installation,
architecture, analytical capabilities, and usage instructions.
