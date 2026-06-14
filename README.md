# Ledgerly debtor-letter tracker

Ledgerly is a React application for reviewing overdue Xero accounts, preparing debtor letters, and tracking whether letters have been sent. It includes a Node.js API that stores Xero OAuth and SMTP configuration encrypted on the server instead of in browser storage.

> The current Xero account data and letter sending flow are demonstrative. The admin settings and SMTP connection test are functional; completing the Xero OAuth callback, invoice sync, PDF generation, and real letter delivery are the next backend integration steps.

## Requirements

- Ubuntu 24.04 LTS (or another currently supported Ubuntu LTS release)
- Node.js 22 LTS or newer
- npm
- A reverse proxy such as Nginx with HTTPS

## Local development

```bash
cp .env.example .env
# Replace CONFIG_ENCRYPTION_KEY in .env with a long random value
set -a && source .env && set +a
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` calls to the API on port 3000.

## Production build

```bash
npm install
npm run build
CONFIG_ENCRYPTION_KEY='your-long-random-production-secret' NODE_ENV=production npm start
```

The production server serves the React build and API at <http://localhost:3000>.

## Ubuntu LTS installation

1. Install Node.js 22 LTS and Nginx, then copy the repository to `/opt/ledgerly`.
2. Create a restricted service account and install/build the application:

   ```bash
   sudo useradd --system --home /opt/ledgerly --shell /usr/sbin/nologin ledgerly
   cd /opt/ledgerly
   sudo npm install
   sudo npm run build
   sudo chown -R ledgerly:ledgerly /opt/ledgerly/data
   ```

3. Create `/etc/ledgerly.env` owned by root with mode `600`:

   ```ini
   NODE_ENV=production
   PORT=3000
   CONFIG_ENCRYPTION_KEY=replace-with-a-long-random-secret
   CONFIG_FILE=/opt/ledgerly/data/settings.enc.json
   ```

4. Create `/etc/systemd/system/ledgerly.service`:

   ```ini
   [Unit]
   Description=Ledgerly debtor letter tracker
   After=network.target

   [Service]
   Type=simple
   User=ledgerly
   Group=ledgerly
   WorkingDirectory=/opt/ledgerly
   EnvironmentFile=/etc/ledgerly.env
   ExecStart=/usr/bin/npm start
   Restart=on-failure
   PrivateTmp=true
   NoNewPrivileges=true

   [Install]
   WantedBy=multi-user.target
   ```

5. Start Ledgerly:

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now ledgerly
   sudo systemctl status ledgerly
   ```

6. Configure Nginx to proxy HTTPS traffic to `http://127.0.0.1:3000`. Protect the whole application with your company SSO or another authentication layer before exposing it to the internet.

## Admin settings

Open **Admin settings** in the left navigation to configure:

- Xero OAuth client ID, client secret, and redirect URI
- SMTP host, port, TLS mode, credentials, and sender identity
- SMTP connection verification

Sensitive values are encrypted using AES-256-GCM in `CONFIG_FILE`. They are never returned to the React client after saving. Keep `CONFIG_ENCRYPTION_KEY` outside the repository, back it up securely, and do not change it while an encrypted settings file exists.

## Commands

- `npm run dev` — run the React dev server and API together
- `npm run build` — create the production React bundle
- `npm start` — serve the production bundle and API
- `npm run check` — build the frontend and syntax-check the API
