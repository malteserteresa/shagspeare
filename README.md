# Bard's Barbs

A Shakespearean insult (and compliment) generator for Mum. It's a small Flask app with one big button. It has four kinds of lines: silly generated insults, real quotes, cheeky lines and compliments. Every line can be read aloud and comes with an English explanation and a German translation. It needs no internet connection: the fonts are bundled, and the voice comes from the browser on the phone or tablet showing the page.

## Files
- `app.py`: the API. `GET /api/line?types=gentle,quote,cheeky,compliment`
- `data/words.json`: word columns for the generated insults. A word with `"cheeky": true` only appears in Cheeky mode.
- `data/quotes.json`: real quotes with source, meaning and German translation
- `static/`: the page (HTML, CSS, JS and fonts)
- `tests/`: pytest tests

## Run locally
```bash
pip install -r requirements.txt
python app.py            # http://localhost:8095
pytest -q                # run the tests
```

## Deploy to the Pi
This uses the same setup as local-events. Every pull request runs the tests. Every merge to `main` runs the tests, builds an arm64 image on GitHub (`ghcr.io/malteserteresa/shagspeare:<commit>`) and then deploys it. The Pi's GitHub runner pulls the image and starts it in `/home/deploy/bards-barbs`. A deploy waits for any running backup or image update. If the new version isn't healthy within 2 minutes, it rolls back to the previous image.

One-time setup on the Pi (the runner):
```sh
# As user deploy: GitHub -> shagspeare -> Settings -> Actions -> Runners -> New self-hosted runner
# (Linux, ARM64), into /home/deploy/actions-runner-shagspeare. Then, from your admin account:
sudo ./svc.sh install deploy && sudo ./svc.sh start
```
Then merge to `main`, or re-run the latest CI/CD run. The first deploy creates `/home/deploy/bards-barbs/.env` from `.env.example`.

To open the app, go to `http://cloud.fritz.box:8095` (or the Pi's LAN IP) at home, or use the Pi's Tailscale address. It is not on the Cloudflare tunnel, so it's never public.

| `.env` variable | Meaning |
|---|---|
| `BARBS_PORT` | Host port (default 8095) |
| `BARBS_TAG` | The deployed commit. The deploy writes this. |

To roll back by hand, set `BARBS_TAG` in `.env` to the previous commit and run `docker compose up -d`. The deploy keeps the previous image for this.

## Adding lines
Add entries to `data/quotes.json` or words to `data/words.json`, then run `./deploy.sh` again. The tests check that every entry has all of its fields.

## Ideas for later
- Pressing **Space** or **Enter** gives a new line. A USB arcade button with a keyboard encoder can send that key, so a Pi running Chromium in kiosk mode becomes the physical gadget.
- Read-aloud uses the browser's speech feature. If it ever sounds poor, you could pre-record the quotes with Piper.
