<?php
/* ==========================================================================
   GAMEHUB - LOG IN (auth/login.php)
   --------------------------------------------------------------------------
   Reached from: login/login.html  (form action="../auth/login.php")

   THE JOB: check an email + password against the `users` table and, if they
   are right, start a PHP session so every other page knows who you are.

   THE FLOW
     1. start the session
     2. read the POSTed email + password
     3. validate (shape only - we cannot check the password before finding it)
     4. SELECT the account by email
     5. password_verify() against the stored bcrypt hash
     6. store the identity in $_SESSION and regenerate the session id
     7. redirect to the homepage
   ========================================================================== */

// -- 1. SESSION ------------------------------------------------------------
session_start();

// -- helpers: db(), fail_login(), redirect() -------------------------------
require __DIR__ . '/../database/config.php';


/* ==========================================================================
   2. READ THE INPUT
   ========================================================================== */

$email    = trim((string) ($_POST['email']    ?? ''));
$password = (string)     ($_POST['password']  ?? '');


/* ==========================================================================
   3. VALIDATE THE SHAPE OF THE INPUT
   We cannot say "wrong password" yet - we have not even found the account.
   ========================================================================== */

if ($email === '' || $password === '') {
    fail_login('missing_fields');
}

if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    fail_login('invalid_email');
}


/*
   ---------------------------------------------------------------------------
   A DUMMY HASH
   ---------------------------------------------------------------------------
   bcrypt of the word "not-a-real-password". It exists only so that an unknown
   email address and a wrong password cost roughly the SAME amount of time.
   Without it, an attacker could measure response times and discover which
   emails are registered on your site. This is called a timing attack.
   ---------------------------------------------------------------------------
*/
$dummyHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';


try {
    $pdo = db();

    /* ======================================================================
       4. FIND THE ACCOUNT
       ---------------------------------------------------------------------
       LIMIT 1 because `email` is UNIQUE - there can only ever be one match,
       and stopping at one row is cheaper than reading everything.
       ====================================================================== */

    $stmt = $pdo->prepare('SELECT * FROM `users` WHERE `email` = :email LIMIT 1');
    $stmt->execute([':email' => $email]);

    $user = $stmt->fetch();          // returns an associative array, or false


    /* ======================================================================
       5. CHECK THE PASSWORD
       ---------------------------------------------------------------------
       Case A - no account with that email:
               we STILL run password_verify() against $dummyHash so the
               timing matches case B, then fail with the same generic code.

       Case B - account found:
               password_verify($typed, $storedHash) extracts the salt from
               the stored hash, hashes the typed password with it and
               compares in constant time. true = correct password.
       ====================================================================== */

    $storedHash = ($user !== false && $user['password_hash'] !== null)
        ? $user['password_hash']
        : $dummyHash;

    $passwordOk = password_verify($password, $storedHash);

    // Same message for "unknown email" and "wrong password" on purpose:
    // telling them apart would let a stranger build a list of real users.
    if ($user === false || !$passwordOk) {
        fail_login('invalid_credentials');
    }


    /* ======================================================================
       6. OPTIONAL: upgrade an old hash
       ---------------------------------------------------------------------
       If the hashing cost was raised since this account was made,
       password_needs_rehash() says so and we quietly store a stronger hash.
       The password itself does not change.
       ====================================================================== */

    if (password_needs_rehash($storedHash, PASSWORD_BCRYPT, ['cost' => 10])) {
        $upgrade = $pdo->prepare('UPDATE `users` SET `password_hash` = :hash WHERE `id` = :id');
        $upgrade->execute([
            ':hash' => password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]),
            ':id'   => $user['id'],
        ]);
    }


    /* ======================================================================
       7. START THE SESSION  ("you are now logged in")
       ---------------------------------------------------------------------
       $_SESSION is a normal PHP array. On the NEXT page load, session_start()
       reads the session id from the cookie the browser sends back, finds our
       data on the server and fills $_SESSION again.

       That is why the values survive the redirect to the homepage.
       ====================================================================== */

    $_SESSION['user_id']  = (int) $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['email']    = $user['email'];
    $_SESSION['provider'] = $user['provider'];

    // Brand new session id after privilege change - blocks session fixation.
    session_regenerate_id(true);


    /* ======================================================================
       8. GO HOME
       ---------------------------------------------------------------------
       ?welcome=1 makes session.js pop up "Welcome back, <name>!".
       ====================================================================== */

    redirect('../gamehub/gamehub.html?welcome=1');


} catch (PDOException $e) {
    // Development helper: seeing the real database error makes problems like
    // "table does not exist" obvious immediately. For a public site, replace
    // the message below with fail_login('db_error').
    fail_login('db_error');
}
