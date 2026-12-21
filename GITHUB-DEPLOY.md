# Automatic updates from GitHub

The production site at `ksakhuja.in` runs on the existing EC2 instance. GitHub sends a signed webhook to `https://ksakhuja.in/hooks/github` after a push to `main`. The webhook wakes the deployment service immediately. The instance also checks [Kartik's portfolio repository](https://github.com/KartikSakhuja02/portfolio-website) every minute as a backup. SSH port 22 can stay limited to your own IP; the webhook uses the existing HTTPS port.

## Daily use

From PowerShell in this folder:

```powershell
git add .
git commit -m "Describe the change"
git push origin main
```

Once the push reaches GitHub, the signed webhook normally starts deployment within seconds. The backup timer catches missed deliveries within about a minute. Refresh `https://ksakhuja.in`; hard refresh with **Ctrl+Shift+R** if the browser still has cached assets. The `origin` remote is your new repository. The original template is retained as the `template` remote for attribution, not deployment.

Pushing another branch does not deploy it. Merge it to `main` when it is ready.

## How the server updates

`/hooks/github` checks GitHub's SHA-256 signature and the repository/branch before writing a local trigger. `deploy/kartik-xp-github.path` watches that trigger and starts the same deployment service used by the backup timer. `deploy/watch-github.sh` fetches the newest `main` commit, packs its `site/` folder, and runs `deploy/ec2-release.sh`. A release gets its own directory under `/home/ubuntu/kartik-xp/releases/`. The script installs the production dependency, switches the existing `/home/ubuntu/kartik-xp/site` symlink, restarts `kartik-xp`, and checks the local HTTP API. If the health check fails, it restores the previous release.

The admin password, session secret and GitHub webhook secret stay in `/etc/kartik-xp.env`. Admin changes, guestbook entries and counters stay in `/var/lib/kartik-xp`. Neither location is part of the Git repository or release directory.

## Check deployment status

On the EC2 instance:

```bash
systemctl status kartik-xp-github.timer --no-pager
systemctl status kartik-xp-github.path --no-pager
journalctl -u kartik-xp-github.service -n 50 --no-pager
readlink -f /home/ubuntu/kartik-xp/site
systemctl status kartik-xp --no-pager
```

If a push does not appear, check that `git push origin main` succeeded, the new commit is visible on GitHub, and the timer log has no fetch or install errors. The repository must remain public for an unauthenticated server pull. If you later make it private, configure a read-only GitHub deploy key on the instance before the next push.

## One-time timer setup on EC2

These commands use the existing `ubuntu` service account and preserve the current `/home/ubuntu/kartik-xp/site` directory as the first rollback release. They are needed only when moving a new EC2 instance from manual SCP deployment to GitHub deployment. From PowerShell, upload the four files in `deploy/` with `scp -i YOUR_KEY deploy/watch-github.sh deploy/kartik-xp-github.service deploy/kartik-xp-github.timer deploy/kartik-xp-github.path ubuntu@YOUR_PUBLIC_IP:~/kartik-xp/`. Then on EC2:

```bash
sudo install -m 644 ~/kartik-xp/kartik-xp-github.service /etc/systemd/system/
sudo install -m 644 ~/kartik-xp/kartik-xp-github.timer /etc/systemd/system/
sudo install -m 644 ~/kartik-xp/kartik-xp-github.path /etc/systemd/system/
touch ~/kartik-xp/deploy-trigger
sudo systemctl daemon-reload
sudo systemctl enable --now kartik-xp-github.timer
sudo systemctl enable --now kartik-xp-github.path
sudo systemctl start kartik-xp-github.service
```

Generate a random 32-byte hex webhook secret, put `GITHUB_WEBHOOK_SECRET=...` and `GITHUB_DEPLOY_TRIGGER=/home/ubuntu/kartik-xp/deploy-trigger` in `/etc/kartik-xp.env`, and restart `kartik-xp`. Add a repository webhook in GitHub **Settings → Webhooks → Add webhook** with payload URL `https://ksakhuja.in/hooks/github`, `application/json`, the exact same secret, and **Just the push event**. Keep SSL verification enabled. GitHub's initial ping should return HTTP 200; a push to `main` should return HTTP 202 and trigger deployment.

Avoid committing `.env` files, admin passwords, SSH keys, local data, raw resume folders or deployment archives. The repository's `.gitignore` excludes the common local copies.
