// =============================================================================
// Node n8n: "Baca Excel BMC" (gabung hasil parser paralel)
//
// Menggabungkan output node:
//   - Baca OLA BMC  (MODE=OLA)
//   - Baca SLA BMC  (MODE=SLA)
//
// Output dijaga kompatibel dengan node Mapping/Bab/Rakit Word.
// =============================================================================

const rows = $input.all().map((i) => i.json || {});
const arr = (v) => (Array.isArray(v) ? v : []);

const byMode = (mode) => rows.find((r) => r?.meta?.parserMode === mode) || null;
let Dola = byMode('OLA');
let Dsla = byMode('SLA');

// fallback aman bila parserMode belum ada (kompatibel data lama)
if (!Dola || !Dsla) {
  const withIncWo = rows.find((r) => arr(r.incOps).length || arr(r.wo).length);
  const withSla = rows.find((r) => arr(r.slaInc).length || arr(r.slaWo).length);
  Dola = Dola || withIncWo || rows[0] || {};
  Dsla = Dsla || withSla || rows[rows.length - 1] || {};
}

const gabungLog = [
  ...(arr(Dola?.meta?.log)),
  ...(arr(Dsla?.meta?.log)),
  `Gabung paralel OLA+SLA: input=${rows.length}, slaInc=${arr(Dsla?.slaInc).length}, slaWo=${arr(Dsla?.slaWo).length}`,
];

return [
  {
    json: {
      config: Dola.config || Dsla.config,
      meta: {
        ...(Dola.meta || Dsla.meta || {}),
        log: gabungLog,
        modeParser: 'PARALEL_OLA_SLA',
        slaSourceMode: Dsla?.meta?.slaSourceMode || Dola?.meta?.slaSourceMode,
      },
      incOps: arr(Dola.incOps),
      soc: arr(Dola.soc),
      wo: arr(Dola.wo),
      slaInc: arr(Dsla.slaInc),
      slaWo: arr(Dsla.slaWo),
      problem: arr(Dola.problem),
    },
  },
];
