// Node "Gabung SLA OLA": menggabungkan output node "Baca OLA BMC" dan "Baca SLA BMC".

const rows = $input.all().map((i) => i.json || {});
// Nilai ke array (bukan array -> [])
const arr = (v) => (Array.isArray(v) ? v : []);

// Output parser dengan MODE tertentu
const byMode = (mode) => rows.find((r) => r?.meta?.parserMode === mode) || null;
let Dola = byMode('OLA');
let Dsla = byMode('SLA');

// Output lama tanpa parserMode
if (!Dola || !Dsla) {
  const withIncWo = rows.find((r) => arr(r.incOps).length || arr(r.wo).length);
  const withSla = rows.find((r) => arr(r.slaInc).length || arr(r.slaWo).length);
  Dola = Dola || withIncWo || rows[0] || {};
  Dsla = Dsla || withSla || rows[rows.length - 1] || {};
}

const gabungLog = [
  ...arr(Dola?.meta?.log),
  ...arr(Dsla?.meta?.log),
  `Gabung paralel OLA+SLA: input=${rows.length}, slaInc=${arr(Dsla?.slaInc).length}, slaWo=${arr(Dsla?.slaWo).length}, olaInc=${arr(Dola?.slaInc).length}, olaWo=${arr(Dola?.slaWo).length}`,
];

return [
  {
    json: {
      config: Dola.config || Dsla.config,
      meta: {
        ...(Dola.meta || Dsla.meta || {}),
        log: gabungLog,
        modeParser: 'PARALEL_OLA_SLA',
        fileInput: [...arr(Dola?.meta?.fileInput), ...arr(Dsla?.meta?.fileInput)],
        slaSourceMode: Dsla?.meta?.slaSourceMode || Dola?.meta?.slaSourceMode,
      },
      incOps: arr(Dola.incOps),
      soc: arr(Dola.soc),
      wo: arr(Dola.wo),
      slaInc: arr(Dsla.slaInc),
      slaWo: arr(Dsla.slaWo),
      // Baris file OLA_Incident / OLA_Work_Order
      olaInc: arr(Dola.slaInc),
      olaWo: arr(Dola.slaWo),
      problem: arr(Dola.problem),
      survey: arr(Dola.survey),
    },
  },
];
