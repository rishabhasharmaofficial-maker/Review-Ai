# ReviewAI production deployment — Hostinger VPS

Assumes a fresh Ubuntu 24.04 LTS VPS, one private admin, Node.js 22 LTS (latest patched release), Nginx, and an external MongoDB Atlas database. These steps are not executed by committing this file. Replace examples with your actual domain and server IP. Do not expose production until credential rotation, MFA, TLS and smoke tests are complete.

## 1. Accounts and access

- Purchase the VPS and domain. Enable MFA for Hostinger, GitHub, Atlas and the email provider. Use SSH keys, a non-root sudo operator and a separate unprivileged service account named reviewai.
- Verify SSH key access in a second terminal and keep the provider console available before disabling password/root SSH. Do not disable your only working access path.
- In DNS create an A record for your chosen domain or subdomain pointing to the VPS IPv4. Add AAAA only if IPv6 is configured and tested. Remove conflicting records. Verify DNS before obtaining TLS.
- Install security updates, Nginx, Git, UFW and a supported Node.js 22 installation from a trusted distribution source. Use absolute node/npm paths in the service; verify node -v and npm -v as the service user. Enable unattended security updates and time synchronization.

## 2. Credentials and MongoDB

- Revoke previously shared Groq/Resend keys if exposed, change the exposed Atlas database password, generate a fresh AUTH_SECRET (node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"), and change any exposed account password. Rotating AUTH_SECRET signs everyone out. Never commit or paste secrets into chat.
- Use a dedicated Atlas app database user with readWrite on reviewai only, not project/admin credentials. Allow the VPS actual outbound IPv4 /32 in Atlas; remove obsolete temporary IP entries after confirming access. Never allow all IPs. Confirm the VPS can reach Atlas on TCP 27017 and resolve SRV DNS.
- Keep the existing database unless intentionally migrating. Take a backup before deployment. Do not restore over live data during testing.

## 3. Source and environment

After review/approval of the feature branch, deploy a reviewed commit (merge to main when ready). Clone privately with a read-only deploy key if required. Create /srv/reviewai owned by the unprivileged reviewai service account; build as that user, not root. Run npm ci, npm audit --omit=dev, npm run build. Do not run npm audit fix --force blindly.

Create /srv/reviewai/.env.local privately (chmod 600). Fill all required values, including:

```dotenv
AUTH_URL=https://your-domain.example
AUTH_SECRET=
MONGODB_URI=
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
REVIEWAI_ENABLE_PRODUCTION_ACCESS=true
REVIEWAI_OPEN_REGISTRATION=false
REVIEWAI_AI_DAILY_LIMIT=1000
REVIEWAI_ADMIN_MFA_EMAIL=
REVIEWAI_ADMIN_TOTP_SECRET=
REVIEWAI_ADMIN_MFA_REQUIRED=true
RESEND_API_KEY=
REVIEWAI_EMAIL_FROM=
REVIEWAI_ADMIN_NOTIFICATION_EMAIL=
REVIEWAI_SUPPORT_EMAIL=
REVIEWAI_RECOVERY_DEBUG=false
```

Follow README admin authenticator setup before first production login. Store secrets securely and separately from backups/source. If using a reverse proxy, forward the exact domain and scheme. Set AUTH_TRUST_HOST=true only if required by Auth.js behind your controlled proxy; never trust arbitrary client-supplied forwarding headers.

## 4. Firewall and automatic restart

Allow SSH (preferably restricted to a trusted IP where practical) and TCP 80/443 in both Hostinger network firewall and UFW. Verify current SSH port and access before enabling rules. Example for SSH on port 22:

```sh
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Do not expose port 3000 or a database port publicly. Use this example systemd unit at /etc/systemd/system/reviewai.service (adjust /usr/bin/npm to your verified absolute path):

```ini
[Unit]
Description=ReviewAI Next.js
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=reviewai
Group=reviewai
WorkingDirectory=/srv/reviewai
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm run start -- --hostname 127.0.0.1 --port 3000
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
UMask=0077

[Install]
WantedBy=multi-user.target
```

Run sudo systemctl daemon-reload, sudo systemctl enable --now reviewai, sudo systemctl status reviewai. Inspect sudo journalctl -u reviewai -n 100 --no-pager locally, redact secrets before sharing. Verify curl -I http://127.0.0.1:3000. Verify automatic restart after a controlled reboot.

## 5. Domain and TLS

Add a site in /etc/nginx/sites-available/reviewai and enable it with a symlink in sites-enabled. Replace your-domain.example with the actual domain; avoid duplicate server blocks. Configure Nginx to reject unknown Host values using a separate default server (review existing default configs first).

```nginx
server {
    listen 80;
    server_name your-domain.example;
    client_max_body_size 1m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host your-domain.example;
        proxy_set_header X-Forwarded-Host your-domain.example;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_buffering off;
        proxy_read_timeout 60s;
    }
}
```

Run sudo nginx -t before reloading. Install Certbot using the current official Ubuntu/Nginx instructions (https://certbot.eff.org/). Issue certificate with sudo certbot --nginx -d your-domain.example, enable HTTP-to-HTTPS redirect, then sudo certbot renew --dry-run. Check automated renewal and HTTPS before opening access. Set HSTS only after HTTPS works reliably. Test from a different device; confirm port 3000 is not reachable externally. Keep Nginx/Node/OS patched and enable suitable rate limiting/abuse monitoring.

## 6. Resend

In https://resend.com/domains verify a sending domain or subdomain you own. Add the exact DNS records shown by Resend (do not overwrite unrelated mail records); wait for verification. Create a send-only API key scoped to the verified domain if supported. Set REVIEWAI_EMAIL_FROM to a verified sender address, AUTH_URL to the public HTTPS origin, and restart the service. Test delivery to a registered business email other than the Resend account. Disable click tracking for recovery messages. Configure SPF/DKIM and an appropriate DMARC policy. Test admin notification email separately. The testing sender onboarding@resend.dev is not a public launch solution.

## 7. Backups

VPS snapshots are not backups of external Atlas data. Enable scheduled Atlas backups if your tier/account supports them. Otherwise schedule daily encrypted logical backups using official MongoDB Database Tools (mongodump/mongorestore). For a small pilot use a dedicated read-only backup user and a private mode-0600 configuration file, not a URI with credentials on the command line. A database-specific logical dump taken while writes continue may be inconsistent; arrange a quiet window/pause writes or use supported consistent snapshots. Copy encrypted archives off the VPS to access-controlled storage, retain at least 7 daily and 4 weekly copies as a starting policy, monitor failed jobs, and test restores to an isolated database. Back up deployment configuration and secrets separately with encryption and restricted access. Verify the backup schedule and a restore before accepting paying customers.

References: https://www.mongodb.com/docs/atlas/backup-restore-cluster/ and https://www.mongodb.com/docs/atlas/security/ip-access-list/.

## 8. Launch gate

Test valid and invalid admin OTP, reused OTP rejection, normal business login, old admin session invalidation, password recovery with verified mail, new business approval, owner isolation, zero-credit behavior, AI charge and direct Google link, QR scans from a phone, social links, TLS, and backup restore. Keep signup closed until ready. Verify all exposed credentials were revoked. Review privacy/terms, email verification, abuse protection, dependency updates, and provider spending limits before a wider public launch. No setup here constitutes a full penetration test.

Updates: test the new commit and build before switching production; take backups and retain the previous tested release for rollback. Restart with sudo systemctl restart reviewai only after a successful build. Never run a development server for public traffic.

Before public launch, populate and test the public support mailbox, review the draft /legal policies with the actual operator details, and test the manual account deletion runbook in README.md using a disposable test account. Confirm retention and privacy processes and commercial purchase/refund terms before accepting payments.
