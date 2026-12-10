<?php
/* ==========================================================================
   GAMEHUB - ALTERNATIVE LOGIN OPTIONS (auth/oauth.php)
   --------------------------------------------------------------------------
   Reached from: the 4 buttons in login/login.html
                 auth/oauth.php?provider=google|microsoft|github|discord

   ==========================================================================
   !!!  IMPORTANT - THIS IS A SIMULATION  !!!
   --------------------------------------------------------------------------
   You asked for the four buttons to be BUILT now and made REAL later.
   Real Google / Microsoft / GitHub / Discord login needs a "client id" and
   "client secret" that only YOU can create by registering an app on each
   provider's developer website. So right now this file fakes the middle part
   of the handshake:

       you click the button
         -> we show a "simulated consent" screen asking for the email you
            WOULD use with that provider
         -> we look up / create the account exactly like real OAuth does
         -> we start the normal session
         -> you land on the homepage, logged in

   NOTHING about the account handling is fake: the row really goes into the
   `users` table with provider = 'google' (etc.) and password_hash = NULL,
   which is precisely what a real OAuth sign-in produces.

   >>> The block marked  ==== REAL OAUTH GOES HERE ====  is where you later
       paste the real provider redirect. Everything after it stays unchanged.
   ========================================================================== */

// -- 1. SESSION + HELPERS --------------------------------------------------
session_start();
require __DIR__ . '/../database/config.php';


/* ==========================================================================
   2. WHICH PROVIDERS ARE OFFERED
   An associative array (not just a list) so we control the display name,
   the icon and the colour per provider. Unknown values in the URL simply
   bounce back to the login page - that stops anyone poking at the file.
   ========================================================================== */

$providers = [
    'google' => [
        'label' => 'Google',
        'icon'  => 'bi-google',
        'color' => '#ea4335',
    ],
    'microsoft' => [
        'label' => 'Microsoft',
        'icon'  => 'bi-microsoft',
        'color' => '#00a4ef',
    ],
    'github' => [
        'label' => 'GitHub',
        'icon'  => 'bi-github',
        'color' => '#f0f6fc',
    ],
    'discord' => [
        'label' => 'Discord',
        'icon'  => 'bi-discord',
        'color' => '#5865f2',
    ],
];

$provider = strtolower(trim((string) ($_REQUEST['provider'] ?? '')));

if (!isset($providers[$provider])) {
    fail_login('unknown_provider');      // back to login.html?error=unknown_provider
}

$p = $providers[$provider];


/* ==========================================================================
   3. IF THEY JUST SUBMITTED THE CONSENT FORM -> DO THE LOGIN
   ========================================================================== */

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $socialEmail = trim((string) ($_POST['provider_email'] ?? ''));

    // Same shape check as a normal login.
    if ($socialEmail === '' || filter_var($socialEmail, FILTER_VALIDATE_EMAIL) === false) {
        fail_login('invalid_email');
    }

    try {
        $pdo = db();

        /* ==================================================================
           3a. FIND THE EXISTING SOCIAL ACCOUNT
           Real OAuth works like this too: "have we ever seen this identity
           from this provider?" - matched on provider + provider id, NOT on
           the password (social accounts have no password).
           ================================================================== */

        $stmt = $pdo->prepare(
            'SELECT * FROM `users`
              WHERE `provider` = :provider AND `provider_id` = :pid
              LIMIT 1'
        );
        $stmt->execute([
            ':provider' => $provider,
            ':pid'      => $socialEmail,
        ]);

        $user = $stmt->fetch();

        /* ==================================================================
           3b. FIRST TIME? CREATE THE ACCOUNT (this is the "sign up" part)
           password_hash stays NULL because this person never chose a
           password for GameHub - their identity comes from the provider.
           ================================================================== */

        if ($user === false) {

            // Guard: what if the same email already exists as a LOCAL account
            // (they once signed up with the form)? Then we must not insert a
            // second row - `email` is UNIQUE. We point them at the normal
            // login instead, which is the safe, honest answer.
            $check = $pdo->prepare('SELECT `id` FROM `users` WHERE `email` = :email LIMIT 1');
            $check->execute([':email' => $socialEmail]);

            if ($check->fetch() !== false) {
                fail_login('email_taken_local');
            }

            // Build a display name from the part before the "@".
            // "ada.lovelace@gmail.com" -> "ada.lovelace"
            $derived = substr($socialEmail, 0, (int) strpos($socialEmail, '@'));
            $derived = preg_replace('/[^a-zA-Z0-9._-]/', '', $derived) ?: 'gamer';

            $insert = $pdo->prepare(
                'INSERT INTO `users` (`username`, `email`, `password_hash`, `provider`, `provider_id`)
                 VALUES (:username, :email, NULL, :provider, :pid)'
            );
            $insert->execute([
                ':username' => $derived,
                ':email'    => $socialEmail,
                ':provider' => $provider,
                ':pid'      => $socialEmail,
            ]);

            $userId   = (int) $pdo->lastInsertId();
            $username = $derived;
            $newUser  = true;

        } else {
            // Returning social user - just pick up their details.
            $userId   = (int) $user['id'];
            $username = $user['username'];
            $newUser  = false;
        }

        /* ==================================================================
           3c. START THE SESSION - identical to a normal login from here on
           ================================================================== */

        $_SESSION['user_id']  = $userId;
        $_SESSION['username'] = $username;
        $_SESSION['email']    = $socialEmail;
        $_SESSION['provider'] = $provider;

        session_regenerate_id(true);   // anti session-fixation

        // new=1 only when the account was created by this click, so the
        // homepage toast can say "Account created" vs "Welcome back".
        redirect(
            '../gamehub/gamehub.html?welcome=1' . ($newUser ? '&new=1' : '')
        );

    } catch (PDOException $e) {
        if ((string) $e->getCode() === '1062') {
            fail_login('email_taken');
        }
        fail_login('db_error');
    }
}


