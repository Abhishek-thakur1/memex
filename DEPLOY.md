# Deploy to EC2 Mumbai (about 45 min, once)

Goal: `https://api.yourdomain.com/v1/health` returns `"status":"ok"` from your phone on mobile data.

## 1. Launch the server (AWS console, region **ap-south-1 Mumbai**)

1. EC2 → Launch instance
   - Name `memex-prod`, image **Ubuntu Server 24.04 LTS, 64-bit (x86)**
   - Type **t3.small** (2 GB RAM; fine for thousands of users). The ARM **t4g.small** is a little
     cheaper, but had no capacity in Mumbai when we launched. It also works, with the arm64 image.
   - Key pair: create one, download the `.pem`
   - Storage: 20 GB gp3
   - Security group: allow **SSH 22 from My IP only**, **HTTP 80** and **HTTPS 443** from anywhere
2. EC2 → Elastic IPs → Allocate → Associate with `memex-prod` (so the IP never changes).
3. At your domain registrar, add an **A record**: `api` → the Elastic IP. Wait until `nslookup api.yourdomain.com` shows it.

## 2. Prepare the server

```bash
chmod 400 memex.pem
ssh -i memex.pem ubuntu@<ELASTIC_IP>

# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu && exit     # log out and back in so the group applies
ssh -i memex.pem ubuntu@<ELASTIC_IP>

# 2 GB swap so builds never run out of memory
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 3. Get the code on it

The repo is public, so the server can clone over HTTPS with no key:

```bash
git clone https://github.com/Abhishek-thakur1/memex.git && cd memex
```

## 4. Configure and start

```bash
cp .env.example .env
openssl rand -hex 24       # paste as POSTGRES_PASSWORD (hex only: it goes inside a URL)
openssl rand -base64 48    # paste as JWT_SECRET
openssl rand -base64 48    # paste as OTP_PEPPER
nano .env                  # those three, DOMAIN=api.yourdomain.com and the SES settings, see below
docker compose --profile prod up -d --build
docker compose ps                 # all five services "running" / "healthy"
docker compose logs -f caddy      # watch it fetch the HTTPS certificate (about 30 s)
docker compose exec api node dist/seed.js    # adds the 30 starter memes
```

Sign-in codes go out through **Amazon SES** (region ap-south-1). Verify your domain there, ask AWS to
take the account out of the sandbox (until then it only sends to addresses you verified), and create
SMTP credentials for `SMTP_USER` and `SMTP_PASS`. The API won't start while a setting is missing:
`docker compose logs api` says which one. It also runs new database migrations each time it starts.

Postgres only reads `POSTGRES_PASSWORD` the first time it starts, so pick it before that.

Caddy gets and renews the Let's Encrypt certificate by itself. Postgres and Redis are bound to the
server's localhost only, so they are not reachable from the internet.

## 5. Check

```bash
curl https://api.yourdomain.com/v1/health
```

Then open the same URL on your phone with Wi-Fi off. **Brick 0 is done.**

## Updating later

```bash
bash ~/memex/scripts/backup.sh        # first: the new version may change the database
cd ~/memex && git pull && docker compose --profile prod up -d --build
docker compose logs api | tail        # wait for the API to be up: it runs new migrations first
docker compose exec api node dist/seed.js                     # new starter memes, if there are any
docker compose --profile prod up -d --force-recreate caddy    # only if the Caddyfile changed
```

The seed is safe to run any number of times: it only adds memes that aren't there yet, and never
touches anyone's shares, coins or prices.

## Backups

`scripts/backup.sh` saves the database to `~/backups` and keeps the last 7 days. Set it to run daily
at 3:30 AM IST (the server's clock is UTC, so cron says 22:00). Running this again is safe:

```bash
mkdir -p ~/backups
(crontab -l 2>/dev/null | grep -v memex/scripts/backup.sh
 echo '0 22 * * * bash $HOME/memex/scripts/backup.sh >> $HOME/backups/backup.log 2>&1') | crontab -
crontab -l                            # shows the line
bash ~/memex/scripts/backup.sh        # take one now, and before each update
```

Look at `~/backups/backup.log` now and then. These copies are on the same disk as the database, so
they don't survive losing the server: daily copies to S3 arrive in brick 5.

### Restore

Load the backup into a new database first. This changes nothing for users, so it's also how to
check that a backup works:

```bash
cd ~/memex && ls ~/backups
docker compose exec -T postgres createdb -U memex memex_restored
gunzip -c ~/backups/memex-<DATE>.sql.gz | docker compose exec -T postgres psql -U memex -d memex_restored -q -v ON_ERROR_STOP=1 > /dev/null
docker compose exec -T postgres psql -U memex -d memex_restored -c 'select count(*) from users'
```

Only checking? Remove it again: `docker compose exec -T postgres dropdb -U memex memex_restored`

To really go back to it, swap the two. Everything since the backup is gone from the app, but stays in
`memex_old` until you drop it:

```bash
docker compose stop api worker
docker compose exec -T postgres psql -U memex -d postgres -v ON_ERROR_STOP=1 \
  -c 'alter database memex rename to memex_old' -c 'alter database memex_restored rename to memex'
docker compose start api worker
```

## Cost

t3.small ≈ US$16 a month on demand, plus about US$4 for the public IP address and US$2 for storage.
New AWS accounts may get free-tier credits; check the Billing page and set a **budget alert at US$30**.
