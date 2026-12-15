# PlugMe — Defense Guide (what every part of the code does)

Written for: you, defending this school project to a lecturer.
Every file is explained in plain words, line by line where it matters.

---

## 0. The big picture (say this first)

PlugMe is a **campus marketplace for Nigeria**. A visitor opens the site, picks their **state**,
and sees 7 tabs (Marketplace, Hostel, Food, Events, Jobs, Services, Transport) full of listings.
Anyone can browse without an account. To **post**, you sign up with your **phone number** —
a 6-digit code proves the phone is yours (no password anywhere). Sellers can add extra
verified WhatsApp numbers and "category profiles" (Individual or Business cards).

Three pieces:
| Piece | Folder | Technology | Job |
|---|---|---|---|
| Database | — | MongoDB | Stores users, listings, login codes |
| Backend (API) | `backend/` | Node.js + Express + Mongoose | Rules, validation, security, talks to the database |
| Frontend (website) | `frontend/` | React + Vite | What the user sees and taps |

The frontend never touches the database. It only sends HTTP requests to the backend API,
and the backend decides what is allowed.

---

## 1. Backend — the starting point

### `backend/server.js` — assembles the whole app

- `import "dotenv/config"` — FIRST line on purpose. It reads `backend/.env` into
  `process.env` before anything else needs those values.
- `import express from "express"` — the web framework. `express()` creates the app object.
- `helmet()` — adds security HTTP headers automatically (anti-clickjacking etc.).
- `allowedOrigins` — splits the `CLIENT_URL` env value on commas. `cors({ origin })` then
  lets ONLY your frontend address call the API from a browser. Another website can't.
- `express.json({ limit: "10kb" })` — understands JSON request bodies, and refuses bodies
  over 10 KB (protects memory).
- The middleware after it sets `req.body = req.body || {}` because Express 5 leaves `req.body`
  as `undefined` when there is no body; controllers expect an object.
- `missing` check — if `MONGODB_URI` or `JWT_SECRET` are absent, print which and `process.exit(1)`.
  "Fail fast": better dead at startup than half-working later.
- `connectDB()` — starts connecting to MongoDB (see config/db.js).
- `app.use("/api", apiLimiter)` — every request under /api counts toward a global rate limit.
- The four `app.use("/api/...", route)` lines **mount** the routers: anything starting with
  `/api/user` goes to userRoute, `/api/meta` to metaRoute, `/api/listings` to listingRoute,
  `/api/upload` to uploadRoute.
- `notFound` and `errorHandler` are registered LAST because middleware runs in order; they are
  the safety net for anything that didn't match.
- `app.listen(PORT)` — starts the HTTP server; the callback just prints a confirmation.

### `backend/config/db.js` — the database connection

- `await mongoose.connect(process.env.MONGODB_URI)` — opens the connection; `await` because
  connecting takes time.
- On success prints the host and database name; on failure prints the error and calls
  `process.exit(1)` — the app is useless without a database, so don't run half-dead.

### `backend/config/cloudinary.js` — the image storage

- `cloudinary.config({...})` — tells the Cloudinary SDK which account to use. The three values
  come from `.env` (secret). Cloudinary stores the actual photos; our database only keeps the links.

---

## 2. Backend — data definitions

### `backend/data/states.js` — the list of states

- `export const states = [...]` — the 36 states + FCT. ONE place is the source of truth: the
  popup, the sign-up form and the server-side validation all use this same list, so they can
  never disagree.
- `isValidState(state)` — `typeof state === "string"` first (rejects objects/numbers — that's
  the NoSQL-injection shield), then `states.includes(state)`. Returns true/false.

### `backend/data/options.js` — the 7 tabs

- `SECTIONS` is one object; each key (`marketplace`, `food`...) is a tab with:
  - `label` — the word shown, `icon` — the emoji,
  - `categories` — the exact categories allowed in that tab (the add-post form and the
    validation both read this list).
