# Hermes Cyber Suite — Lightweight Scan Sandbox
# Alpine Linux base + scan tools that actually exist in Alpine apk
# Nikto and WhatWeb installed via git/gem (not in apk)
FROM alpine:3.19

LABEL maintainer="Hermes Cyber Suite"
LABEL description="Minimal isolated sandbox for safe tool execution"

# Step 1: Install packages that ARE in Alpine apk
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
    perl-net-ssleay \
    perl-io-socket-ssl \
    ruby \
    ruby-dev \
    ca-certificates \
    git \
    libssl3 \
    openssl

# Step 2: Install Nikto via git (official method — not in apk)
RUN git clone --depth 1 https://github.com/sullo/nikto.git /opt/nikto 2>/dev/null || \
    echo "Nikto clone failed — will skip" && \
    if [ -f /opt/nikto/program/nikto.pl ]; then \
        ln -sf /opt/nikto/program/nikto.pl /usr/local/bin/nikto && \
        chmod +x /opt/nikto/program/nikto.pl; \
    fi

# Step 3: Install WhatWeb via gem
RUN gem install whatweb 2>/dev/null || \
    echo "WhatWeb gem install failed — trying git" && \
    git clone --depth 1 https://github.com/urbanadventurer/WhatWeb.git /opt/whatweb 2>/dev/null || true && \
    if [ -f /opt/whatweb/whatweb ]; then \
        ln -sf /opt/whatweb/whatweb /usr/local/bin/whatweb && \
        chmod +x /opt/whatweb/whatweb; \
    fi

# Step 4: Install subfinder (Go static binary — no deps needed)
RUN ARCH="amd64" && \
    VER="2.6.6" && \
    wget -qO /tmp/subfinder.zip \
        "https://github.com/projectdiscovery/subfinder/releases/download/v${VER}/subfinder_${VER}_linux_${ARCH}.zip" \
        2>/dev/null && \
    if [ -f /tmp/subfinder.zip ]; then \
        apk add --no-cache unzip && \
        unzip -q /tmp/subfinder.zip -d /tmp/subfinder && \
        mv /tmp/subfinder/subfinder /usr/local/bin/ 2>/dev/null || true && \
        chmod +x /usr/local/bin/subfinder 2>/dev/null || true && \
        rm -rf /tmp/subfinder /tmp/subfinder.zip; \
    fi || echo "subfinder download skipped (no internet)"

# Clean up
RUN rm -rf /var/cache/apk/* /tmp/* /root/.gem/cache 2>/dev/null || true

# Create non-root sandbox user
RUN adduser -D -s /bin/bash sandboxuser

# Working directory for scan output
RUN mkdir -p /scans && chown sandboxuser:sandboxuser /scans
WORKDIR /scans

# Verify what tools are available
RUN echo "=== Sandbox tools ===" && \
    command -v nmap      && nmap --version | head -1      || echo "nmap: missing" && \
    command -v nikto     && nikto -Version 2>/dev/null    || echo "nikto: missing" && \
    command -v whatweb   && whatweb --version 2>/dev/null || echo "whatweb: missing" && \
    command -v subfinder && subfinder -version 2>/dev/null || echo "subfinder: missing" && \
    command -v curl      && curl --version | head -1       || echo "curl: missing" && \
    command -v dig       && echo "dig: ok"                 || echo "dig: missing"

# Drop to non-root for all scans
USER sandboxuser

# Keep container alive — Hermes API exec's into it
CMD ["tail", "-f", "/dev/null"]
