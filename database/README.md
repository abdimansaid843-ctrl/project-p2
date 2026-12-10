# GameHub — how login & sign-up actually work

This folder holds everything that connects the site to MySQL, plus a plain-English
walkthrough of the whole login flow.

---

## 1. What is in this folder

| File | What it does |
|---|---|
| `config.php` | The **only** file that knows the MySQL credentials. Also contains the small helpers `db()`, `redirect()`, `fail_login()` and `fail_signup()`. |
| `schema.sql` | Creates the `gamehub` database, the `users` table, and seeds a demo account. |
| `setup.php` | A web page that runs `schema.sql` for you with one click. |
| `README.md` | This file. |

And next to it, the code that uses them:

| File | What it does |
|---|---|
| `../auth/register.php` | Validates a sign-up and **inserts** a new account. |
| `../auth/login.php` | Validates a login and **starts the session**. |
| `../auth/logout.php` | Ends the session (the "Log out" button). |
| `../auth/oauth.php` | The 4 alternative buttons — **simulated** Google / Microsoft / GitHub / Discord. |
| `../auth/session.php` | Tiny JSON API: "am I logged in, and as whom?" |
| `../auth/session.js` | Runs in the browser, asks `session.php` and swaps the navbar buttons for **Hi, name → Log out**. |

---

## 2. Set it up (3 steps)

1. Make sure **WAMP is running** (Apache + MySQL both green).
2. Open `http://localhost/<your-folder>/database/setup.php` and press the button.
   *(Or import `database/schema.sql` yourself in MySQL Workbench / phpMyAdmin.)*
3. Go to the login page and sign in with the demo account:

   ```
   email:    demo@gamehub.com
   password: password123
   ```

---

## 3. What happens when you sign up — step by step

```
sign_up.html  ──POST──▶  auth/register.php  ──SQL──▶  users table
```

1. **Browser first.** `sign_up/js/sign_up.js` checks everything without sending
   anything yet: name ≥ 2 letters, valid email, password ≥ 8 characters, the two
   passwords match, terms box ticked. If something is wrong you get an error
   under the field and the request is never sent.
2. **Form submits** to `auth/register.php` (`method="POST"` puts the values in
   the body of the request, not in the URL — so passwords never appear in the
   address bar, browser history or server logs).
3. **Server checks again.** Never trust the browser: the PHP re-runs the same
   rules. Anything wrong → `redirect()` back to the sign-up popup with an
   `?error=code`, and the JavaScript shows the sentence for that code.
4. **Duplicate email?** A `SELECT` looks for the email. If a row comes back →
   error `email_taken`. The `UNIQUE` index in the table is the second line of
   defence: even two people signing up at the exact same moment cannot create
   the same email twice.
5. **Hash the password** with `password_hash($pw, PASSWORD_BCRYPT)`.
   The database stores something like:
   ```
   $2y$10$H5RmeljZ9CDkX7c/KReAJu4jFtcfZaQGgysB3mN77L21nj00enwYG
   ```
   * one-way: you cannot get `password123` back out of that string
   * unique salt per user: two people with the same password get different hashes
   * slow on purpose: guessing passwords becomes expensive
   **The plain-text password is never stored, logged or printed anywhere.**
6. **Insert** with a prepared statement:
   ```php
   $sql = 'INSERT INTO users (username, email, password_hash, provider)
           VALUES (:username, :email, :hash, :provider)';
   $stmt = $pdo->prepare($sql);          // the SQL text ...
   $stmt->execute([...]);                // ... is sent separately from the data
   ```
   That separation is why an email like `o'brien@x.com` (or an attack payload)
   is just harmless text.
7. **Log the new account in immediately** — set `$_SESSION['user_id']` etc.
8. **Redirect** to the homepage with `?welcome=1&new=1`; `session.js` shows a
   little toast: *"Account created — welcome, Demo!"*

---

## 4. What happens when you log in — step by step

```
login.html  ──POST──▶  auth/login.php  ──check hash──▶  $_SESSION  ──▶  navbar
```