- `SECTION_KEYS = Object.keys(SECTIONS)` — `["marketplace","hostel",...]`; used to check
  "is this a real tab?" in one call.
- `LEVELS` — the level dropdown values (100…Postgraduate).
- `PROFILE_KINDS = ["individual","business"]` — the two category-profile types.

---

## 3. Backend — the models (database shape)

### `backend/models/User.js` — a creator's account

- `name` — string, required, `trim: true` (strips spaces at the ends), `maxlength: 60`.
- `phone` — required + `unique`: MongoDB itself refuses a second account with the same number.
  Stored in international form `2348012345678`.
- `state`, `department`, `level` — required; `level` has `enum: LEVELS` so any value outside
  the list is rejected by the database itself.
- `avatar` — a Cloudinary link, default `""` (empty = no picture).
- `bio` — optional free text, capped at 160 characters.
- `numbers` — array of EXTRA verified WhatsApp numbers. Only verified numbers get in
  (the controller enforces that).
- `profiles` — an embedded array of category profiles: `kind` (enum individual/business),
  `name`, `image`, and business-only `openTime`, `closeTime`, `days`, `about`.
  "Embedded" means the cards live INSIDE the user document — simpler than a separate table.
- `{ timestamps: true }` — Mongoose adds `createdAt`/`updatedAt` automatically.
- `mongoose.model("User", userSchema)` — turns the shape into a queryable model.

### `backend/models/Otp.js` — a login code

- `phone` — which number the code was sent to.
- `code` — the 6 digits.
- `purpose` — enum `"signup" | "login" | "number"`: one model, three jobs.
- `data` — for signup, the profile the user typed waits HERE until the code is verified.
  We only create the account after the phone is proven.
- `targetPhone` — for the "number" purpose, the extra number being verified.
- `tries` — counts wrong entries; the controller kills the code after 5.
- `expiresAt` — now + 10 minutes.
- `otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })` — a **TTL index**: MongoDB
  automatically deletes documents once `expiresAt` passes. Expired codes clean themselves up.
- `otpSchema.set("timestamps", true)` — adds `createdAt` so the controller can find the
  NEWEST code (`sort({ createdAt: -1 })`).

### `backend/models/Listing.js` — one thing being sold/offered

- `seller` — a reference (`ref: "User"`) to the creator. It stores just the id; `.populate()`
  later swaps it for the name/avatar.
- `section` — enum of the 7 tabs; `category` — must be one of that tab's categories
  (checked in the controller).
- `title` (max 80), `description` (max 500), `price` — `null` means "contact for price",
  `0` means free, otherwise a whole number of naira.
- `images` — array of 1–5 Cloudinary links; the first is the cover.
- `state` — a COPY of the seller's state. Copying means filtering stays fast and a seller
  moving states doesn't rewrite history.
- `listingSchema.index({ section: 1, state: 1, createdAt: -1 })` — a compound index matching
  the home page's exact query ("newest listings of this section in this state"). Without it
  MongoDB would read the whole collection on every page load.

---

## 4. Backend — the helpers

### `backend/utils/validate.js` — the bouncer's checklist

- `isFilled(value)` — true only for a non-empty STRING. Rejects `{"$gt":""}`-style objects
  (NoSQL injection) without even looking further.
- `normalizePhone(phone)` — removes spaces/dashes; the regex
  `^(?:\+?234|0)([789]\d{9})$` accepts `08012345678`, `+2348012345678`, `2348012345678`
  (numbers must start 7/8/9 and have 11 digits), and ALWAYS returns the international form
  `2348012345678`, or `null` if invalid. One canonical form = no duplicates like
  `0801...` vs `234801...` for the same person.
- `parseMoney(value, min, max)` — `Number(value)`; only whole numbers inside the range pass
  (`Number.isInteger`), so `"abc"`, `12.5`, `-5` are rejected.
- `isValidImageUrl(url)` — must be a link from OUR Cloudinary folder. Stops someone pasting
  an arbitrary website link as a "photo".
