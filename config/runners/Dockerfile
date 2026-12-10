ARG N8N_VERSION

FROM alpine:3.22 AS font
RUN apk add --no-cache font-liberation

FROM n8nio/runners:${N8N_VERSION}

USER root

COPY --from=font /usr/share/fonts/liberation /usr/share/fonts/liberation

RUN cd /opt/runners \
 && pnpm add pptxgenjs@4.0.1 docx@9.5.1 @resvg/resvg-js@2.6.2 jszip@3.10.1 prettier@^3.10.1

ARG IZINKAN=pptxgenjs,docx,@resvg/resvg-js,jszip
RUN node -e " \
  const f = '/etc/n8n-task-runners.json'; \
  const cfg = require(f); \
  const js = cfg['task-runners'].find((r) => r['runner-type'] === 'javascript'); \
  const env = js['env-overrides']; \
  env.NODE_FUNCTION_ALLOW_EXTERNAL = [env.NODE_FUNCTION_ALLOW_EXTERNAL, '${IZINKAN}'].filter(Boolean).join(','); \
  require('fs').writeFileSync(f, JSON.stringify(cfg, null, 2)); \
  console.log('NODE_FUNCTION_ALLOW_EXTERNAL =', env.NODE_FUNCTION_ALLOW_EXTERNAL);"

USER runner
