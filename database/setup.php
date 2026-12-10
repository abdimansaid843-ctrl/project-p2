<?php
/* ==========================================================================
   GAMEHUB - ONE-CLICK DATABASE SETUP (database/setup.php)
   --------------------------------------------------------------------------
   WHAT THIS FILE DOES
   It runs database/schema.sql for you, so you never have to open MySQL
   yourself. Open it in the browser:

       http://localhost/project-p2/database/setup.php

   HOW IT WORKS, STEP BY STEP
     1. Connect to MySQL WITHOUT choosing a database (the database may not
        exist yet - that is exactly what we are about to create).
     2. Read schema.sql as plain text.
     3. Strip the "--" comment lines, then split the file on ";" into
        individual SQL statements.
     4. Execute them one by one.
     5. Show a result page telling you what happened.

   SECURITY NOTE: this page is a development tool. Delete it (or never upload
   it) once your project is online, otherwise a stranger could re-run your
   schema and reset your seed data.
   ========================================================================== */

// ---------------------------------------------------------------------------
// 1. RUN THE SCRIPT
// ---------------------------------------------------------------------------

$statements = [];
$error      = null;
$ran        = false;

try {
    // Load the credentials FIRST - DB_HOST, DB_USER, ... are defined there.
    require __DIR__ . '/config.php';

    // Connect with NO database selected yet.
    $dsn = sprintf('mysql:host=%s;port=%d;charset=utf8mb4', DB_HOST, DB_PORT);
    // We cannot use db() here: db() already selects `gamehub`, which does not
    // exist on a first run. So we build a temporary connection ourselves.
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    // --- read the SQL file ---------------------------------------------
    $sql = file_get_contents(__DIR__ . '/schema.sql');

    if ($sql === false) {
        throw new RuntimeException('Could not read database/schema.sql');
    }

    // --- remove "--" comment lines -------------------------------------
    // Without this, a semicolon inside a comment would split a statement in
    // the wrong place and MySQL would report a syntax error.
    $lines = [];
    foreach (explode("\n", $sql) as $line) {
        if (preg_match('/^\s*--/', $line)) {
            continue;              // drop the whole comment line
        }
        $lines[] = $line;
    }
    $clean = implode("\n", $lines);

    // --- split into individual statements ------------------------------
    foreach (explode(';', $clean) as $chunk) {
        $chunk = trim($chunk);
        if ($chunk !== '') {       // ignore the empty piece after the last ";"
            $statements[] = $chunk;
        }
    }

    // --- execute them ---------------------------------------------------
    foreach ($statements as $i => $statement) {
        $pdo->exec($statement);
    }

    $ran = true;

    // --- proof that it worked: count the accounts ----------------------
    $count = (int) $pdo->query('SELECT COUNT(*) FROM `users`')->fetchColumn();

} catch (Throwable $e) {
    // Throwable catches both PDOException and our own RuntimeException.
    $error = $e->getMessage();
}

// ---------------------------------------------------------------------------
// 2. RESULT PAGE
//    Styled like the rest of GameHub so it does not look out of place.
// ---------------------------------------------------------------------------
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GameHub - Database Setup</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { margin:0; padding:0; box-sizing:border-box; }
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
        .setup-card {
            width:100%;
            max-width:620px;
            padding:40px 36px;
            background:linear-gradient(160deg,rgba(18,48,36,.96),rgba(10,28,21,.96));
            border:1px solid rgba(74,222,128,.25);
            border-radius:24px;
            box-shadow:0 25px 60px rgba(0,0,0,.5);
        }
        .setup-card h1 { font-size:26px; font-weight:700; margin:14px 0 8px; }
        .tag {
            color:#4ade80; font-size:11px; font-weight:700;
            letter-spacing:2px; text-transform:uppercase;
        }
        .setup-card p { color:#a3c4b4; font-size:14px; line-height:1.7; }
        .ok, .bad {
            margin-top:22px; padding:16px 18px; border-radius:12px;
            font-size:14px; line-height:1.7;
        }
        .ok  { background:rgba(74,222,128,.1);  border:1px solid rgba(74,222,128,.35); color:#86efac; }
        .bad { background:rgba(251,113,133,.1); border:1px solid rgba(251,113,133,.35); color:#fda4af; }
        .steps { margin-top:24px; padding-top:22px; border-top:1px solid rgba(255,255,255,.08); }
        .steps li { color:#a3c4b4; font-size:13.5px; line-height:2; list-style:none; }
        .steps li i { color:#4ade80; margin-right:9px; }
        .btn-home {
            display:inline-flex; align-items:center; gap:8px;
            margin-top:24px; padding:12px 20px;
            background:linear-gradient(135deg,#16a34a,#4ade80);
            border-radius:10px; color:#0a1410;
            font-size:13.5px; font-weight:600; text-decoration:none;
            transition:.3s;
        }
        .btn-home:hover { transform:translateY(-3px); box-shadow:0 8px 20px rgba(74,222,128,.3); color:#0a1410; }
    </style>
</head>
<body>

<div class="setup-card">

    <span class="tag"><i class="bi bi-database"></i> DATABASE SETUP</span>
    <h1>GameHub database</h1>
    <p>
        This page runs <code>database/schema.sql</code> for you: it creates the
        <code>gamehub</code> database, the <code>users</code> table and a demo
        account you can log in with straight away.
    </p>

    <?php if ($error !== null): ?>

        <div class="bad">
            <strong><i class="bi bi-exclamation-triangle"></i> Something went wrong</strong><br>
            <?= htmlspecialchars($error) ?>
        </div>

    <?php elseif ($ran): ?>

        <div class="ok">
            <strong><i class="bi bi-check-circle"></i> Database is ready</strong><br>
            The <code>gamehub</code> database and the <code>users</code> table
            were created successfully. There
            <?= $count === 1 ? 'is 1 account' : 'are ' . $count . ' accounts' ?>
            in the table now.
        </div>

        <div class="steps">
            <ul>
                <li><i class="bi bi-person-check"></i> Log in with the demo account:
                    <strong>demo@gamehub.com</strong> / <strong>password123</strong></li>
                <li><i class="bi bi-person-plus"></i> Or create your own account with the Sign-up form</li>
                <li><i class="bi bi-box-arrow-in-right"></i> Both write straight into the <code>users</code> table</li>
            </ul>
        </div>

    <?php endif; ?>

    <a class="btn-home" href="../login/login.html">
        <i class="bi bi-box-arrow-in-right"></i> Go to the login page
    </a>

</div>

</body>
</html>
