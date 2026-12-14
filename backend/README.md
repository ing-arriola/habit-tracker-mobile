# Ritual API

FastAPI service for the Ritual habit tracker. The container listens on `0.0.0.0:$PORT` (Render sets `PORT`; local Docker defaults to 8000) and runs as a non-root user with a small database pool so it fits a 512 MB instance.

Deploy it with the root [`render.yaml`](../render.yaml) Blueprint on Render's free web service. Full steps, environment variables, and local setup are in the repository README.
