FROM python:3.13-slim
WORKDIR /app
COPY runner.py /app/runner.py
RUN useradd --create-home --uid 10001 discovery
USER discovery
ENTRYPOINT ["python","/app/runner.py"]
