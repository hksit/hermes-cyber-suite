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
    curl \
    wget \
    bind-tools \
    python3 \
    jq \
    bash \
    perl \
    ca-certificates \
    git \
    openssl \
    whois \
    tcpdump \
    traceroute \
    openssh-client

# Clean up
RUN rm -rf /var/cache/apk/* /tmp/*

# Create non-root sandbox user (no password, no sudo)
RUN adduser -D -s /bin/bash sandboxuser

# Pre-create writable dirs needed by tools at runtime
# (root filesystem will be read-only — these are the ONLY writable locations)
RUN mkdir -p /results /scans /home/sandboxuser/.nmap \
    && chown -R sandboxuser:sandboxuser /results /scans /home/sandboxuser \
    && chmod 755 /results /scans

# nmap needs a tmp dir for its scripts
RUN mkdir -p /var/tmp && chmod 1777 /var/tmp

WORKDIR /scans

# Verify tools are available
RUN echo "=== Sandbox tools ===" && \
    nmap --version | head -1 && \
    curl --version | head -1 && \
    dig -v 2>&1 | head -1 && \
    echo "=== All tools ready ==="

# Run as non-root — cannot escalate even if exploited
USER sandboxuser

# Keep container alive — Hermes API exec's into it
CMD ["tail", "-f", "/dev/null"]
