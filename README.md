# FixNest - Home Services Booking Website

Static website (HTML, CSS, JavaScript). No build step.

## Files
- `index.html`: main site (services, booking form, join as professional, FAQ, contact)
- `admin.html`: admin dashboard (bookings table, status, commission, CSV export)
- `style.css`, `script.js`: design and logic
- `Dockerfile`: nginx-unprivileged on port 8080 for OpenShift

## Customise first
1. `script.js` top: `CONFIG.phone`, `CONFIG.phoneDisplay`, `CONFIG.sheetUrl`
2. `admin.html`: change `ADMIN_PASSWORD`
3. `index.html`: business name, prices, service area, reviews
4. `style.css`: colours in `:root`

## Run locally
Open `index.html` in a browser, or run `python3 -m http.server 8080` in this folder.

## Deploy on OpenShift Developer Sandbox
1. Push this folder to a GitHub repository.
2. OpenShift web console > Developer view > **+Add** > **Import from Git**.
3. Paste the repo URL. Import strategy: **Dockerfile**.
4. Tick **Create route**, target port **8080**. Click **Create**.
5. Open the route link from the Topology view.

Or with the CLI:
```
oc login --token=<token> --server=<server>
oc new-app https://github.com/<you>/<repo>.git --strategy=docker --name=fixnest
oc expose svc/fixnest
oc get route fixnest
```

## Important notes
- The admin page uses a basic password and browser storage. It is fine for starting out, but your Google Sheet (see `script.js`) is the real record of bookings. Move to a real backend as you grow.
- Photo and ID uploads only record the file name for now. Ask customers or professionals to send photos on WhatsApp, or add a backend later.
