# One pair of lecture 4: Hermes, Python for data, the teaching MCP server and the plugin.
#   docker build -t dh-lab lab
FROM nousresearch/hermes-agent:v0.23.1
USER root
RUN apt-get update && apt-get install -y --no-install-recommends zip python3-pandas python3-matplotlib \
 && rm -rf /var/lib/apt/lists/*
COPY config.yaml /lab/config.yaml
COPY managed-config.yaml /etc/hermes/config.yaml
COPY soul.md start.sh /lab/
COPY mcp/ /lab/mcp/
COPY plugin/ /lab/plugin/
COPY seed/ /lab/seed/
COPY upakovat.sh /usr/local/bin/upakovat
RUN chmod +x /lab/start.sh /usr/local/bin/upakovat
ENV HERMES_DASHBOARD_FILES_ROOT=/work HERMES_WRITE_SAFE_ROOT=/work:/opt/data
EXPOSE 9120
WORKDIR /work
ENTRYPOINT ["/lab/start.sh"]
