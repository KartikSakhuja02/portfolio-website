# Deploy Kartik XP on AWS EC2 with a GoDaddy domain

These steps use one Ubuntu 24.04 EC2 instance, Node.js 24, Caddy for HTTPS, and the instance disk for the admin/guestbook data. The site does not need a database, S3, a load balancer, or Route 53. Do not put passwords, SSH keys, or the production environment file in the deployment archive.

Replace `YOUR_DOMAIN`, `YOUR_PUBLIC_IP`, and the SSH key path in the commands below. Use the commands in the shell named above each block: **PowerShell** on your Windows PC; **Ubuntu shell** after SSH.

## 1. Set a cost alert in AWS

In AWS **Billing and Cost Management → Budgets → Create budget**, select the **Zero spend budget** template and your email address. This sends an alert if charges go beyond Free Tier usage. Check whether your new account is on the **Free account plan** or **Paid account plan** in Billing. The Free account plan incurs no charges while active, but ends after six months or when credits run out; AWS says the account then closes unless you upgrade. EC2 Free Tier includes 750 hours of public IPv4 usage per month while eligible. Outside that allowance, both ordinary EC2 public IPv4 and Elastic IP addresses have an hourly price. Check the EC2 launch screen's estimate and your credit balance.

## 2. Launch EC2

In **EC2 → Launch instance**:

1. Choose a nearby Region and keep it the same throughout this guide.
2. Name: `kartik-portfolio`.
3. AMI: **Ubuntu Server 24.04 LTS**, x86_64, marked Free Tier eligible in your console.
4. Instance type: **t3.small** (2 GB RAM), if marked Free Tier eligible in your console. A `t3.micro` can work but has less memory. Check the estimate before launching.
5. Create an RSA key pair, `.pem` format. Download it and keep it private. Never upload it to the site or a Git repository.
6. Network: default VPC/public subnet, auto-assign public IP enabled. Create a security group with inbound **SSH 22 from My IP only**, **HTTP 80 from Anywhere IPv4**, and **HTTPS 443 from Anywhere IPv4**. Do not open port 7500.
7. Storage: 20 GB `gp3` root EBS volume (or the Free Tier eligible amount shown in your console).
8. Launch and wait for both status checks to pass.

## 3. Find its public IP

Skip Elastic IP for now. In **EC2 → Instances → kartik-portfolio → Details**, copy **Public IPv4 address** and use it as `YOUR_PUBLIC_IP` below. This does not create a second IP. An ordinary public IP can change if you **stop and start** the instance (a reboot keeps it); if it changes, update GoDaddy's A record.

If you later want an IP that survives stop/start, you can allocate and associate one Elastic IP. An associated Elastic IP replaces the ordinary public IPv4 address; do not allocate extra unused IPs. Its use is metered under the public IPv4 pricing rules, subject to your Free Tier allowance or credits.

## 4. Point GoDaddy DNS to EC2

At GoDaddy, open the domain's **DNS** page (if the domain uses different nameservers, edit DNS at that provider instead):

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | `YOUR_PUBLIC_IP` |
| CNAME | `www` | `@` |

Edit or remove conflicting website A/AAAA/CNAME records for `@` and `www`. Leave MX, SPF, DKIM, and other email records alone. DNS can take time to update; HTTPS will succeed after the records resolve to your EC2 IP and ports 80/443 are reachable.

## 5. Upload the current local site

For the initial upload to a new instance, package the local `site` folder. The current repository is `KartikSakhuja02/portfolio-website`. Once the instance is running, use [automatic deployments](GITHUB-DEPLOY.md) for subsequent updates. In **PowerShell**:

```powershell
Set-Location 'C:\Users\karti\OneDrive\Documents\Portfolio'
tar --exclude=node_modules --exclude=.env.local --exclude=dev/.data -czf .\kartik-xp-site.tar.gz -C site .
tar -tf .\kartik-xp-site.tar.gz | Select-Object -First 20
scp -i 'C:\PATH\TO\kartik-portfolio.pem' .\kartik-xp-site.tar.gz ubuntu@YOUR_PUBLIC_IP:~/
ssh -i 'C:\PATH\TO\kartik-portfolio.pem' ubuntu@YOUR_PUBLIC_IP
```

If Windows SSH rejects the key's permissions, move the `.pem` into your private `$HOME\.ssh` folder and grant access only to your Windows user.

## 6. Install Node.js 24 and Caddy

In the **Ubuntu shell**:

```bash
sudo apt update
sudo apt install -y curl gpg tar
curl -fsSL https://deb.nodesource.com/setup_24.x -o nodesource_setup.sh
sudo -E bash nodesource_setup.sh
sudo apt install -y nodejs
node --version
npm --version
```

