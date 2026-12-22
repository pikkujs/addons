FROM oven/bun:1.5.0 AS build
WORKDIR /app
COPY dist/gateway.js .
RUN bun build gateway.js --compile --no-compile-autoload-dotenv --no-compile-autoload-bunfig --outfile /app/pikku-gateway

FROM debian:bookworm-slim
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=build /app/pikku-gateway /usr/local/bin/pikku-gateway
USER 1000:1000
EXPOSE 8787
ENTRYPOINT ["/usr/local/bin/pikku-gateway"]
CMD ["serve", "/data"]
