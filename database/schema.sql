-- ==========================================================================
-- GAMEHUB - DATABASE STRUCTURE (database/schema.sql)
-- --------------------------------------------------------------------------
-- WHAT THIS FILE DOES
-- Creates the "gamehub" database and the single "users" table that holds
-- every account on the site (both normal sign-ups and simulated Google /
-- Microsoft / GitHub / Discord accounts).
--
-- HOW TO RUN IT (you said you would run it yourself in MySQL)
--   Option A - in MySQL Workbench / phpMyAdmin / the MySQL shell:
--              just open this file and execute it.
--   Option B - in a browser:  http://localhost/project-p2/database/setup.php
--              (that page runs this exact script for you)
--
-- SAFE TO RUN TWICE. Every statement uses IF NOT EXISTS / ON DUPLICATE KEY,
-- so re-running it will not destroy accounts you already created.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. THE DATABASE
-- utf8mb4 = full Unicode, so names like "José" or emoji work fine.
-- --------------------------------------------------------------------------
CREATE DATABASE IF NOT EXISTS `gamehub`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Tell MySQL which database all following statements belong to.
USE `gamehub`;


-- --------------------------------------------------------------------------
-- 2. THE USERS TABLE
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (

    -- Internal id. We never use the email as the "primary key" because
    -- emails can theoretically change; a numeric id never does.
    `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,

    -- Display name shown in the navbar after logging in.
    `username`      VARCHAR(50)  NOT NULL,

    -- Login identity. 190 characters = the safe maximum for an indexed
    -- column with utf8mb4 (255 * 4 bytes would exceed the index limit).
    `email`         VARCHAR(190) NOT NULL,

    -- The hashed password. NEVER the plain text password.
    -- Example of what gets stored:  $2y$10$H5RmeljZ9CDkX7c/...
    -- It is one way: you cannot read a password back out of it, you can only
    -- check a candidate password against it (password_verify()).
    -- NULL is allowed because a person who signs in with Google never chose
    -- a password for this site.
    `password_hash` VARCHAR(255) DEFAULT NULL,

    -- Where the account came from:
    --   'local'     = created with the sign-up form
    --   'google'    = created through the simulated Google button
    --   'microsoft' = created through the simulated Microsoft button
    --   'github'    = created through the simulated GitHub button
    --   'discord'   = created through the simulated Discord button
    `provider`      VARCHAR(20)  NOT NULL DEFAULT 'local',

    -- The provider's own id for this user (in the simulation we store the
    -- provider email here). NULL for 'local' accounts.
    `provider_id`   VARCHAR(190) DEFAULT NULL,

    -- When the account was created. DEFAULT CURRENT_TIMESTAMP means MySQL
    -- fills this in automatically, PHP does not have to.
    `created_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),

    -- UNIQUE = MySQL itself refuses a second row with the same email, which
    -- makes "that email is already registered" a database guarantee and not
    -- just something our PHP code hopes for.
    UNIQUE KEY `uq_users_email` (`email`),

    -- Same idea for social accounts: one Google identity = one row.
    -- MySQL allows several NULLs in a UNIQUE key, so local accounts
    -- (provider_id = NULL) never collide with each other.
    UNIQUE KEY `uq_users_provider` (`provider`, `provider_id`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- --------------------------------------------------------------------------
-- 3. A READY-MADE DEMO ACCOUNT
--    email:    demo@gamehub.com
--    password: password123
--
--    The value below is a real bcrypt hash of the word "password123".
--    It was generated with PHP's own algorithm ($2y$ = the prefix PHP writes),
--    so password_verify() will accept it. The salt is baked into the string,
--    which is why a hash of the same password would look different next time.
--
--    To log in as someone else, just use the Sign-up form - that creates a
--    real row in this table with a hash made at that moment.
-- --------------------------------------------------------------------------
INSERT INTO `users` (`username`, `email`, `password_hash`, `provider`)
VALUES (
    'Demo Gamer',
    'demo@gamehub.com',
    '$2y$10$H5RmeljZ9CDkX7c/KReAJu4jFtcfZaQGgysB3mN77L21nj00enwYG',
    'local'
)
-- If the demo account already exists, update it instead of failing.
ON DUPLICATE KEY UPDATE `username` = VALUES(`username`);
