# Single-process image for Render's free web service (512 MB RAM).
# Render injects PORT at runtime. Do not hardcode the listen port.
FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    MALLOC_ARENA_MAX=2 \
    WEB_CONCURRENCY=1 \
    HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    APP_ENV=production

RUN useradd --create-home --uid 1000 --shell /usr/sbin/nologin user

WORKDIR /home/user/app

COPY --chown=user:user requirements.txt ./
USER user
RUN pip install --no-cache-dir --user -r requirements.txt

COPY --chown=user:user . .
USER root
RUN chmod 755 /home/user/app/entrypoint.sh
USER user

EXPOSE 8000

CMD ["./entrypoint.sh"]
