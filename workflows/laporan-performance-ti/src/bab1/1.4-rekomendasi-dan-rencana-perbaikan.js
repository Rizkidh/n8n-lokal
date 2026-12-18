h2('Rekomendasi dan Rencana Perbaikan');
{
  const rek = [];
  if (pending.sr + pending.inc > 0) rek.push('pengendalian backlog tiket pending');
  const rendah = [...slaKatSR, ...slaKatINC]
    .filter((x) => x.sla && x.sla.pct !== null && x.sla.pct < CONFIG.targetSlaItsm)
    .map((x) => x.label);
  if (rendah.length) rek.push(`pemulihan SLA pada ${rendah.slice(0, 4).join(', ')}`);
  const topSub = countBy(incM, (r) => r['OpCat 3'])
    .slice(0, 3)
    .map((x) => x.label);
  if (topSub.length) rek.push(`penurunan gangguan berulang pada ${topSub.join(', ')}`);
  if (rek.length)
    para(
      `Rencana perbaikan difokuskan pada ${rek.join(', ')}. Tindak lanjut dilakukan melalui analisis akar masalah, peningkatan monitoring, perbaikan konfigurasi, serta koordinasi dengan vendor atau support terkait.`,
    );
  else kosong();
}
