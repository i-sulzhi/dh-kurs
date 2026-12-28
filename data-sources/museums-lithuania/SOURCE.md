# Museums and cultural sites in Lithuania: the figures of the sandbox (lecture 4)

Saved on 2026-12-28 with curl, unchanged.

| File | Address | What |
|---|---|---|
| `eurostat_ilc_scp03_LT.json` | https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/ilc_scp03?geo=LT&sex=T&age=Y_GE16&isced11=TOTAL&lang=en | Persons participating in cultural or sport activities in the last 12 months, survey, 16 years or over; updated by Eurostat 2026-12-16 |
| `lsd_S3R321.xml` | https://osp-rs.stat.gov.lt/rest_xml/data/S3R321_M3130103_3/?startPeriod=2006 | Number of museum visitors per 100 population; renewed 2026-04-03 |

Used (`tools/wsl/sandbox/files.json`, short Russian texts written for the lecture):

- ilc_scp03, AC523H (historical monuments, museums, art galleries or archaeological sites):
  at least once 31.2 (2015), 29.7 (2022); not in the last 12 months 68.8 (2015), 70.3 (2022).
  The indicator covers monuments and sites too, so it is not museums alone.
- ilc_scp03, AC52A (cinema, live performances or cultural sites), at least once: 62.0 (2015), 47.6 (2022).
- S3R321: 135 (2015), 174 (2022), 208 (2025). More than 100 per 100 residents, so entries are
  counted, not people; one person can come many times and visitors from abroad come too.

`test/lecture-4.mjs` compares the texts of the sandbox with these two files.
