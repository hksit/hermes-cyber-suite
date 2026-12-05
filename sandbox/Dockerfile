# Hermes Cyber Suite — Isolated Scan Sandbox
# Runs ALL scanning tools in a container — NEVER touches host system
# Based on Kali Linux rolling — all tools pre-installed
FROM kalilinux/kali-rolling:latest

LABEL maintainer="Hermes Cyber Suite"
LABEL description="Isolated sandbox for safe tool execution"

# Install tools — no interaction
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update -q && \
    apt-get install -y --no-install-recommends \
      # Core scanning
      nmap \
      ncat \
      masscan \
      # Web
      whatweb \
      nikto \
      # Recon
      subfinder \
      amass \
      dnsrecon \
      # Network
      net-tools \
      curl \
      wget \
      # Utilities
      python3 \
      python3-pip \
      jq \
      # Result output
      xmlstarlet \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Create non-root sandbox user (never run tools as root in sandbox)
RUN useradd -m -s /bin/bash sandboxuser

# Working directory for scan output
RUN mkdir -p /scans && chown sandboxuser:sandboxuser /scans
WORKDIR /scans

# Drop to non-root for all scans
USER sandboxuser

# Default: just keep alive (Hermes API calls exec into this container)
CMD ["tail", "-f", "/dev/null"]
