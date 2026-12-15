# How to run PlugMe (test it yourself)

You need **3 things running**: MongoDB (the database), the backend (the API), and the frontend (the website).
Open **3 terminal windows** so all three run at the same time.

---

## 1. MongoDB (the database)

Your `.env` says `mongodb://127.0.0.1:27017/plugme`, so you need MongoDB running **on your own PC**.

**Option A — installed MongoDB (Community Server):**
1. Press `Win + R`, type `services.msc`, press Enter.
2. Find **MongoDB Server**, right-click → **Start**.
3. Done — terminal 1 is not even needed if it runs as a service.

**Option B — run it from a terminal (if you installed it but no service):**
```bash
"C:\Program Files\MongoDB\Server\<version>\bin\mongod.exe" --dbpath "C:\data\db"
```
Keep that window open — closing it stops the database.

**No MongoDB installed?** Easiest free option: MongoDB Atlas (cloud).
1. Create a free account at mongodb.com/atlas → free cluster.
2. Database → Connect → copy the connection string.
3. In `backend/.env` replace the `MONGODB_URI=...` line with it.

---

## 2. Backend (the API) — Terminal 1

```bash
cd c:\Users\ASUS2024\projects\plugme\backend
npm run dev
```

You should see:
```
Database Connected: 127.0.0.1 / plugme
Server is running on port 5000
```

If it says `Missing in .env: ...` — a key is missing from `backend/.env`.
If it says connection failed — MongoDB is not running (go back to step 1).

**The login codes:** there is no SMS provider yet, so every code the app sends is
**printed in this terminal window**, like:
```
[PlugMe] Code for 08012345678: 429174
```
The website also shows it on screen as a yellow "Demo code" box (only while testing).

---

## 3. Frontend (the website) — Terminal 2

```bash
cd c:\Users\ASUS2024\projects\plugme\frontend
npm run dev
```

Open the address it prints (usually **http://localhost:5173**).

---

## Test script (what to click, in order)

1. **First visit** → the state popup opens and can't be closed. Pick a state (e.g. Lagos) → Continue.
2. Home shows the 7 tabs (Marketplace, Hostel, Food, Events, Jobs, Services, Transport). Empty at first — normal.
3. Tap the **state name top-right** → change it. Tap the **switch** next to it → OFF shows all of Nigeria, ON filters to your state.
4. Tap **My profile** (bottom bar) → **Sign up**: name, phone, state, department, level → Send code.
   - Read the code from the **backend terminal** (or the yellow box) → Verify → you're logged in.
5. On your profile: **Change details** → edit bio etc. → Save.
6. **Add another number** → type a DIFFERENT number → Send code (the code goes to that number — in demo mode it's shown on screen) → Verify.
7. **Category profiles** → pick Individual or Business (business needs open/close times) → create.
8. Tap the floating **+** → choose a tab → category, title, price → add 1–5 photos → Post.
9. Home reloads with your card: your photo/name, first 3 items, **View all** if more.
10. Tap the seller name or **Contact** → the seller page shows everything + WhatsApp numbers.

## Handy checks

- Backend alive? Open http://localhost:5000 — should say "PlugMe API is running".
- States and tabs? Open http://localhost:5000/api/meta
- Forgot your login? Clear the site data in the browser (localStorage `plugme_token`), or just Log out on the profile page.

## Notes

- Photos need the Cloudinary keys in `backend/.env` (already there). Uploads go to your Cloudinary "plugme" folder.
- Rate limits are on: 5 codes per phone per 15 min, 30 posts per creator per hour — that's deliberate, not a bug.