h2('Lokasi Yang Terinfeksi Di Internal');
{
  const internal = socM.filter((r) => /intern/i.test(str(r['OpCat 3'])));
  const top = countBy(internal, (r) => r['Site Group']).slice(0, 5);
  if (top.length) {
    image(
      chartBar(
        'Top 5 Location',
        top.map((t) => t.label),
        [{ name: 'Closed', values: top.map((t) => t.count) }],
      ),
      520,
    );
    table(
      ['Lokasi', 'Jumlah'],
      [...top.map((t) => [t.label, fmtNum(t.count)]), ['Total', fmtNum(top.reduce((s, t) => s + t.count, 0))]],
      { widths: [3, 2], boldLast: true },
    );
  } else kosong();
}