1. Client-side validation in `login/js/login.js` (same idea as sign-up).
2. POST to `auth/login.php`.
3. PHP validates, then looks the email up:
   ```php
   $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
   ```
4. **If no row exists** → error `not_found`.
   ⚠️ To avoid telling an attacker which emails exist, the code still runs a
   dummy hash comparison so both "unknown email" and "wrong password" take
   about the same time.
5. **`password_verify($input, $row['password_hash'])`** re-hashes the typed
   password using the salt that is stored inside the hash and compares the
   result in constant time.
   * wrong → error `wrong_password`
   * right → continue
6. **Start the session.** `session_start()` creates a session id, stores it in
   a cookie on your computer, and keeps the real data on the server.
   ```php
   $_SESSION['user_id']    = $row['id'];
   $_SESSION['username']   = $row['username'];
   $_SESSION['email']      = $row['email'];
   $_SESSION['provider']   = $row['provider'];
   ```
   **Only the id, name and email go into the session — never the hash.**
7. Redirect to `../gamehub/gamehub.html?welcome=1`.
8. From now on every page load, `session_start()` reads that cookie back and
   the user is "known".

---

## 5. What happens when you log out

`auth/logout.php`:

```php
session_start();          // load the current session
$_SESSION = [];           // 1. empty the data
session_destroy();        // 2. delete it on the server
setcookie(..., time()-3600);  // 3. expire the cookie in the browser
redirect('../gamehub/gamehub.html?logged_out=1');
```

All three steps matter — destroying only the cookie would leave the session
alive on the server, where an attacker who copied the cookie could still use it.

The **Log out** button itself is not hard-coded in the HTML (the pages are
`.html`, they cannot know who you are). Instead `auth/session.js` is included
in the navbar of every page; it asks `session.php` and, when you are logged in,
replaces *Login / Sign-up* with **Hi, name → Log out**.

---

## 6. The 4 alternative buttons (currently SIMULATED)

`login.html` → `auth/oauth.php?provider=google|microsoft|github|discord`

Because these are simulated, no real Google account is involved. What happens:

1. You click the button → `oauth.php` shows a small "simulated consent" screen
   explaining that this is a demo, and asks for the email you *would* use.
2. On continue, `oauth.php` looks for `WHERE provider = 'google' AND provider_id = <email>`.
3. No row? → it **creates one** (with `password_hash = NULL`, because a social
   account has no local password) — this is exactly how real OAuth sign-up works.
4. It starts the same session as a normal login and redirects you home.

**To make them real later**, replace the simulated block in `oauth.php` marked
`// ==== REAL OAUTH GOES HERE ====` with an OAuth library (e.g.
`league/oauth2-client`) and paste in the client id/secret you get from each
provider's developer console. Nothing else in the flow changes — the session
part is already written.

---

## 7. The `users` table

| Column | Example | Why it exists |
|---|---|---|
| `id` | `3` | Stable primary key, used in `$_SESSION['user_id']`. |
| `username` | `Demo Gamer` | Shown in the navbar. |
| `email` | `demo@gamehub.com` | Login identity, `UNIQUE`. |
| `password_hash` | `$2y$10$H5Rm...` | bcrypt hash, `NULL` for social accounts. |
| `provider` | `local` / `google` / … | Which button created the account. |
| `provider_id` | `demo@google.com` | The provider's own id (simulated: their email). |
| `created_at` | `2026-12-10 14:03` | Filled in by MySQL automatically. |

---

## 8. If something goes wrong

| Symptom | Fix |
|---|---|
| *"Could not connect to the database"* | Start MySQL in WAMP, then re-run `database/setup.php`. |
| *"Access denied for user 'root'"* | Your MySQL password differs from WAMP's default — put it in `DB_PASS` in `config.php`. |
| *"Unknown database 'gamehub'"* | `schema.sql` has not run yet. |
| Login always says *wrong password* | The account may have been created before the table existed — register a fresh account. |
| Buttons do nothing / 404 | The site must be opened through `http://localhost/...`, not by double-clicking the `.html` file (PHP does not run from `file://`). |
