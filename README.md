# Scrap That — Standalone Browser Test

This folder is a browser-only test harness for the Scrap That phone app.

## Run it

The simplest option is to open `index.html` in Chrome or Edge.

If your browser blocks local scripts in `file://` mode, use a tiny local server from this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## What is simulated

- Customer / employee / manager / boss roles
- Mechanic pricing toggle
- Material stock and prices
- Out-of-stock notifications
- Basket and reorder flow
- Order placement
- Order lifecycle: placed → accepted → en route → delivered → paid
- Payment collected in person
- Employee availability
- Stock updates and low-stock levels
- Restock requests / receiving
- Boss pricing and delivery rules
- Notifications, receipts, statistics and audit log
- Local browser persistence via localStorage

## What is not simulated

This does not connect to FiveM, sd-phone, QBCore, ESX, ACE permissions, player identifiers, real GPS/waypoints, or the live server database.

The original FiveM resource is copied separately and is not changed by this test version.
