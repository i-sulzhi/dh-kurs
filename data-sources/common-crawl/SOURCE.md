# Common Crawl: share of pages by primary language

- **File:** `languages.csv`, downloaded 2026-12-14 from
  https://commoncrawl.github.io/cc-crawl-statistics/plots/languages.csv (linked from
  https://commoncrawl.github.io/cc-crawl-statistics/plots/languages).
- **Columns:** crawl, primary_language (ISO 639-3), pages, urls, %pages/crawl.
- **Method (per the page):** the language of each HTML page is identified by Compact Language
  Detector 2 (CLD2); the primary language is the first one CLD2 returns.
- **Used in lecture 2, section 2.3:** the crawl CC-MAIN-2026-47 (November 2026); English 42.7104,
  Russian 5.8795, Polish 1.8853, Lithuanian 0.1784, Belarusian 0.0142 per cent of pages.
