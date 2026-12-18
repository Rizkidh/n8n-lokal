h2('Area Perbaikan');
{
  const ap = [];
  const dSR = S.slaSR?.pct != null && S.slaSRPrev?.pct != null ? S.slaSR.pct - S.slaSRPrev.pct : null;
  const dINC = S.slaINC?.pct != null && S.slaINCPrev?.pct != null ? S.slaINC.pct - S.slaINCPrev.pct : null;
  if (dSR !== null || dINC !== null) {
    const t = (d, n) => (d === null ? null : `${n} ${d < 0 ? 'turun' : 'naik'} **${fmtPct(Math.abs(d))}**`);
    ap.push(
      `Dibanding ${bulanLalu} ${PREV.y}, ${[t(dSR, 'SLA Service Request'), t(dINC, 'SLA Incident')].filter(Boolean).join(' dan ')}.`,
    );
  }
  const rendah = [...slaKatSR, ...slaKatINC]
    .filter((x) => x.sla && x.sla.pct !== null && x.sla.pct < CONFIG.targetSlaItsm)
    .sort((a, b) => a.sla.pct - b.sla.pct)
    .slice(0, 4);
  if (rendah.length)
    ap.push(`Capaian terendah terdapat pada ${rendah.map((x) => `${x.label} **${fmtPct(x.sla.pct)}**`).join(', ')}.`);
  if (catINC.length) {
    const top = catINC.slice(0, 3).map((c) => {
      const sub = countBy(
        incM.filter((r) => normKey(r['OpCat 1']) === c.key),
        (r) => r['OpCat 3'],
      )[0];
      return `${c.label} **${fmtNum(c.count)} tiket**${sub ? ` (didominasi ${sub.label} ${fmtNum(sub.count)} tiket)` : ''}`;
    });
    ap.push(`Secara operasional, incident terbesar berasal dari ${top.join(', ')}.`);
  }
  if (pending.sr || pending.inc)
    ap.push(
      `Backlog masih perlu dikendalikan, yaitu **${fmtNum(pending.sr)} Service Request** dan **${fmtNum(pending.inc)} Incident** berstatus pending.`,
    );
  if (ap.length) para(ap.join(' '));
  else kosong();
}
