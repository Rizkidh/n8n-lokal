h2('Pencapaian SLA');
// Tabel target dan realisasi SLA (rumus di SPESIFIKASI.md)
for (const [judul, items2] of SLA_OPS) {
  h3(judul);
  const real = items2.map(([n]) => REALISASI[n] ?? null);
  if (real.some((v) => v !== null)) {
    image(
      chartBar(
        '',
        items2.map(([n]) => n),
        [
          { name: 'Program', values: items2.map(([, p]) => p), color: '#C0687F' },
          { name: 'Realisasi', values: real, color: '#6A9FA7' },
        ],
        { percent: true, min: Math.min(95, ...items2.map(([, p]) => p)) - 1, max: 100, h: 160 },
      ),
      480,
    );
  } else placeholderChart(judul.replace('Pencapaian ', ''));
  table(
    ['Layanan', 'Program', 'Realisasi'],
    items2.map(([n, p], i) => [n, fmtPct(p), real[i] === null ? '' : fmtPct(real[i])]),
    { widths: [4, 1.5, 1.5], ada: real.some((v) => v !== null) },
  );
  if (judul.includes('Jaringan'))
    sumberData(
      `${insidenJaringan.length} gangguan dari ${CONFIG.layananJaringan.length} jenis layanan jaringan DC (rincian di Data Dukung). SLA layanan = (1 − durasi/${fmtNum(CONFIG.menitSebulan)}) × 100; availability = rata-rata SLA layanan.`,
    );
  if (judul.includes('End Point') && slaEndPoint === null)
    sumberData(
      'isi "Total Aset Sentinel" dan "Total Aset BMC Kantor Pusat" pada form untuk menghitung SLA End Point Security.',
    );
}
