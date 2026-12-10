/* ==========================================================================
   GAMEHUB - NAVBAR SESSION SCRIPT (auth/session.js)
   --------------------------------------------------------------------------
   WHAT THIS FILE DOES
   Runs on EVERY page that has a navbar. One second after the page loads it
   asks the server "am I logged in?" and, if the answer is yes, it:

       1. replaces the [Login] [Sign-up] buttons with:
              Hi, <name>        [Log out]
       2. can show a small toast ("Welcome back, Demo!" / "You have been
          logged out." / "Account created — welcome, ...")

   WHY IT EXISTS  (the important part)
   The pages of this site are plain .html files. Apache serves them as-is,
   no PHP runs, so the HTML itself can NEVER know who is logged in. Instead:

       page loads  ->  this script runs  ->  it fetches auth/session.php
                   ->  session.php reads the session cookie
                   ->  it answers with JSON  { "loggedIn": true, "name": ... }
                   ->  this script updates the navbar

   In other words: the HTML is static, the navbar is "filled in" at runtime.
   ========================================================================== */

// Wrapped in a function so nothing here leaks into the global scope.
(function () {
    'use strict';

    /* ======================================================================
       1. FIND THE SERVER SIDE OF THIS SCRIPT
       --------------------------------------------------------------------
       The pages include this file at different depths:

           gamehub/gamehub.html                 -> ../auth/session.js
           Gaming_News/news pages/article-1.html -> ../../auth/session.js

       ...so a hard-coded path to session.php would be wrong somewhere.
       We take the URL the browser actually used to load THIS file and
       simply swap "session.js" for "session.php". That lands on
       auth/session.php no matter which page we were included from.

       document.currentScript is the modern way; the querySelector is a
       fallback for older browsers.
       ====================================================================== */
    var scriptTag = document.currentScript
        || document.querySelector('script[src*="session.js"]');

    if (!scriptTag || !scriptTag.src) {
        return;   // cannot work out the path - do nothing, page still fine
    }

    var sessionUrl = scriptTag.src.replace(/session\.js.*$/, 'session.php');
    var logoutUrl  = scriptTag.src.replace(/session\.js.*$/, 'logout.php');


    /* ======================================================================
       2. TINY HELPERS
       ====================================================================== */

    /** Remove the leading "?" and return the value of one URL parameter. */
    function param(name) {
        return new URLSearchParams(window.location.search).get(name);
    }

    /**
     * Build one element in one call:
     *     el('a', { href: 'x', class: 'btn' }, 'Click me')
     * textContent (not innerHTML) is used for the text, so a username
     * containing "<script>" is displayed as harmless text, never executed.
     */
    function el(tagName, attributes, text) {
        var node = document.createElement(tagName);

        Object.keys(attributes || {}).forEach(function (key) {
            node.setAttribute(key, attributes[key]);
        });

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;
    }


    /* ======================================================================
       3. THE STYLES FOR THE LOGGED-IN NAVBAR
       --------------------------------------------------------------------
       Instead of editing the CSS file of all 14 pages, session.js injects
       one small <style> block the first time it is needed.
       ====================================================================== */
    var stylesInjected = false;

    function injectStyles() {
        if (stylesInjected) {
            return;
        }
        stylesInjected = true;

        var css = [
            /* the "Hi, name" label */
            '.account-hello {',
            '    display: inline-flex; align-items: center; gap: 7px;',
            '    margin-right: 4px; padding: 9px 14px;',
            '    background: rgba(255, 255, 255, 0.06);',
            '    border: 1px solid rgba(255, 255, 255, 0.14);',
            '    border-radius: 8px;',
            '    color: #fff; font-size: 13px; font-weight: 500;',
            '}',
            '.account-hello i { color: #4ade80; }',

            /* the Log out button - green so it reads as "safe action" */
            '.logout-btn {',
            '    display: inline-flex; align-items: center; gap: 7px;',
            '    padding: 9px 16px;',
            '    background: rgba(74, 222, 128, 0.12);',
            '    border: 1px solid rgba(74, 222, 128, 0.45);',
            '    border-radius: 8px;',
            '    color: #4ade80; font-size: 13px; font-weight: 600;',
            '    text-decoration: none; transition: 0.3s;',
            '}',
            '.logout-btn:hover {',
            '    background: #4ade80; color: #0a1410;',
            '    transform: translateY(-2px);',
            '}',

            /* the little confirmation toast */
            '.gh-toast {',
            '    position: fixed; left: 50%; bottom: 28px;',
            '    transform: translateX(-50%) translateY(20px);',
            '    z-index: 9999; opacity: 0; pointer-events: none;',
            '    padding: 13px 22px;',
            '    background: linear-gradient(135deg, #16a34a, #4ade80);',
            '    color: #0a1410; font-size: 14px; font-weight: 600;',
            '    border-radius: 12px;',
            '    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);',
            '    transition: 0.4s;',
            '}',
            '.gh-toast.show {',
            '    opacity: 1; transform: translateX(-50%) translateY(0);',
            '}'
        ].join('\n');

        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
    }


    /* ======================================================================
       4. TOAST NOTIFICATIONS
       --------------------------------------------------------------------
       Driven by the query string that the PHP files append when they
       redirect:
           ?welcome=1   -> "Welcome back, Demo!"
           ?new=1       -> "Account created — welcome, Demo!"
           ?logged_out=1-> "You have been logged out."
       ====================================================================== */
    function showToast(message) {
        injectStyles();

        var toast = el('div', { class: 'gh-toast' }, message);
        document.body.appendChild(toast);

        // next frame = let the browser paint the element first, otherwise
        // the CSS transition would not run (nothing to transition FROM).
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                toast.classList.add('show');
            });
        });

        // disappear after 3.5 seconds, then remove it from the page
        setTimeout(function () {
            toast.classList.remove('show');
            setTimeout(function () {
                toast.remove();
            }, 400);
        }, 3500);
    }


    /* ======================================================================
       5. SWAP THE NAVBAR BUTTONS
       --------------------------------------------------------------------
       $container = the <div class="account-buttons"> element that holds
       the Login / Sign-up links in the HTML.
       ====================================================================== */
    function renderLoggedIn(container, name) {
        injectStyles();
        container.innerHTML = '';      // drop Login / Sign-up

        // "Hi, <name>"
        var hello = el('span', { class: 'account-hello' });
        hello.appendChild(el('i', { class: 'bi bi-person-check' }));
        hello.appendChild(document.createTextNode('Hi, ' + name));
        container.appendChild(hello);

        // [Log out] -> auth/logout.php destroys the session
        var out = el(
            'a',
            { href: logoutUrl, class: 'account-btn logout-btn' },
            'Log out'
        );
        out.insertBefore(
            el('i', { class: 'bi bi-box-arrow-right' }),
            out.firstChild
        );
        container.appendChild(out);
    }


    /* ======================================================================
       6. MAIN - RUN AFTER THE PAGE HAS FINISHED LOADING
       ====================================================================== */
    document.addEventListener('DOMContentLoaded', function () {

        var container = document.querySelector('.account-buttons');

        // Ask the server who we are. fetch() sends the session cookie
        // automatically (same origin), so session.php can answer correctly.
        fetch(sessionUrl, { credentials: 'same-origin' })
            .then(function (response) {
                // If PHP is not running (page opened via file://, or MySQL
                // down so session.php threw) we get an error page instead of
                // JSON. Never break the whole navbar because of that -
                // just pretend nobody is logged in.
                if (!response.ok) {
                    throw new Error('session endpoint not reachable');
                }
                return response.json();
            })

            .then(function (data) {

                // --- a) logged in: rebuild the navbar -------------------
                if (data.loggedIn && container) {
                    renderLoggedIn(container, data.name || 'gamer');
                }

                // --- b) messages coming back from the PHP redirects -----
                // Only show them when they are actually meant for this page,
                // and never on the login/signup pages themselves.
                var onAuthPage = /login\.html|sign_up\.html/.test(
                    window.location.pathname
                );

                if (!onAuthPage && data.loggedIn) {
                    if (param('new') === '1') {
                        showToast('Account created — welcome, ' +
                            (data.name || 'gamer') + '!');
                    } else if (param('welcome') === '1') {
                        showToast('Welcome back, ' + (data.name || 'gamer') + '!');
                    }
                }

                if (!onAuthPage && param('logged_out') === '1') {
                    showToast('You have been logged out.');
                }
            })

            .catch(function () {
                // Silent by design: a static preview of the site (no WAMP)
                // should still show a normal navbar with Login / Sign-up.
            });
    });

})();
