FROM ubuntu:26.04

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

WORKDIR /opt/trepath-daemon
COPY install-scanners.sh /opt/trepath-daemon/install-scanners.sh
RUN bash /opt/trepath-daemon/install-scanners.sh

COPY worker.py /opt/trepath-daemon/worker.py

CMD ["python3", "/opt/trepath-daemon/worker.py"]
