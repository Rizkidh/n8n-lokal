h2('Top 5 Event');
{
  let adaData = false;
  for (const [nama, re] of [
    ['External', /ekstern|extern/i],
    ['Internal', /intern/i],
  ]) {
    const rows = socM.filter((r) => re.test(str(r['OpCat 3']) + str(r._note?.cat)));
    const top = countBy(rows, (r) => r._note?.ev).slice(0, 5);
    if (!top.length) continue;
    adaData = true;
    image(
      chartBar(
        `Top 5 ${nama} Event`,
        top.map((t) => t.label),
        [{ name: nama, values: top.map((t) => t.count) }],
        { horizontal: true },
      ),
    );
    const open = rows.filter((r) => !/closed|resolved/i.test(str(r.Status))).length;
    table(['Open', 'Closed', 'Total Threat'], [[fmtNum(open), fmtNum(rows.length - open), fmtNum(rows.length)]], {
      widths: [2, 2, 2],
    });
  }
  if (!adaData) kosong();
}
