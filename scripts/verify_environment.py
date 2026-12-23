"""Verify ChronosLab's scientific computing environment."""

import importlib
import platform
import sys

from rich.console import Console
from rich.table import Table

console = Console()

PACKAGES = {
    "NumPy": "numpy",
    "Pandas": "pandas",
    "SciPy": "scipy",
    "Scikit-learn": "sklearn",
    "Statsmodels": "statsmodels",
    "OpenPyXL": "openpyxl",
    "PyArrow": "pyarrow",
    "Pydantic": "pydantic",
    "FastAPI": "fastapi",
    "Uvicorn": "uvicorn",
    "SQLAlchemy": "sqlalchemy",
    "Joblib": "joblib",
    "Plotly": "plotly",
    "Rich": "rich",
    "Psutil": "psutil",
    "XGBoost": "xgboost",
    "SHAP": "shap",
    "PyTorch": "torch",
    "Pytest": "pytest",
    "Ruff": "ruff",
    "Mypy": "mypy",
}


def main() -> int:
    """Check package availability and hardware capabilities."""
    console.print("\n[bold cyan]ChronosLab Environment Diagnostics[/bold cyan]\n")

    console.print(f"Python:       {platform.python_version()}")
    console.print(f"Platform:     {platform.system()}")
    console.print(f"Architecture: {platform.machine()}")
    console.print(f"Executable:   {sys.executable}\n")

    table = Table(title="Dependency Verification")
    table.add_column("Package", style="cyan")
    table.add_column("Version")
    table.add_column("Status")

    failures = []

    for name, module_name in PACKAGES.items():
        try:
            module = importlib.import_module(module_name)
            version = getattr(module, "__version__", "Available")
            table.add_row(name, str(version), "[green]PASS[/green]")
        except Exception as exc:
            failures.append(name)
            table.add_row(name, str(exc), "[red]FAIL[/red]")

    console.print(table)

    try:
        import torch

        console.print("\n[bold]Hardware Acceleration[/bold]")
        console.print("CPU: Available")
        console.print(f"CUDA: {torch.cuda.is_available()}")
        console.print(f"Apple MPS: {torch.backends.mps.is_available()}")

    except Exception as exc:
        console.print(f"[red]PyTorch diagnostics failed: {exc}[/red]")

    if failures:
        console.print(f"\n[red]Environment verification failed: {', '.join(failures)}[/red]")
        return 1

    console.print("\n[bold green]All dependencies verified successfully.[/bold green]")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
