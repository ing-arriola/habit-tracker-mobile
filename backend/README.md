# Ritual API

FastAPI service for the Ritual habit tracker. The container listens on `0.0.0.0:$PORT` (Render sets `PORT`; local Docker defaults to 8000) and runs as a non-root user with a small database pool so it fits a 512 MB instance.

The live API runs on Vercel Functions: Vercel detects `app/main.py`, and [`vercel.json`](vercel.json) pins the region next to Neon (`iad1`). Set the project's Root Directory to `backend`. The Docker image still deploys with the root [`render.yaml`](../render.yaml) Blueprint on Render. Full steps, environment variables, and local setup are in the repository README.