- `isValidTime(value)` — regex `^([01]\d|2[0-3]):[0-5]\d$` accepts only `00:00`–`23:59`.

### `backend/utils/sms.js` — sending the code

- Builds the local form (`"0" + phone.slice(3)`) for a friendly console message.
- `console.log(...)` — in the school project, the code is PRINTED in the backend terminal.
- `if (process.env.NODE_ENV !== "production") return code` — outside production the code is
  also sent back inside the API reply so the demo works without an SMS provider. In production
  it returns `null` and nothing leaks. **To go live, only this file changes** (Termii, Hubtel,
  Twilio...).

### `backend/middleware/auth.js` — the login gate (`protect`)

- Reads `Authorization: Bearer <token>` from the request headers (`?.` = "if missing, don't crash").
- `jwt.verify(token, process.env.JWT_SECRET)` — checks the token's signature (only OUR server
  could have made it) and expiry. A forged or old token throws → 401.
- `User.findById(decoded.id)` — re-loads the user from the database. The token only says "this
  WAS a user once"; loading the user means a deleted account stops working immediately.
- `req.user = user` — hands the user to the next middleware/controller.
- `optionalAuth` — same idea but NEVER blocks: a bad token just means "treat as visitor".

### `backend/middleware/rateLimit.js` — the throttle

- `makeLimiter({...})` — a factory: builds an express-rate-limit with a window in minutes, a
  limit, and the same `{ message }` error shape the frontend reads.
- `codeLimiter` — 5 codes per 15 minutes **per phone number** (`keyGenerator` returns
  `req.body.phone`). Stops SMS-bombing and code-guessing campaigns.
- `loginLimiter/registerLimiter` — per IP (older, kept for signup abuse).
- `uploadLimiter` — 40 images/hour PER CREATOR (keyed on `req.user.id`, so it must run AFTER
  `protect`).
- `postLimiter` — 30 posts/hour per creator.
- `contactLimiter` — 60 number-reveals per 15 min per IP, so nobody harvests numbers in bulk.
- `apiLimiter` — a generous 1000 requests/15 min, because many students share one campus Wi-Fi IP.

### `backend/middleware/errorHandler.js` — the safety net

- `notFound` — replies JSON `Route not found` instead of Express's default HTML page.
- `errorHandler` — has FOUR parameters, which is how Express knows it's an error handler.
  It answers malformed JSON (400) and oversized bodies (413), logs the real error for us,
  but sends only `"Something went wrong"` to the user — stack traces reveal file paths and
  library versions, which help attackers.

### `backend/middleware/upload.js` — the photo gate

- `multer.memoryStorage()` — keeps the file in RAM for a moment, then hands it to Cloudinary.
  Nothing is written to our server's disk.
- `fileFilter` — only `image/jpeg`, `image/png`, `image/webp` pass; anything else gets a clean error.
- `limits: { fileSize: 5MB }` — nobody can flood the server with giant files.

---

## 5. Backend — the controllers (the actual logic)

### `backend/controller/AuthController.js` — login, profile, numbers, category profiles

Top of file:
- `generateToken(id)` — `jwt.sign({ id }, JWT_SECRET, { expiresIn: "7d" })`: a signed
  "I'm user #id" note, valid 7 days. Signed = unforgeable without the secret.
- `safeUser(user)` — builds the object sent to the frontend: id, name, phone, state,
  department, level, avatar, bio, numbers, profiles. Deliberately a whitelist — anything
  sensitive can never leak by accident.
- `makeCode()` — `nodeCrypto.randomInt(100000, 1000000)` as a string: a true random 6-digit
  code. (`Math.random()` could be predicted — attackers could guess codes.)

`sendCode` (POST /api/user/send-code) — STEP 1 of login:
1. `normalizePhone(phone)` — reject junk numbers immediately.
2. If `purpose === "signup"`: run `parseProfile(body, true)` NOW so mistakes are caught
   before the user waits for a code. The clean values are kept for later.
