"""Launch the local ChronosLab API server."""

import uvicorn
from chronoslab.core.config import get_settings


def main():
    settings = get_settings()

    uvicorn.run(
        "chronoslab.api.main:app",
        host="127.0.0.1",
        port=settings.port,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    main()
