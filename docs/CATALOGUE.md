# Catalogue and provenance

The bundled [reference records](../web/catalogue.js) are a static transcription of the supplied filament research appendix checked 25 December 2026. Each product has its own stable brand and product name, family, Celsius ranges, proposed other-layer point, source URL, checked date and notes. Open **Settings → Browse catalogue** or **Ranges & sources** in a reel to see copyable source addresses. There are 80 lines across 21 sourced brands and two additional searchable names, Amazon Basics and GIANTARM. This is a starting catalogue. Amazon UK coverage and live availability were not verified. Custom entries are always allowed.

## What the labels mean

| Label | Meaning |
| --- | --- |
| Product range | Guidance for this exact formulation from a maker, guide or technical data sheet. Respect the stated speed and plate. |
| Kobra preset | Anycubic Slicer Next profile for Kobra S1 with 0.4 mm nozzle. Check the installed slicer version. |
| Maker point | The Creality guide's own point at the stated speed. |
| Derived test point | An untested candidate in the documented range from the research appendix. |
| Generic | A clearly labelled basic-material Kobra reference. No claim about this brand. |
| Same product or material family only | Prior personal settings for a related profile. They remain untested for this one. |
| Accepted | An explicit owner's decision for this exact identity and assembly context. |

Suggestions prioritise the current exact acceptance, then a manually saved trial for that context. Other personally accepted profiles of the same family and assembly can suggest values, favouring the same brand and exact line. A conflicting range or material constraint takes priority over transferring a value. Next come the exact sourced product and applicable preset. A basic family may offer a generic untested reference. Unsupported cases stay blank. The supplied 0.4 mm starting points are withheld on other sizes. The underlying product range remains available for checking. Manual tests may be saved regardless of the catalogue, with a confirmation for conflicting guidance.

## Slicer reference

Nozzle and bed columns give first layer / later layers in °C. The plate is textured PEI except for the stated ABS row. The [official PLA JSON](https://github.com/ANYCUBIC-3D/AnycubicSlicerNext/blob/main/resources/profiles/Anycubic/filament/Anycubic%20PLA%20%40Anycubic%20Kobra%20S1%200.4%20nozzle.json) and the seven sibling files are linked in the app. These are software presets. No physical print was run for this build.

| Variant | Nozzle | Bed | Maximum mm³/s |
| --- | --- | --- | --- |
| PLA | 215 / 205 | 55 / 55 | 12 |
| PLA+ | 215 / 210 | 55 / 55 | 15 |
| PLA High Speed | 215 / 205 | 55 / 55 | 18 |
| PLA Silk | 230 / 230 | 55 / 55 | 12 |
| PETG | 250 / 250 | 70 / 70 | 12 |
| ABS | 250 / 250 | 90 / 90 hot plate | 15 |
| ASA | 260 / 260 | 100 / 100 | 12 |
| TPU | 215 / 205 | 55 / 55 | 3.2 |

ABS textured PEI specifies only the initial 90°C in the supplied evidence. PLA High Speed has a slicer range and no verified physical product range. HATCHBOX leaves bed values empty. Fiberlogy EASY PLA white needs a pigment check. Speed-dependent SUNLU PETG 2.0 and TECBEARS rows keep the slower band separate. Generic and third-party derived rows never invent first-layer values.

## Fit and colour

The original ACE Pro has geometry and feeding constraints independent of brand. Read the [S1 manual](https://wiki.anycubic.com/kobra-s1/anycubic_kobra_s1_combo_user_manual-en-v1.3.pdf#page=6), [ACE notes](https://wiki.anycubic.com/en/fdm-3d-printer/kobra-3-combo/ace-pro-notes), [TPU guide](https://wiki.anycubic.com/pt-br/fdm-3d-printer/kobra-s1-combo/tpu-printing-guide) and [dryer guide](https://wiki.anycubic.com/fr/fdm-3d-printer/ace-pro/ace-pro-dryerguide). The app flags common flexible or abrasive names as a precaution. Follow the exact material and hardware instructions. Owner overrides do not erase cautions.

Published swatches are scoped to the named products in the source data. Common colours are editable display choices. The screen cannot predict the printed colour. No independently verified Anycubic device preset palette was supplied, so the app copies the exact selected printer hex without mapping it to an estimated device preset.

The two original Workshop Yellow vectors are served directly. Their SHA-256 digests are checked separately from derived shortcut PNGs.

| Asset | SHA-256 |
| --- | --- |
| web/mark.svg | fbf53b1a4ac713a662762c2fddcd8eb38e9235dc4d9d0e9ed869973df9c09985 |
| web/lockup.svg | 747ecf62407fa9d03f2cadcfe6f761a652fe47a8a0a7674b747f62497acae443 |

## Community colours and pre-drying

Add reel → Find a colour in SpoolmanDB searches 7,021 local 1.75 mm entries from 92 brands. The [SpoolmanDB snapshot](https://github.com/Donkie/SpoolmanDB/tree/cda62b99cfb0879a21124ab6219365f3e8677879) carries its MIT notice in web/spooldb.js. Search by product, colour, hex or source ID. Choosing a result fills an editable draft. Check the palette, feed compatibility and notes before saving. The community data supplies no temperature settings.

On Printer, open the thermometer beside each ACE Pro for a chamber estimate and individual slot guidance. Check the label and carrier first. Select the lowest reel rating, rounding down. Choose Unknown if unsure. A partial result means some reels need separate drying. Open Guidance & sources for the reference ranges. Nothing controls the hardware.
