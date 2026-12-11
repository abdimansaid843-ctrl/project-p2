<?php
/* ==========================================================================
   GAMEHUB - DATABASE CONNECTION (database/config.php)
   CREATED BY AI
   --------------------------------------------------------------------------
   WHAT THIS FILE DOES
   It is the ONE place in the whole project that knows how to talk to MySQL.
   Every other file (login, register, ...) does this:

       require __DIR__ . '/../database/config.php';
       $pdo = db();                 // <- gives you a ready database connection

   WHY PDO ?
   PDO (PHP Data Objects) is the modern way to reach MySQL. The important part
   for us is that PDO uses "prepared statements", which means the SQL text is
   sent to the database SEPARATELY from the values. A value like an email
   address can therefore NEVER be treated as SQL code. This is what stops
   SQL injection attacks. Never build SQL by gluing variables into a string.

   HOW TO CONNECT (WAMP)
   WAMP ships MySQL with the user "root" and an EMPTY password. If you changed
   that, update the three values below. That is the only editing you should
   ever need to do here.
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CREDENTIALS
   -------------------------------------------------------------------------- */

define('DB_HOST', '127.0.0.1');   // "localhost" also works, 127.0.0.1 forces IPv4
define('DB_PORT', '3306');        // default MySQL port
define('DB_NAME', 'gamehub');     // the database created by database/schema.sql
define('DB_USER', 'root');        // WAMP default user
define('DB_PASS', '');            // WAMP default password = empty string


/* --------------------------------------------------------------------------
   2. CONNECTION FUNCTION
   -------------------------------------------------------------------------- */

/**
 * Returns a live PDO connection to MySQL.
 *
 * The "static $pdo" trick means the connection is only opened ONCE, no matter
 * how many times db() is called during one page load. Opening a database
 * connection is expensive, so we reuse it.
 *
 * @return PDO
 * @throws PDOException if the database cannot be reached
 */
function db(): PDO
{
    // static = this variable keeps its value between calls of this function
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;              // we already have a connection, hand it back
    }

    // Build the "data source name" (dsn). It tells PDO where the database is.
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    /*
        ERRMODE_EXCEPTION  -> on any database problem PHP throws an exception
                              instead of silently returning false. We WANT to
                              see errors while developing; hiding them is how
                              bugs survive for weeks.

        EMULATE_PREPARES   -> false = let MySQL do the real prepared statements.
                              This is the safest configuration.
    */
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,   // rows come back as
                                                            // associative arrays
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        // A friendly message for the person running the project. We do NOT
        // print the real database error on screen because it can leak
        // connection details to visitors.
        throw new PDOException(
            'Could not connect to the database. Make sure MySQL is running ' .
            'in WAMP and that database/schema.sql has been imported. ' .
            'Original error: ' . $e->getMessage(),
            (int) $e->getCode(),
            $e
        );
    }

    return $pdo;
}


/* --------------------------------------------------------------------------
   3. SMALL HELPERS USED BY THE AUTH SCRIPTS
   -------------------------------------------------------------------------- */

/**
 * Send the browser to another page and stop the script immediately.
 *
 * "exit" after header() is essential - without it PHP would keep running and
 * could send body content, which breaks the redirect.
 *
 * @param string $path relative to the current folder, e.g. "../login/login.html"
 */
function redirect(string $path): void
{
    header('Location: ' . $path);
    exit;
}

/**
 * Redirect back to the login popup carrying an error code.
 *
 * We cannot show the error directly from PHP because the popup is a plain
 * .html file. So we pass a short code in the URL (login.php?error=wrong_password)
 * and login/js/login.js turns that code into a human readable sentence.
 *
 * @param string $code short machine code, see login/js/login.js for the list
 */
function fail_login(string $code): void
{
    redirect('../login/login.html?error=' . urlencode($code));
}

/**
 * Same idea, but for the sign-up popup.
 *
 * @param string $code short machine code, see sign_up/js/sign_up.js
 */
function fail_signup(string $code): void
{
    redirect('../sign_up/sign_up.html?error=' . urlencode($code));
}
