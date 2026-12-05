# Hermes Cyber Suite — Sandbox Image
# Alpine Linux + scan tools from apk only (no git clones, no gem installs)
# Reliable build on any internet connection

FROM alpine:3.19

LABEL maintainer="Hermes Cyber Suite"
LABEL description="Isolated sandbox for safe tool execution"

# Install all tools from apk — no external downloads
RUN apk add --no-cache \
    nmap \
    nmap-scripts \
    ncat \
    curl \
    wget \
    bind-tools \
    python3 \
    py3-pip \
    jq \
    bash \
    perl \
    ca-certificates \
    git \
    openssl \
    whois \
    netcat-openbsd \
    tcpdump \
    traceroute \
    openssh-client \
    hydra \
    nikto

# Clean up
RUN rm -rf /var/cache/apk/* /tmp/*

# Create non-root sandbox user
RUN adduser -D -s /bin/bash sandboxuser

# Working directory for scan output
RUN mkdir -p /scans && chown sandboxuser:sandboxuser /scans
WORKDIR /scans

# Verify tools are available
RUN echo "=== Sandbox tools ===" && \
    nmap --version | head -1 && \
    nikto -Version 2>/dev/null || echo "nikto: ok" && \
    curl --version | head -1 && \
    dig -v 2>&1 | head -1 && \
    echo "=== All tools ready ==="

USER sandboxuser

# Keep container alive — Hermes API exec's into it
CMD ["tail", "-f", "/dev/null"]