3. If `purpose === "login"`: the phone must already have an account — one clean message.
4. If `purpose === "number"`: only a logged-in creator (`req.user` set by `protect`), and
   the number must not already be theirs.
5. `Otp.deleteMany({ phone, purpose })` — only ONE code lives per phone+purpose, so an old
   SMS can never work after a new one was sent.
6. Create the Otp with `expiresAt = now + 10 min`, call `sendSmsCode`, reply with the code
   attached only outside production (`devCode`).

`verifyCode` (POST /api/user/verify) — STEP 2:
1. Re-normalize the phone; the code must be exactly 6 digits (`/^\d{6}$/`).
2. Find the newest code for that phone; none → "request a new one".
3. Expired? Delete it and say so.
4. `otp.tries += 1`; more than 5 wrong tries → delete the code. This is what makes guessing
   000000–999999 pointless (1 in a million × 5 tries × 10-minute window).
5. Wrong code → save the +1 try and say "try again".
6. Correct → `otp.deleteOne()` FIRST, so the code can never be reused (one-time).
7. Then branch on purpose:
   - `signup`: create the User from the data that waited in the Otp, return token + user.
   - `login`: find the user, return token + user.
   - `number`: double-check it isn't already there (another device could have added it), push
     it to `req.user.numbers`, save, return the updated profile.

`parseProfile(body, isCreate)` — shared by signup and edit:
- `has(key)` checks what was actually sent. `isCreate` = everything required (signup);
  otherwise only the fields present get copied (edit).
- Each field gets its own check (name length, `isValidState`, `LEVELS.includes`, department
  length, avatar must be "" or OUR Cloudinary link, bio ≤ 160).
- Fields are copied into `data` ONE BY ONE — that's the defense against **mass assignment**
  (an attacker adding e.g. `"profiles"` or any other field to the request body; it would be
  silently ignored).

`getMe` — `protect` already loaded the user; just return `safeUser(req.user)`. No extra query.

`updateMe` — same `parseProfile(body, false)`, then `Object.assign(req.user, data)` and
`save()`. Phone can't be changed here — it IS the account.

`createProfile` — the category-profile cards:
- `kind` must be individual/business; max 5 cards per user.
- Name defaults to the user's own name; image defaults to their avatar.
- Business cards MUST have valid open/close times and close > open (string compare works
  because "09:00" < "18:00" alphabetically = chronologically for zero-padded times).
- `req.user.profiles.push(profile)` + `save()`; return the whole updated user.

`updateProfile` / `deleteProfile` — find the card by `req.params.id` inside the user's own
array (a user can only ever touch THEIR cards, because we search inside `req.user.profiles`),
re-check the same rules, save. Delete uses `filter` to build the list without that card.

### `backend/controller/listingController.js` — browsing and posting

`getListings` (GET /api/listings?section=&state=):
1. `SECTION_KEYS.includes(section)` — unknown tab → clean 400.
2. `isValidState(state)` — a valid state adds the filter; anything else is ignored (a bad
   link still shows a page, not an error).
3. `find(query).sort({ createdAt: -1 }).limit(200)` — newest first, hard cap of 200.
4. `.populate("seller", "name avatar")` — MongoDB swaps each seller id for just name+avatar,
   so one request feeds the whole home page.
5. The grouping loop builds a `Map` keyed by seller id: `{ seller: {id,name,avatar}, items: [] }`.
   A Map keeps insertion order, so sellers appear by their newest item. Listings of deleted
   sellers are skipped.
6. `[...groups.values()]` turns the Map into a plain array for JSON.

`getMyListings` — the logged-in creator's own listings (`req.user._id`).

`getSellerListings` — one seller's everything, optional `?section=` filter, populated seller.

`getSellerContact` — returns ONLY name, phone, numbers. `select("name phone numbers")` makes
sure nothing else from the account can be read, and the route's `contactLimiter` stops bulk
number-collecting.

