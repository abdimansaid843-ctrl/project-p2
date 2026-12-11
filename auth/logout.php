<?php
/* ==========================================================================
   GAMEHUB - LOG OUT (auth/logout.php)
   --------------------------------------------------------------------------
   Reached from: the "Log out" button that auth/session.js puts in the navbar.

   THE JOB: completely end the current session so the browser is anonymous
   again, then send the visitor back to the homepage.

   WHY THREE STEPS ?
   A session lives in three places. All three must be cleaned, otherwise a
   copied cookie could still be replayed by someone else:

     1. $_SESSION        -> the data on the server (username, id, ...)
     2. the session file -> PHP's own storage for that id
     3. the cookie       -> the id sitting in the visitor's browser
   ========================================================================== */

// -- 1. LOAD THE CURRENT SESSION ------------------------------------------
session_start();

// -- helpers: redirect() --------------------------------------------------
// config.php defines redirect(), which logout.php uses on its last line.
// Forgetting this require is exactly what caused
// "Call to undefined function redirect()".
require __DIR__ . '/../database/config.php';

// -- 2. EMPTY THE DATA ----------------------------------------------------
// Clearing the array alone is not enough: the session would still exist on
// the server, just with nothing in it.
$_SESSION = [];

// -- 3. DESTROY IT ON THE SERVER ------------------------------------------
// Removes the session file entirely. Returns false if there was no session,
// which is fine - logging out twice is harmless.
session_destroy();

// -- 4. EXPIRE THE COOKIE IN THE BROWSER ----------------------------------
// The cookie name must match the one PHP created (session.name = PHPSESSID
// by default). Expiring it in the past makes the browser delete it on the
// next request, so it cannot be sent to us again.
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        '',
        [
            'expires'  => time() - 42000,          // a moment in the past
            'path'     => $params['path'],
            'domain'   => $params['domain'],
            'secure'   => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax',
        ]
    );
}

// -- 5. GO HOME -----------------------------------------------------------
// ?logged_out=1 tells session.js to show the "You have been logged out." toast.
redirect('../gamehub/gamehub.html?logged_out=1');
