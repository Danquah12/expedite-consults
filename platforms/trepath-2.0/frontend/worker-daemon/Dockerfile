FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends \
    ca-certificates \
    curl \
    unzip \
    nmap \
    python3 \
    openssl \
    && rm -rf /var/lib/apt/lists/*

# Install official ProjectDiscovery Nuclei v3 + httpx (Linux amd64)
RUN NUCLEI_TAG=$(curl -sSL https://api.github.com/repos/projectdiscovery/nuclei/releases/latest | python3 -c "import sys,json; print(json.load(sys.stdin)['tag_name'])") \
    && NUCLEI_VER=${NUCLEI_TAG#v} \
    && curl -sSL "https://github.com/projectdiscovery/nuclei/releases/download/${NUCLEI_TAG}/nuclei_${NUCLEI_VER}_linux_amd64.zip" -o /tmp/nuclei.zip \
    && unzip -o -q /tmp/nuclei.zip -d /usr/local/bin/ \
    && chmod +x /usr/local/bin/nuclei \
    && rm -f /tmp/nuclei.zip

RUN HTTPX_TAG=$(curl -sSL https://api.github.com/repos/projectdiscovery/httpx/releases/latest | python3 -c "import sys,json; print(json.load(sys.stdin)['tag_name'])") \
    && HTTPX_VER=${HTTPX_TAG#v} \
    && curl -sSL "https://github.com/projectdiscovery/httpx/releases/download/${HTTPX_TAG}/httpx_${HTTPX_VER}_linux_amd64.zip" -o /tmp/httpx.zip \
    && unzip -o -q /tmp/httpx.zip -d /usr/local/bin/ \
    && chmod +x /usr/local/bin/httpx \
    && rm -f /tmp/httpx.zip

WORKDIR /opt/trepath-daemon
COPY worker.py /opt/trepath-daemon/worker.py

CMD ["python3", "/opt/trepath-daemon/worker.py"]