`createListing` — every check answers "is this value clean and allowed?":
- section is real; category is in THAT tab's list; title present ≤ 80; description ≤ 500.
- `parseMoney` for the price (empty → `null` = "contact for price").
- images: array of 1–5, every link from OUR Cloudinary.
- state: the seller's own state (a copy).
- `countDocuments` cap of 30 live listings per creator (anti-spam).
- `Listing.create({...})` — the seller comes from `req.user._id`, NEVER from the request
  body, so you can't post as someone else.

### `backend/controller/metaController.js`

- Sets `Cache-Control: public, max-age=3600` — this data changes rarely, so browsers may keep
  it for an hour (fewer requests).
- Returns `{ states, sections, levels }` — the frontend fills the popup, tabs and level
  dropdown from this ONE call.

### `backend/controller/uploadController.js`

- `upload_stream` gets the file as a Buffer in memory and calls back; wrapping it in a
  Promise lets us use async/await.
- Options: `folder: "plugme"` (keeps our images together), `resource_type: "image"` (Cloudinary
  itself refuses non-images), and a transformation that shrinks anything wider than 1200px and
  compresses (`quality: "auto"`, `fetch_format: "auto"`) — faster pages, less storage.
- `stream.end(buffer)` pushes the bytes in. Reply: `{ url: result.secure_url }`.

### The routes

- `route/userRoute.js` — order matters: `codeLimiter` runs BEFORE the controller so over-limit
  requests never reach the database. Public: `/send-code`, `/verify`. Everything else has
  `protect` first. `/numbers/send-code` reuses the same `sendCode` controller with purpose
  "number" — one controller, three doors.
- `route/listingRoute.js` — `/mine` and `/seller/...` are written BEFORE any `/:id`-style
  route because Express reads top-to-bottom; `postLimiter` sits between `protect` and the
  controller.
- `route/metaRoute.js` — one GET, public.
- `route/uploadRoute.js` — `protect` → `uploadLimiter` (per creator, so after protect) →
  multer wrapper that turns file errors into clean JSON → `uploadImage`.

---

## 6. Frontend — the shell

### `frontend/src/main.jsx` — where React starts

- `createRoot(...).render(...)` — mounts the React app into `<div id="root">` in index.html.
- `<StrictMode>` — React dev-mode helper that double-renders to expose bugs; harmless.
- `<PlaceProvider>` wraps everything so any component can read the chosen state;
  `<AuthProvider>` inside it so any component can read who is logged in.

### `frontend/src/api.js` — the single phone line to the server

- `axios.create({ baseURL })` — one shared instance; every request is relative
  (`API.get("/meta")` → `http://localhost:5000/api/meta`).
- `import.meta.env.VITE_API_URL || "http://localhost:5000/api"` — a deployed URL comes from
  frontend/.env; locally it falls back to port 5000 (must match backend PORT).
- `API.interceptors.request.use(...)` — runs BEFORE every request: if a token is stored in
  localStorage, attach it as `Authorization: Bearer <token>`. That one interceptor is why
  individual calls never think about login.

### `frontend/src/App.jsx` — the map of pages

- `<BrowserRouter>` + `<Routes>` + `<Route>` — URL → component mapping.
- `<Header/>` and `<PlacePicker/>` sit OUTSIDE `<Routes>`, so they show on every page.
- Routes: `/` → Home, `/profile` → Profile, `/seller/:id` → Seller (`:id` is a variable part
  of the address, read inside the page with `useParams`).

### `frontend/src/index.css` — all styling

- `:root` defines CSS variables (`--bg`, `--brand`, `--header-h`...) — change one value,
  the whole site follows.
- `input, select { font-size: 16px }` — stops iPhones zooming in when a box is tapped.
- `.page` has bottom padding `calc(var(--bottom-h) + env(safe-area-inset-bottom) + 24px)` —
  content never hides behind the fixed bottom bar or the iPhone home indicator.
