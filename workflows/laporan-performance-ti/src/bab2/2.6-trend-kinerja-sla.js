h2('Trend Kinerja SLA');
{
  const SLA_26 = {
    sr: slaOf(slaWoM),
    inc: slaOf(slaIncM),
    srPrev: slaOf(slaSrcWo.filter((r) => inMonth(r, PREV))),
    incPrev: slaOf(slaSrcInc.filter((r) => inMonth(r, PREV))),
  };

  // Tambahan ketentuan 2.6: tampilkan nilai SLA periode reporting (sama dengan poin 2.1).
  para(
    SLA_26.sr || SLA_26.inc
      ? `Pada periode reporting ${periode}, nilai **SLA Service Request = ${fmtPct(SLA_26.sr?.pct)}** dan **SLA Incident = ${fmtPct(SLA_26.inc?.pct)}**.`
      : CONFIG.kosong,
  );
  // Rumus 2.6: Met/Missed per bulan, Januari s.d. bulan berjalan
  const sr = bulanTren.map((p) => slaOf(slaSrcWo.filter((r) => inMonth(r, p)))?.pct ?? null);
  const inc = bulanTren.map((p) => slaOf(slaSrcInc.filter((r) => inMonth(r, p)))?.pct ?? null);
  if ([...sr, ...inc].some((v) => v !== null))
    image(
      chartLine(
        'TREND SLA',
        bulanTren.map(MONTH_PERIODS),
        [
          { name: 'Service Request', values: sr, color: '#5B9BD5' },
          { name: 'Incident', values: inc, color: '#ED7D31' },
        ],
        { percent: true },
      ),
    );
  else placeholderChart('TREND SLA');
  table(
    ['Bulan', 'SLA Service Request', 'SLA Incident'],
    bulanTren.map((p, i) => [MONTH_PERIODS(p), fmtPct(sr[i]), fmtPct(inc[i])]),
    { widths: [2, 2, 2] },
  );
  keterangan();
  const dSR = SLA_26.sr && SLA_26.srPrev ? SLA_26.sr.pct - SLA_26.srPrev.pct : null;
  const dINC = SLA_26.inc && SLA_26.incPrev ? SLA_26.inc.pct - SLA_26.incPrev.pct : null;
  if (dSR !== null || dINC !== null) {
    const t = (d, n) =>
      d === null ? null : `${d < 0 ? 'penurunan' : 'kenaikan'} sebesar **${fmtPct(Math.abs(d))} pada ${n}**`;
    para(
      `Berdasarkan trend, pencapaian SLA pada ${periode} dibandingkan ${bulanLalu} ${PREV.y} mengalami ${[t(dSR, 'Service Request'), t(dINC, 'Incident')].filter(Boolean).join(' dan ')}.`,
    );
  } else para(`Data bulan ${bulanLalu} ${PREV.y} belum tersedia sehingga perbandingan trend belum dapat dihitung.`);
}
