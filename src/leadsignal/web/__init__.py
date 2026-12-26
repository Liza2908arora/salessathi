"""Local FastAPI web application and REST API."""
from .app import cli, create_app, make_server

__all__ = ["cli", "create_app", "make_server"]
