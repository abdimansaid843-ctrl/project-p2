<?php
/* ==========================================================================
   GAMEHUB - SESSION API (auth/session.php)
   --------------------------------------------------------------------------
   WHAT THIS FILE DOES
   Answers exactly one question, as JSON:

       { "loggedIn": true, "name": "Demo Gamer", "email": "...", "provider": "local" }

   WHO CALLS IT
   auth/session.js, from the navbar of every page (gamehub, contact, games,
   news, the 9 articles...).

   WHY IT IS NEEDED
   The pages are plain .html files. Apache serves them without running any
   PHP, so they physically CANNOT know whether you are logged in. Instead:
   the page loads session.js -> session.js asks THIS file -> this file runs
   PHP with your session cookie -> the page updates itself.

   This is the standard "small JSON endpoint" pattern.
   ========================================================================== */

// Load the session exactly like login.php / logout.php do, so we read the
// SAME session that was created at login time.
session_start();

// Tell the browser this is data, not a page (no HTML, no caching - the
// login state must be re-checked on every single request).
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');

// Build the answer. We deliberately expose only the friendly display name -
// no password hash, nothing internal.
$payload = [
    'loggedIn' => isset($_SESSION['user_id']),   // true when login.php ran
    'name'     => $_SESSION['username'] ?? null,
    'email'    => $_SESSION['email']    ?? null,
    'provider' => $_SESSION['provider'] ?? null,
];

// json_encode turns the array into the JSON text the browser can parse.
echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
