h2('Gambaran Umum');
{
  const k = [];
  k.push(`Kinerja layanan TI periode ${periode} mencakup IT Service Management serta IT Operation & Security.`);
  if (S.slaSR || S.slaINC)
    k.push(`SLA Service Request **${fmtPct(S.slaSR?.pct)}** dan SLA Incident **${fmtPct(S.slaINC?.pct)}**.`);
  k.push(
    `Volume layanan terdiri dari **${fmtNum(S.jmlSR)} tiket Service Request** dan **${fmtNum(S.jmlINC)} tiket Incident** (tanpa event SOC).`,
  );
  if (socM.length)
    k.push(`Selain itu tercatat **${fmtNum(socM.length)} event keamanan SOC** yang ditangani melalui otomasi SOAR.`);
  para(k.join(' '));
}