- `env(safe-area-inset-*)` — the notch/home-bar measurements on modern phones.
- Media queries: under 600px everything is one column and modals slide up as bottom sheets;
  ≥600px modals center and grids go 2 columns; ≥900px 3 columns. **This is the "works on
  phones too" part** — mobile-first, grown upward.

---

## 7. Frontend — shared pieces

### `context/PlaceContext.jsx` — remembering the state

- `KEY = "plugme_place"` — the localStorage key. Visitors have no account, so their choice
  lives in the browser and they pick once per device.
- `readSaved()` — `JSON.parse(localStorage.getItem(KEY))` inside try/catch (corrupted text
  would throw); merged over `EMPTY` so new fields always exist.
- `useState(readSaved)` — passing the FUNCTION means React calls it only once, on first render.
- `useEffect(..., [place])` — every change is written back to localStorage (persistence).
- The second effect: once the states list has loaded, if the saved state is no longer in the
  list, reset. The guard `states.length === 0` stops a failed request from wiping a good choice.
- `filters` — computed, not stored: `state` is used only when the toggle is ON and a state was
  chosen. Rest of the app reads `filters.state` and never worries about toggles.
- `pickerOpen: pickerOpen || !place.chosen` — on the FIRST visit the popup is forced open and
  `firstVisit` blocks closing it. `choose(state)` saves and turns the filter on;
  `browseEverything()` saves "no filter"; `toggleState()` uses the `prev =>` form so it always
  flips the LATEST value.
- `usePlace()` — tiny hook wrapping `useContext`, so components don't import the context object.

### `context/AuthContext.jsx` — remembering the login

- `token` starts from `localStorage.getItem("plugme_token") || ""` — a refresh doesn't log out.
- The effect runs when a token exists: `GET /user/me` asks the server WHO it belongs to.
  401 (old/fake token) → remove it and stay logged out. `loading` is true only while that
  check runs, so the profile page doesn't flash the sign-up form.
- `login(token, user)` — save token, keep user. `logout()` — clear both.
- `setUser` is also exported so pages can refresh the profile after edits.

### `hooks/useMeta.js` — the states/tabs/levels download

- `request` lives OUTSIDE the hook: the first component to need the data starts ONE request,
  every other component reuses the same promise. The list downloads once, not per component.
- On failure `request = null` allows a retry; the error string is what the UI shows.
- Returns `{ states, sections, levels, loading, error }` with `|| []` / `|| {}` fallbacks so
  callers never crash on "not loaded yet".

---

## 8. Frontend — the pages and their pieces

### `components/Header.jsx`

- `<Link to="/">` — React Router link (client-side navigation, no page reload). The logo text
  can be swapped for `<img src="/logo.png">` from the `public` folder.
- `usePlace()` — reads state/toggle; the button shows `"Lagos, Nigeria"` or `"All Nigeria"`.
- Tapping the name → `openPicker()`; tapping the `Switch` → `toggleState()` — the filter goes
  OFF and listings show all of Nigeria. `disabled={!state}` keeps the switch dead until a
  state exists.

### `components/Switch.jsx`

- A real `<input type="checkbox">` underneath (keyboard + screen-reader friendly), visually
  hidden; CSS draws the pill and knob. `:checked + span` changes the color to green.

### `components/PlacePicker.jsx` — the first-visit popup

- `useState(savedState)` + effect on `pickerOpen` — every time it opens, start from the saved state.
- The scroll-lock effect saves `document.body.style.overflow` and RESTORES it in the returned
  cleanup function — that's the React pattern: whatever an effect sets, the cleanup undoes.
- Escape key closes it (except first visit) via add/removeEventListener in one effect.
- `if (!pickerOpen) return null` sits AFTER all hooks — a hook can never come after an early
  return, or the hook order breaks.
- The backdrop `<div>` closes on tap; the inner modal calls `e.stopPropagation()` so taps
  inside don't reach the backdrop. `role="dialog" aria-modal="true"` — accessibility.
