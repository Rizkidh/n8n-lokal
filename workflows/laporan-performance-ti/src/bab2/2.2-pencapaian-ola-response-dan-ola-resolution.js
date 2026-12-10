h2('Pencapaian OLA Response dan OLA Resolution');
sumberData(
  `SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. Tier ditentukan dari kolom grup: ${CONFIG.kolomGrup.join(' / ')}.`,
);

//2.2.1 OLA Response Tier 1
function renderOlaResponseTier1221() {
  h3('OLA Response Tier 1');
  const o = slaOf(slaIncM.filter((r) => str(r['OpCat 3'])));
  if (o)
    image(
      chartPie(
        'OLA TIER 1 - INCIDENT',
        [
          { label: 'Met', value: o.met, color: '#5B9BD5' },
          { label: 'Missed', value: o.miss, color: '#ED7D31' },
        ],
        { donut: true, w: 320 },
      ),
      300,
    );
  else placeholderChart('OLA TIER 1 - INCIDENT');
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Response Tier 1 Incident** adalah **${o ? fmtPct(o.pct) : '…%'}** (Met: ${fmtNum(o?.met)}; Missed: ${fmtNum(o?.miss)}).`,
  );
  sumberData('Filter 2.2.1: bulan laporan + OpCat 3 terisi; baris MeasurementStatus; nilai No. Incident; %OLA = Met/(Met+Missed).');
}

//2.2.2 OLA Resolution Tier 2 - Kantor Pusat
function renderOlaResolutionTier2Kp222() {
  h3('OLA Resolution Tier 2 - Kantor Pusat');
  const o = slaOf(slaIncM.filter((r) => str(r['OpCat 3']) && tierOf(r) === 'kp'));
  if (o)
    image(
      chartPie(
        'OLA TIER 2 KP - INCIDENT',
        [
          { label: 'Met', value: o.met, color: '#5B9BD5' },
          { label: 'Missed', value: o.miss, color: '#ED7D31' },
        ],
        { donut: true, w: 320 },
      ),
      300,
    );
  else placeholderChart('OLA TIER 2 KP - INCIDENT');
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Kantor Pusat Incident** adalah **${o ? fmtPct(o.pct) : '…%'}** (Met: ${fmtNum(o?.met)}; Missed: ${fmtNum(o?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.2: bulan laporan + OpCat 3 terisi + tier Kantor Pusat; baris MeasurementStatus; nilai No. Incident; %OLA = Met/(Met+Missed).',
  );
}

function renderOlaResolutionTier2Daerah223() {
  h3('OLA Resolution Tier 2 - Daerah');
  const o = slaOf(slaIncM.filter((r) => str(r['OpCat 3']) && tierOf(r) === 'daerah'));
  if (o)
    image(
      chartPie(
        'OLA TIER 2 DAERAH - INCIDENT',
        [
          { label: 'Met', value: o.met, color: '#5B9BD5' },
          { label: 'Missed', value: o.miss, color: '#ED7D31' },
        ],
        { donut: true, w: 320 },
      ),
      300,
    );
  else placeholderChart('OLA TIER 2 DAERAH - INCIDENT');
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Daerah Incident** adalah **${o ? fmtPct(o.pct) : '…%'}** (Met: ${fmtNum(o?.met)}; Missed: ${fmtNum(o?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.3: bulan laporan + OpCat 3 terisi + tier Daerah; baris MeasurementStatus; nilai No. Incident; %OLA = Met/(Met+Missed).',
  );
}

function renderOlaResolutionTier3224() {
  h3('OLA Resolution Tier 3');
  const o = slaOf(slaIncM.filter((r) => str(r['OpCat 3']) && tierOf(r) === 'tier3'));
  if (o)
    image(
      chartPie(
        'OLA TIER 3 - INCIDENT',
        [
          { label: 'Met', value: o.met, color: '#5B9BD5' },
          { label: 'Missed', value: o.miss, color: '#ED7D31' },
        ],
        { donut: true, w: 320 },
      ),
      300,
    );
  else placeholderChart('OLA TIER 3 - INCIDENT');
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 3 Incident** adalah **${o ? fmtPct(o.pct) : '…%'}** (Met: ${fmtNum(o?.met)}; Missed: ${fmtNum(o?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.4: bulan laporan + OpCat 3 terisi + tier 3; baris MeasurementStatus; nilai No. Incident; %OLA = Met/(Met+Missed).',
  );
}

renderOlaResponseTier1221();
renderOlaResolutionTier2Kp222();
renderOlaResolutionTier2Daerah223();
renderOlaResolutionTier3224();
