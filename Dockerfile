# Single stage runtime — the app is compiled before the image is built (CI runs
# `next build`), and the standalone server output is copied in below.
FROM docker.io/library/node:22-bookworm-slim AS runner

LABEL org.opencontainers.image.authors="Paal Gyula <gyula@pilab.hu>"
LABEL org.opencontainers.image.source="https://github.com/pilab-cloud/pishop-frontend"
LABEL org.opencontainers.image.description="Pishop frontend"
LABEL org.opencontainers.image.title="Pishop frontend"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.vendor="Progressive Innovation LAB"

WORKDIR /app

# Add a group and user
RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs
RUN mkdir -p .next/cache && chown nextjs:nodejs .next/cache

# Copy the compiled assets and the app
COPY --chown=nextjs:nodejs public /app/public
COPY --chown=nextjs:nodejs .next/standalone /app
COPY --chown=nextjs:nodejs .next/static /app/.next/static

# Create cache directory
VOLUME ["/app/.next/cache"]

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Set the user to the nextjs user
USER nextjs

# Expose the default port
EXPOSE 3000

# Start the standalone server. Node is used (not bun): Bun fails to resolve some
# externalized Payload dependencies (e.g. `jose`) from the standalone tree.
CMD ["node", "server.js"]
