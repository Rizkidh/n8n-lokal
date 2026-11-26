h2('Top 5 Log Source Attack');
{
  const top = countBy(socM, (r) => r._note?.log).slice(0, 5);
  if (top.length) {
    image(
      chartBar(
        'Top 5 Log Source',
        top.map((t) => t.label),
        [{ name: 'Event', values: top.map((t) => t.count) }],
      ),
      560,
    );
    const open = socM.filter((r) => !/closed|resolved/i.test(str(r.Status))).length;
    table(['Open', 'Closed', 'Total Threat'], [[fmtNum(open), fmtNum(socM.length - open), fmtNum(socM.length)]], {
      widths: [2, 2, 2],
    });
  } else kosong();
}
