# Fonts

- `literata-*.woff2`: Literata, the reading font, by the Literata Project
  Authors, under the SIL Open Font License 1.1. Latin and Cyrillic subsets,
  regular, semibold and italic, as the Ukrainian beta bundled them, so the
  app doesn't depend on a font service.

  The three Cyrillic files are modified: each has an added *ї́* and *Ї́*
  (the letter with the stress mark raised above its dots), substituted for
  ї or Ї followed by U+0301. Literata has no mark-to-mark positioning, so
  without them the stress mark lands on the dots. index.css declares which
  characters each file covers; the Cyrillic files cover U+0301.
- `reznor-broken.ttf`: the Lemonade logo font.
