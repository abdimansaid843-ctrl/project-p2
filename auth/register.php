<?php
/* ==========================================================================
   GAMEHUB - SIGN UP (auth/register.php)
   --------------------------------------------------------------------------
   Reached from: sign_up/sign_up.html  (form action="../auth/register.php")

   THE JOB: turn a filled-in sign-up form into a new row in the `users` table,
   then log the visitor in.

   THE FLOW
     1. start the session
     2. read the POSTed values
     3. validate everything AGAIN (server-side - never trust the browser)
     4. make sure the email is not already used
     5. hash the password  (never store plain text!)
     6. INSERT with a prepared statement
     7. put the new user into $_SESSION  (= "log them in")
     8. redirect to the homepage with a welcome flag
   ========================================================================== */

// -- 1. SESSION ------------------------------------------------------------
// Must come before any output. This is what makes "being logged in" possible.
session_start();

// -- helpers: db(), fail_signup(), redirect() ------------------------------
require __DIR__ . '/../database/config.php';


/* ==========================================================================
   2. READ THE INPUT
   trim() removes spaces around the value, which is why " demo@x.com " and
   "demo@x.com" end up as the same email.
   ========================================================================== */

$username = trim((string) ($_POST['name']             ?? ''));
$email    = trim((string) ($_POST['email']            ?? ''));
$password = (string)     ($_POST['password']          ?? '');
$confirm  = (string)     ($_POST['confirmPassword']   ?? '');
$terms    = isset($_POST['terms']);   // checkbox: present = ticked, absent = not


/* ==========================================================================
   3. VALIDATE  (the same rules as sign_up/js/sign_up.js, but the browser can
   be bypassed - pressing F12 and editing the form is trivial, so the server
   MUST check everything itself)
   ========================================================================== */

// --- 3a. nothing left empty ---------------------------------------------
if ($username === '' || $email === '' || $password === '' || $confirm === '') {
    fail_signup('missing_fields');
}

// --- 3b. name length -----------------------------------------------------
if (mb_strlen($username) < 2) {
    fail_signup('name_short');
}

// --- 3c. email shape -----------------------------------------------------
// FILTER_VALIDATE_EMAIL asks PHP's own email parser "is this an address?".
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    fail_signup('invalid_email');
}

// --- 3d. password length -------------------------------------------------
// 8 characters is the minimum the sign-up form promises.
if (mb_strlen($password) < 8) {
    fail_signup('weak_password');
}

// --- 3e. the two passwords match ----------------------------------------
// strcmp() is used instead of != so the comparison is not shortcut by PHP
// when the strings look similar (a tiny hardening habit).
if (strcmp($password, $confirm) !== 0) {
    fail_signup('password_mismatch');
}

// --- 3f. the terms box ---------------------------------------------------
if (!$terms) {
    fail_signup('terms_required');
}


/* ==========================================================================
   4. IS THE EMAIL ALREADY TAKEN ?
   ========================================================================== */

try {
    $pdo = db();

    $stmt = $pdo->prepare('SELECT `id` FROM `users` WHERE `email` = :email LIMIT 1');
    $stmt->execute([':email' => $email]);

    if ($stmt->fetch() !== false) {
        // A row already exists with this email address.
        fail_signup('email_taken');
    }


    /* ======================================================================
       5. HASH THE PASSWORD
       ---------------------------------------------------------------------
       password_hash() runs bcrypt and produces a 60 character string that
       contains: algorithm + cost + a random salt + the hash itself.

       You can NEVER turn it back into the password. To check a password
       later you give password_verify() the plain text and this string, and
       it re-does the work using the salt hidden inside the string.

       PASSWORD_BCRYPT is the algorithm; the cost (10) means 2^10 rounds of
       work - higher = slower to guess, slower to log in. 10 is a good
       everyday value.
       ====================================================================== */

    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);

    if ($hash === false) {
        // Extremely unlikely; if hashing fails we must NOT store the plain text.
        fail_signup('hash_failed');
    }


    /* ======================================================================
       6. INSERT THE NEW ACCOUNT
       ---------------------------------------------------------------------
       Prepared statement = the SQL text is sent first, the values follow
       separately. MySQL already knows where the "holes" are, so a value can
       never be executed as SQL. This is protection #1 against SQL injection.
       ====================================================================== */

    $sql = 'INSERT INTO `users` (`username`, `email`, `password_hash`, `provider`)
            VALUES (:username, :email, :hash, :provider)';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':username' => $username,
        ':email'    => $email,
        ':hash'     => $hash,
        ':provider' => 'local',     // created by our own sign-up form
    ]);


    /* ======================================================================
       7. LOG THE BRAND NEW USER IN IMMEDIATELY
       ---------------------------------------------------------------------
       Registering and then having to log in again would be silly, so we
       start the session right away - exactly like auth/login.php does.
       NOTE: we store the id, NOT the password or the hash.
       ====================================================================== */

    $_SESSION['user_id']  = (int) $pdo->lastInsertId();   // the id MySQL just gave us
    $_SESSION['username'] = $username;
    $_SESSION['email']    = $email;
    $_SESSION['provider'] = 'local';

    // Regenerate the session id: before logging in, PHP uses one id for the
    // anonymous visitor. Switching to a fresh id stops "session fixation",
    // where an attacker plants their id on a victim and later reads the session.
    session_regenerate_id(true);


    /* ======================================================================
       8. DONE - GO HOME
       ---------------------------------------------------------------------
       ?new=1 tells session.js "this person just registered", so it can show
       "Account created — welcome, ..." instead of "Welcome back".
       ====================================================================== */

    redirect('../gamehub/gamehub.html?welcome=1&new=1');


} catch (PDOException $e) {
    // Any database failure (server down, table missing, duplicate key that
    // slipped past step 4 because two people signed up at the same moment).
    //
    // The UNIQUE index turns that rare race into error 1062 = duplicate email.
    if ((string) $e->getCode() === '1062') {
        fail_signup('email_taken');
    }

    // Anything else: show the database error during development so it can be
    // fixed. Once the project goes live, replace this with fail_signup('db_error')
    // so internal details never reach a visitor.
    fail_signup('db_error');
}
