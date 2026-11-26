h2('Trend Kinerja SLA');
{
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
  const dSR = S.slaSR && S.slaSRPrev ? S.slaSR.pct - S.slaSRPrev.pct : null;
  const dINC = S.slaINC && S.slaINCPrev ? S.slaINC.pct - S.slaINCPrev.pct : null;
  if (dSR !== null || dINC !== null) {
    const t = (d, n) =>
      d === null ? null : `${d < 0 ? 'penurunan' : 'kenaikan'} sebesar **${fmtPct(Math.abs(d))} pada ${n}**`;
    para(
      `Berdasarkan trend, pencapaian SLA pada ${periode} dibandingkan ${bulanLalu} ${PREV.y} mengalami ${[t(dSR, 'Service Request'), t(dINC, 'Incident')].filter(Boolean).join(' dan ')}.`,
    );
  } else para(`Data bulan ${bulanLalu} ${PREV.y} belum tersedia sehingga perbandingan trend belum dapat dihitung.`);
}