/* ==========================================================================
   4. OTHERWISE SHOW THE SIMULATED CONSENT SCREEN (GET)
   This is the page you see right after clicking one of the four buttons.
   ========================================================================== */

$errorMessage = '';
if (!empty($_GET['error'])) {
    // Show a readable sentence for the code we sent back from a POST round-trip.
    $messages = [
        'invalid_email'        => 'Please enter a valid email address.',
        'email_taken_local'    => 'That email already has a GameHub account made with the sign-up form. Please log in with your password instead.',
        'email_taken'          => 'That account could not be created because the email is already in use.',
        'db_error'             => 'A database problem stopped the sign-in. Check that MySQL is running.',
        'unknown_provider'     => 'That sign-in provider is not supported.',
    ];
    $errorMessage = $messages[$_GET['error']] ?? 'Something went wrong, please try again.';
}

// Where the form posts back to: this same script, keeping the provider.
$formAction = 'oauth.php?provider=' . urlencode($provider);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GameHub - Sign in with <?= htmlspecialchars($p['label']) ?></title>

    <!-- Same CDNs as every other GameHub page -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">

    <style>
        /* The sign-in popup reuses the GameHub look, tinted with the
           provider's own colour so it feels like that brand. */
        * { margin:0; padding:0; box-sizing:border-box; }
        :root { --brand: <?= htmlspecialchars($p['color']) ?>; }

        body {
            font-family:"Rubik",sans-serif;
            background:#0a1410;
            color:#f2fff7;
            min-height:100vh;
            display:flex;
            align-items:center;
            justify-content:center;
            padding:30px 15px;
        }

        .oauth-card {
            position:relative;
            width:100%;
            max-width:470px;
            padding:42px 38px;
            background:linear-gradient(160deg,rgba(18,48,36,.96),rgba(10,28,21,.96));
            border:1px solid rgba(74,222,128,.22);
            border-radius:24px;
            box-shadow:0 25px 60px rgba(0,0,0,.5);
        }

        .close-popup {
            position:absolute; top:18px; right:18px;
            width:36px; height:36px;
            display:flex; align-items:center; justify-content:center;
            background:rgba(255,255,255,.06);
            border:1px solid rgba(255,255,255,.12);
            border-radius:50%;
            color:#a3c4b4; font-size:15px;
            text-decoration:none;
            transition:.3s;
        }
        .close-popup:hover { background:rgba(74,222,128,.15); border-color:#4ade80; color:#4ade80; transform:rotate(90deg); }

        .brand-row {
            display:flex; align-items:center; gap:12px;
            margin-bottom:22px;
        }
        .brand-badge {
            width:46px; height:46px;
            display:flex; align-items:center; justify-content:center;
            background:color-mix(in srgb, var(--brand) 18%, transparent);
            border:1px solid color-mix(in srgb, var(--brand) 45%, transparent);
            border-radius:13px;
            color:var(--brand);
            font-size:22px;
        }
        .brand-name { font-size:16px; font-weight:600; }

        .tag {
            color:#4ade80; font-size:11px; font-weight:700;
            letter-spacing:2px; text-transform:uppercase;
        }

        h1 { font-size:26px; font-weight:700; margin:12px 0; line-height:1.2; }
        h1 span { color:var(--brand); }

        .lead { color:#a3c4b4; font-size:14px; line-height:1.7; margin-bottom:20px; }

        .notice {
            padding:13px 15px;
            margin-bottom:22px;
            background:rgba(163,230,53,.08);
            border:1px solid rgba(163,230,53,.3);
            border-radius:11px;
            color:#d9f99d;
            font-size:12.5px;
            line-height:1.6;
        }
        .notice i { color:#a3e635; margin-right:6px; }

        .error-box {
            padding:12px 15px;
            margin-bottom:20px;
            background:rgba(251,113,133,.1);
            border:1px solid rgba(251,113,133,.35);
            border-radius:11px;
            color:#fda4af;
            font-size:13px;
        }

        label {
            display:block; margin-bottom:9px;
            color:#fff; font-size:13px; font-weight:500;
        }

        input[type="email"] {
            width:100%;
            padding:13px 15px;
            background:#0a1c15;
            border:1px solid rgba(255,255,255,.12);
            border-radius:10px;
            color:#fff; font-size:13px;
            outline:none;
            transition:.3s;
        }
        input[type="email"]::placeholder { color:#6f9482; }
        input[type="email"]:focus {
            border-color:var(--brand);
            box-shadow:0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
        }

        .submit-btn {
            display:flex; align-items:center; justify-content:center; gap:10px;
            width:100%;
            margin-top:22px;
            padding:15px;
            background:var(--brand);
            border:none; border-radius:10px;
            color:#0a1410;
            font-size:14px; font-weight:700;
            cursor:pointer;
            transition:.3s;
        }
        .submit-btn:hover { transform:translateY(-3px); box-shadow:0 8px 20px color-mix(in srgb, var(--brand) 45%, transparent); }

        .back-link {
            display:block;
            margin-top:24px;
            padding-top:20px;
            border-top:1px solid rgba(255,255,255,.08);
            text-align:center;
            color:#a3c4b4; font-size:13px;
        }
        .back-link a { color:#4ade80; font-weight:600; text-decoration:none; }
        .back-link a:hover { color:#a3e635; }
    </style>
</head>
<body>

<div class="oauth-card">

    <!-- Close = go back to the normal login page -->
    <a class="close-popup" href="../login/login.html" aria-label="Close">
        <i class="bi bi-x-lg"></i>
    </a>

    <div class="brand-row">
        <div class="brand-badge"><i class="bi <?= htmlspecialchars($p['icon']) ?>"></i></div>
        <div class="brand-name">Sign in with <?= htmlspecialchars($p['label']) ?></div>
    </div>

    <span class="tag">GameHub account</span>
    <h1>CONTINUE WITH <span><?= strtoupper(htmlspecialchars($p['label'])) ?></span></h1>

    <p class="lead">
        GameHub now needs to know which <?= htmlspecialchars($p['label']) ?>
        account to connect. Enter the email you would use for it.
    </p>

    <!-- ===== SIMULATION EXPLANATION ===== -->
    <div class="notice">
        <i class="bi bi-info-circle"></i>
        <strong>Simulated sign-in.</strong> No real <?= htmlspecialchars($p['label']) ?>
        account is contacted. Whatever you enter below is used to create or find
        your GameHub account, exactly like the real thing will once the API keys
        are added (see <code>auth/oauth.php</code>).
    </div>

    <?php if ($errorMessage !== ''): ?>
        <div class="error-box"><i class="bi bi-exclamation-triangle"></i> <?= htmlspecialchars($errorMessage) ?></div>
    <?php endif; ?>

    <form action="<?= htmlspecialchars($formAction) ?>" method="post">

        <label for="providerEmail"><?= htmlspecialchars($p['label']) ?> email</label>
        <input
            type="email"
            id="providerEmail"
            name="provider_email"
            placeholder="you@example.com"
            required
            autocomplete="email"
        >

        <button type="submit" class="submit-btn">
            <i class="bi <?= htmlspecialchars($p['icon']) ?>"></i>
            Continue with <?= htmlspecialchars($p['label']) ?>
        </button>

    </form>

    <!-- Back to the regular email + password login -->
    <span class="back-link">
        Prefer your password? <a href="../login/login.html">Back to login</a>
    </span>

</div>

</body>
</html>
