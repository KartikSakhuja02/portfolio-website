# Automatic updates from GitHub

The production site at `ksakhuja.in` runs on the existing EC2 instance. The instance checks [Kartik's portfolio repository](https://github.com/KartikSakhuja02/portfolio-website) every minute and deploys a new `main` commit. This uses outbound HTTPS from the instance. The EC2 security group can keep SSH port 22 limited to your own IP; no GitHub secret or extra AWS service is needed.

## Daily use

From PowerShell in this folder:

```powershell
git add .
git commit -m "Describe the change"
git push origin main
```

Wait roughly one minute, then refresh `https://ksakhuja.in`. Hard refresh with **Ctrl+Shift+R** if the browser still has cached assets. The `origin` remote is your new repository. The original template is retained as the `template` remote for attribution, not deployment.

Pushing another branch does not deploy it. Merge it to `main` when it is ready.

## How the server updates

`deploy/watch-github.sh` fetches the newest `main` commit, packs its `site/` folder, and runs `deploy/ec2-release.sh`. A release gets its own directory under `/home/ubuntu/kartik-xp/releases/`. The script installs the production dependency, switches the existing `/home/ubuntu/kartik-xp/site` symlink, restarts `kartik-xp`, and checks the local HTTP API. If the health check fails, it restores the previous release.

The admin password and session secret stay in `/etc/kartik-xp.env`. Admin changes, guestbook entries and counters stay in `/var/lib/kartik-xp`. Neither location is part of the Git repository or release directory.

## Check deployment status

On the EC2 instance:

```bash
systemctl status kartik-xp-github.timer --no-pager
journalctl -u kartik-xp-github.service -n 50 --no-pager
readlink -f /home/ubuntu/kartik-xp/site
systemctl status kartik-xp --no-pager
```

If a push does not appear, check that `git push origin main` succeeded, the new commit is visible on GitHub, and the timer log has no fetch or install errors. The repository must remain public for an unauthenticated server pull. If you later make it private, configure a read-only GitHub deploy key on the instance before the next push.

## One-time timer setup on EC2

These commands use the existing `ubuntu` service account and preserve the current `/home/ubuntu/kartik-xp/site` directory as the first rollback release. They are needed only when moving a new EC2 instance from manual SCP deployment to GitHub deployment. Upload `deploy/watch-github.sh` to `/home/ubuntu/kartik-xp/watch-github.sh`, then on EC2:

```bash
sudo tee /etc/systemd/system/kartik-xp-github.service >/dev/null <<'EOF'
[Unit]
Description=Check Kartik portfolio GitHub for updates
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=ubuntu
Group=ubuntu
ExecStart=/usr/bin/bash /home/ubuntu/kartik-xp/watch-github.sh
EOF

sudo tee /etc/systemd/system/kartik-xp-github.timer >/dev/null <<'EOF'
[Unit]
Description=Deploy new Kartik portfolio commits

[Timer]
OnBootSec=30s
OnUnitActiveSec=60s
Unit=kartik-xp-github.service

[Install]
WantedBy=timers.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now kartik-xp-github.timer
sudo systemctl start kartik-xp-github.service
```

Avoid committing `.env` files, admin passwords, SSH keys, local data, raw resume folders or deployment archives. The repository's `.gitignore` excludes the common local copies.