- A `<select>` for the state, then **Continue** calls `choose(state)`; "Skip, show me
  everything" calls `browseEverything()`. On first visit there is no × and the backdrop tap
  does nothing.

### `components/TabBar.jsx` — the 7 tabs

- `tabs` prop is `[{key, label, icon}]`; `active` highlights one; `onChange` reports taps.
- `useRef` points at the active button; an effect calls `scrollIntoView({ inline: "center" })`
  so the selected tab is always brought into view on a small screen.
- The bar is `overflow-x: auto` with hidden scrollbars — it swipes sideways on phones.

### `pages/Home.jsx` — the marketplace

- `useSearchParams()` — the tab lives in the URL (`/?tab=food`): refresh keeps it, links are
  shareable. `Object.hasOwn(sections, requested)` makes sure a hand-typed bad tab falls back
  to the first one.
- The listings effect depends on `[active, filters.state, reload]` — it re-runs when the tab
  changes, the state toggle changes, or `reload` bumps (after posting). It builds
  `/listings?section=X&state=Y` (state only when the filter is on), fetches, and stores
  `res.data.groups`. `loading`/`error` states drive what's on screen.
- `where` — a one-line sentence ("Lagos" / "all of Nigeria") so the user always knows what
  they're seeing.
- `groups.map(g => <SellerCard .../>)` — one card per seller. Empty → friendly empty box
  pointing at the + button.
- `<AddButton onClick={...}/>` renders the floating +; `{adding && <AddListing .../>}` mounts
  the sheet only while open. `onClose(true)` (posted) bumps `reload`, so the new listing
  appears without a manual refresh.

### `components/SellerCard.jsx` — one seller's card

- Shows `seller.avatar` (round), `seller.name` (links to `/seller/<id>`), and
  `items.slice(0, 3)` — at most 3 item images in a swipeable row.
- If there are more, a "+N / View all" tile links to the same seller page.
- Price display: `null` → "Contact", `0` → "Free", else `₦` + `toLocaleString()` (thousands
  separators).

### `components/AddButton.jsx` — the floating +

- One `<button className="fab">`. The CSS pins it `position: fixed` above the bottom bar,
  clear of the iPhone home bar with `env(safe-area-inset-bottom)`.

### `components/AddListing.jsx` — the post sheet

- ALL hooks first, THEN the `if (!user)` early return — React requires the same hook order
  every render; a hook after a conditional return breaks that rule.
- Not logged in → a small sheet offering "Go to sign up".
- Step 1 is the 7-tab chooser grid (`Object.entries(sections)`), pre-set to the tab you were
  on. Changing the tab clears the category (categories differ per tab).