Install Caddy from its official Ubuntu package repository:

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install -y caddy
```

## 7. Extract the site and install dependencies

```bash
mkdir -p ~/kartik-xp/site
tar -xzf ~/kartik-xp-site.tar.gz -C ~/kartik-xp/site
cd ~/kartik-xp/site
npm ci --omit=dev
sudo install -d -m 700 -o ubuntu -g ubuntu /var/lib/kartik-xp
```

The `/var/lib/kartik-xp` directory is outside the web root and holds your editable site settings, guestbook, visitor counts, and link data. Keep it when updating the code.

## 8. Add private production settings

Generate two random strings in the **Ubuntu shell**:

```bash
openssl rand -hex 24
openssl rand -hex 32
```

Copy the first as your `/admin` password and the second as the session secret. Create `/etc/kartik-xp.env` with `sudo nano /etc/kartik-xp.env` and enter:

```text
ADMIN_PASSWORD=PASTE_FIRST_RANDOM_STRING
SESSION_SECRET=PASTE_SECOND_RANDOM_STRING
SITE_DATA_DIR=/var/lib/kartik-xp
PORT=7500
```

Save with **Ctrl+O**, Enter, **Ctrl+X**, then run:

```bash
sudo chown root:root /etc/kartik-xp.env
sudo chmod 600 /etc/kartik-xp.env
```

Keep the admin password in your password manager. The local development password `kartik-dev` is rejected by the production server.

## 9. Run the site continuously with systemd

In the **Ubuntu shell**, create a service:

```bash
sudo tee /etc/systemd/system/kartik-xp.service >/dev/null <<'EOF'
[Unit]
Description=Kartik XP portfolio
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/kartik-xp/site
EnvironmentFile=/etc/kartik-xp.env
ExecStart=/usr/bin/node /home/ubuntu/kartik-xp/site/server.mjs
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now kartik-xp
sudo systemctl status kartik-xp --no-pager
curl -I http://127.0.0.1:7500/studio
curl http://127.0.0.1:7500/api/admin/session
```

The first curl should return HTTP 200; the second should show `"configured":true`. If not, inspect `sudo journalctl -u kartik-xp -n 80 --no-pager`.

## 10. Enable HTTPS for the GoDaddy domain

Replace the default `/etc/caddy/Caddyfile` using `sudo nano /etc/caddy/Caddyfile`:

```caddyfile
YOUR_DOMAIN, www.YOUR_DOMAIN {
    encode zstd gzip
    reverse_proxy 127.0.0.1:7500
    header {
        X-Content-Type-Options nosniff
        Referrer-Policy strict-origin-when-cross-origin
        X-Frame-Options SAMEORIGIN
    }
}
```

Then:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
```

Caddy requests and renews the TLS certificate automatically after DNS points to the server and ports 80 and 443 are reachable. In your browser, open `https://YOUR_DOMAIN/studio`, `https://YOUR_DOMAIN/admin`, and `https://www.YOUR_DOMAIN`.

## 11. Check the live portfolio

- Open the room and enter the laptop; test the lamp, objects, résumé PDF, projects, music preview, and power button.
- Sign in to `/admin` with the password you generated in step 8. Save a small edit, then refresh and confirm it persists.
- Sign the guestbook in another browser; entries need admin approval unless you enable auto approval.
- Test the contact form. Without a Resend account and `RESEND_API_KEY`, `CONTACT_TO`, and `CONTACT_FROM`, it opens the visitor's email app with a prefilled message.
- The notebook is intentionally saved only in each visitor's browser. Hosting does not make its notes public.
- Full Spotify playback still depends on Spotify Premium and the separate Spotify developer app setup in `site/SPOTIFY-SETUP.md`; hosting alone does not extend 30-second previews.

## Updates and backup

For code updates, create a fresh archive in PowerShell, upload it with `scp`, extract it into a **new** site directory on EC2, run `npm ci --omit=dev`, change the systemd service's `WorkingDirectory` and `ExecStart` to that new directory, then `sudo systemctl daemon-reload && sudo systemctl restart kartik-xp`. Keep `/var/lib/kartik-xp` and `/etc/kartik-xp.env` unchanged. Keep the prior site directory until the new version passes the live checks.

Back up persistent data periodically:

```bash
sudo tar -czf /home/ubuntu/kartik-xp-data-backup.tar.gz -C /var/lib/kartik-xp .
sudo chown ubuntu:ubuntu /home/ubuntu/kartik-xp-data-backup.tar.gz
```

Copy the backup off EC2 with `scp`. If the instance or its EBS volume is deleted, the data disappears unless you have a backup. Monitor the AWS Billing dashboard and your budget alerts. The AWS Free account plan is temporary; the site will stop when that plan ends unless you upgrade and pay for continued use.
