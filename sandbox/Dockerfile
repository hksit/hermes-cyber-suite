# Hermes Cyber Suite — Lightweight Scan Sandbox
# Alpine Linux base (~5MB) + only the tools we actually use
# MUCH faster to pull than Kali (~700MB saved)
FROM alpine:3.21

LABEL maintainer="Hermes Cyber Suite"
LABEL description="Minimal isolated sandbox for safe tool execution"

# Install only what we need — total image ~120MB vs Kali 1.5GB
RUN apk add --no-cache \
    # Core scanning
    nmap \
    nmap-scripts \
    ncat \
    # Web tools
    curl \
    wget \
    nikto \
    whatweb \
    # Recon / DNS
    bind-tools \
    # Utilities
    python3 \
    jq \
    bash \
    # Required by some tools
    perl \
    ca-certificates \
    && rm -rf /var/cache/apk/*

# Install subfinder (Go binary — tiny, self-contained)
RUN wget -qO /tmp/subfinder.tar.gz \
    "https://github.com/projectdiscovery/subfinder/releases/download/v2.6.6/subfinder_2.6.6_linux_amd64.zip" \
    2>/dev/null || true
# If download fails (no internet during build), subfinder just won't be there — nmap still works

# Create non-root sandbox user (never run tools as root)
RUN adduser -D -s /bin/bash sandboxuser

# Working directory for scan output
RUN mkdir -p /scans && chown sandboxuser:sandboxuser /scans
WORKDIR /scans

# Drop to non-root for all scans
USER sandboxuser

# Keep container alive — Hermes API exec's into it
CMD ["tail", "-f", "/dev/null"]
