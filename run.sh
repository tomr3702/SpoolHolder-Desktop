export CHROMIUM=$(node --input-type=module -e 'import c from "@sparticuz/chromium";console.log(await c.executablePath())')
python tests/labels.py
