# =============================================================================
# Image task runner kustom: n8nio/runners + library tambahan untuk Code node.
#
# Library yang ditambahkan:
#   - pptxgenjs       : membuat file PowerPoint (.pptx) di Code node JavaScript
#   - docx            : membuat file Word (.docx) di Code node JavaScript
#   - @resvg/resvg-js : mengubah gambar SVG menjadi PNG (diagram di dokumen Word)
#   - jszip           : membaca file .xlsx/.docx (zip) secara streaming di Code node
#
# Font Liberation (metriknya sama dengan Arial) dipasang karena image runner
# tidak membawa font, sehingga teks di diagram SVG tidak akan tergambar.
# Image runner tidak punya `apk`, jadi font diambil dari image Alpine biasa.
#
# Untuk menambah library lain: tambahkan di `pnpm add` dan di daftar IZINKAN.
# Image di-build ulang otomatis saat N8N_VERSION berubah (tag ikut versi).
# =============================================================================
ARG N8N_VERSION

FROM alpine:3.22 AS font
RUN apk add --no-cache font-liberation

FROM n8nio/runners:${N8N_VERSION}

USER root

COPY --from=font /usr/share/fonts/liberation /usr/share/fonts/liberation

# Library dipasang di /opt/runners/node_modules, BUKAN di folder task-runner-javascript.
# `pnpm add` di folder runner menghapus paket bawaan runner yang tidak tercatat di
# package.json-nya (misalnya @n8n/di), sehingga runner gagal start.
# require() dari runner tetap menemukan library ini karena Node mencari node_modules
# sampai ke folder induk.
RUN cd /opt/runners \
 && pnpm add pptxgenjs@4.0.1 docx@9.5.1 @resvg/resvg-js@2.6.2 jszip@3.10.1

# Izinkan modul di atas di-require() dari Code node (default hanya "moment").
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
