# Deploy to EC2 Mumbai (about 45 min, once)

Goal: `https://api.yourdomain.com/v1/health` returns `"status":"ok"` from your phone on mobile data.

## 1. Launch the server (AWS console, region **ap-south-1 Mumbai**)

1. EC2 → Launch instance
   - Name `memex-prod`, image **Ubuntu Server 24.04 LTS (arm64)**
   - Type **t4g.small** (2 GB RAM; fine for thousands of users)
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

If you make the repo private later, add a read-only **deploy key** instead:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/memex_deploy -N ""
cat ~/.ssh/memex_deploy.pub     # GitHub repo → Settings → Deploy keys → Add (read-only)
printf "Host github.com\n  IdentityFile ~/.ssh/memex_deploy\n" >> ~/.ssh/config
git remote set-url origin git@github.com:Abhishek-thakur1/memex.git
```

## 4. Configure and start

```bash
cp .env.example .env
nano .env        # POSTGRES_PASSWORD=$(openssl rand -base64 24) value, DOMAIN=api.yourdomain.com
                 # plus JWT_SECRET, OTP_PEPPER and the SES settings, see below
docker compose --profile prod up -d --build
docker compose ps                 # all five services "running" / "healthy"
docker compose logs -f caddy      # watch it fetch the HTTPS certificate (about 30 s)
```

Sign-in codes go out through **Amazon SES** (region ap-south-1). Verify your domain there, ask AWS to
take the account out of the sandbox (until then it only sends to addresses you verified), and create
SMTP credentials for `SMTP_USER` and `SMTP_PASS`. The API won't start while a setting is missing:
`docker compose logs api` says which one. It also runs new database migrations each time it starts.

Caddy gets and renews the Let's Encrypt certificate by itself. Postgres and Redis are bound to the
server's localhost only, so they are not reachable from the internet.

## 5. Check

```bash
curl https://api.yourdomain.com/v1/health
```

Then open the same URL on your phone with Wi-Fi off. **Brick 0 is done.**

## Updating later

```bash
cd memex && git pull && docker compose --profile prod up -d --build
```

## Backups (set up before the closed test)

Daily `pg_dump` to S3 with 14-day retention arrives in brick 5. Until then there is no user data to lose.

## Cost

t4g.small ≈ US$12–15 a month on demand, plus a few cents for the Elastic IP while attached.
New AWS accounts may get free-tier credits; check the Billing page and set a **budget alert at US$20**.
