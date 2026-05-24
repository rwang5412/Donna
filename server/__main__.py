"""`python -m server` — dev runner for the intake API.

Listens on 0.0.0.0:8000 by default. Override with SERVER_HOST / SERVER_PORT.
"""
from __future__ import annotations

import os

import uvicorn


def main() -> None:
    uvicorn.run(
        "server.app:app",
        host=os.getenv("SERVER_HOST", "0.0.0.0"),
        port=int(os.getenv("SERVER_PORT", "8000")),
        reload=os.getenv("SERVER_RELOAD", "1") == "1",
    )


if __name__ == "__main__":
    main()
