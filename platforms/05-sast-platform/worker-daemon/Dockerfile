FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git wget unzip tar xz-utils \
    python3 python3-pip python3-venv python3-dev \
    nodejs npm openjdk-21-jdk-headless golang-go php-cli ruby gcc g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY install-scanners.sh /app/install-scanners.sh
RUN chmod +x /app/install-scanners.sh && /app/install-scanners.sh

COPY requirements.txt /app/requirements.txt
RUN pip3 install --no-cache-dir --break-system-packages -r /app/requirements.txt

COPY worker.py /app/worker.py

EXPOSE 8080
CMD ["python3", "/app/worker.py"]