- `uploadAll()` — for each chosen file: `FormData` + `append("image", file)` (the name must
  match multer's `upload.single("image")`), POST to `/upload`, collect the returned links.
- `submit()` — validates photo count client-side for speed (the server validates again —
  client checks are UX, server checks are security), posts `/listings` with empty price → null.
  Success → `onClose(true)` so Home reloads.

### `pages/Profile.jsx` — profile / login / sign up

- Three screens in one, decided by state:
  1. `loading` → "Loading..." (while AuthContext checks the saved token).
  2. `!user` → `<AuthFlow/>` (login or sign up).
  3. `user` → the profile.
- Profile card: avatar (or a grey circle with the first letter when there's no photo), name,
  department · level, state, and the signup phone shown locally (`"0" + phone.slice(3)`).
- `openEdit()` copies current values into the edit form — the form starts pre-filled.
- `pickAvatar(file)` uploads immediately and stores the returned link; it's only SAVED when
  "Save" is tapped (so cancelling loses nothing).
- `saveDetails()` — `PUT /user/me` with name/department/level/bio/avatar; the server's answer
  refreshes the whole profile via `setUser`.
- Below: `<NumbersSection/>` and `<ProfilesSection/>`.

### `components/AuthFlow.jsx` — login & sign up with a phone code

- `mode` ("login"/"signup") switches the form; `step` ("form"/"code") switches the step.
- Sign up fields: name, phone, state (from `useMeta`), department, level. Login: phone only.
  No password exists anywhere in this project.
- `sendCode(e)` — `e.preventDefault()` stops the browser's own form submit (page reload).
  POSTs `/user/send-code` with `{ phone, purpose, ...fields }`. On success, stores the returned
  `devCode` (demo only) and moves to the code step. Every error is shown from
  `err.response.data.message` — the shape the whole backend uses.
- `verify(e)` — POSTs `/user/verify { phone, code }`; on success `login(token, user)` stores
  the token and updates the auth context — the profile page re-renders logged in, instantly.
- The code input uses `inputMode="numeric"` (phones show the number pad), `maxLength={6}`,
  `autoComplete="one-time-code"` (iOS/Android can autofill SMS codes), and
  `replace(/\D/g, "")` strips anything that isn't a digit as you type.
- "Change number" walks back to the form.

### `components/NumbersSection.jsx` — extra WhatsApp numbers

- Lists `[user.phone, ...user.numbers]` — signup number first, marked "(signup)".
- "Add another number" opens a two-step form, same pattern as login: send code to the NEW
  number, then verify. The endpoint is `/user/numbers/send-code` + `/user/numbers/verify` —
  both protected, so only the logged-in owner can add numbers, and only VERIFIED numbers
  ever reach the list (the server decides; the UI just reports).
- On success `setUser(res.data.user)` refreshes the profile from the server's answer.

### `components/ProfilesSection.jsx` — individual / business cards

- No cards yet → two big choices. Individual: uses your photo and name. Business: separate
  name, optional photo, open/close times, days, short about.
- The form uploads the photo FIRST (same FormData pattern), then POSTs `/user/profiles`;
  business times are `type="time"` inputs so phones show a proper clock picker.
- Existing cards render in a horizontal swipe row (`slice(0, 5)` — max 5 shown), each a round
  image + name (+ hours for businesses). Beyond 5, a "+N View all" tile appears at the end.

### `pages/Seller.jsx` — "view all" for one seller

- `useParams()` reads the seller id from the address `/seller/:id`.
- The effect loads `GET /listings/seller/:id` (newest first, seller name/avatar included via
  populate) and keeps the first listing's seller as the header.
- "WhatsApp" button: first tap fetches `GET /listings/seller/:id/contact` (name + verified
  numbers only), later taps just show/hide. Numbers appear as `wa.me` links —
  `https://wa.me/2348012345678?text=...` opens WhatsApp with a pre-filled message.
- `rel="noopener noreferrer"` on external links is a browser-safety rule.
- Everything is listed as image cards in a responsive grid (1 column phones → 3 columns wide).

### `components/ContactList.jsx`

- Maps every number to a row: local display form + a green WhatsApp button.
- `encodeURIComponent(...)` makes the pre-filled message URL-safe.

---

## 9. Likely defense questions (and the short answers)

**Why no passwords?** Phone + one-time code. Nothing to remember, nothing to steal or reuse
after a breach. The code dies in 10 minutes and after 5 wrong tries.

**How do you know the phone is really theirs?** They must type the 6 digits we sent to it —
before an account is created, before an extra number joins the list.

**How does the site know who you are on every request?** A signed JWT token in localStorage,
attached automatically by the axios interceptor. The signature can't be forged without our
secret, and it expires in 7 days.

**Why is validation on the server if the frontend already checks it?** Client checks are for
speed and UX; anyone can bypass the browser (curl, Postman). The server checks again, always.

**How do you prevent spam?** Rate limits per phone (codes), per creator (posts, uploads), per
IP (contact reveals), plus the 30-listing cap.

**Why store state on every listing?** So filtering is one fast indexed query, and a seller
moving states doesn't rewrite their old posts.

**What happens to images?** They go straight to Cloudinary; the database stores only links,
and the backend accepts only links from OUR Cloudinary folder.