/* =========================================
   1. GET HTML ELEMENTS
   ========================================= */

// LOGIN FORM
const loginForm = document.getElementById("loginForm");

// INPUT FIELDS
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const rememberMe = document.getElementById("rememberMe");

// PASSWORD TOGGLE BUTTON
const togglePassword = document.querySelector(".toggle-password");

// FORM FEEDBACK
const formFeedback = document.getElementById("formFeedback");


/* =========================================
   2. SHOW / HIDE PASSWORD
   ========================================= */

togglePassword.addEventListener("click", function () {

    // SWITCH BETWEEN PASSWORD AND TEXT
    const isPassword = loginPassword.type === "password";

    loginPassword.type = isPassword ? "text" : "password";

    // SWAP THE ICON
    togglePassword.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';

    // UPDATE ACCESSIBILITY LABEL
    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );

});


/* =========================================
   3. CLEAR ERROR MESSAGES
   ========================================= */

function clearErrors() {

    // REMOVE ALL ERROR MESSAGES
    document.querySelectorAll(".error-message").forEach(function (error) {

        error.textContent = "";

    });

    // REMOVE INVALID FIELD STYLING
    document.querySelectorAll(".invalid-field").forEach(function (field) {

        field.classList.remove("invalid-field");

    });

    // CLEAR OLD FEEDBACK
    formFeedback.textContent = "";
    formFeedback.className = "form-feedback";

}


/* =========================================
   4. SHOW FIELD ERROR
   ========================================= */

function showError(field, errorElement, message) {

    // DISPLAY ERROR MESSAGE
    errorElement.textContent = message;

    // HIGHLIGHT INPUT FIELD
    field.classList.add("invalid-field");

}


/* =========================================
   5. FORM VALIDATION
   ========================================= */

function validateForm() {

    // START WITH A VALID FORM
    let isValid = true;

    // GET ERROR ELEMENTS
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");


    // -------------------------------------
    // EMAIL VALIDATION
    // -------------------------------------

    const emailValue = loginEmail.value.trim();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailValue === "") {

        showError(
            loginEmail,
            emailError,
            "Please enter your email address."
        );

        isValid = false;

    } else if (!emailPattern.test(emailValue)) {

        showError(
            loginEmail,
            emailError,
            "Please enter a valid email address."
        );

        isValid = false;

    }


    // -------------------------------------
    // PASSWORD VALIDATION
    // -------------------------------------

    const passwordValue = loginPassword.value;

    if (passwordValue === "") {

        showError(
            loginPassword,
            passwordError,
            "Please enter your password."
        );

        isValid = false;

    } else if (passwordValue.length < 8) {

        showError(
            loginPassword,
            passwordError,
            "Your password must contain at least 8 characters."
        );

        isValid = false;

    }


    // RETURN VALIDATION RESULT
    return isValid;

}


/* =========================================
   6. LOGIN FORM SUBMISSION
   ========================================= */

loginForm.addEventListener("submit", function (event) {

    // PREVENT PAGE RELOAD
    event.preventDefault();

    // CLEAR PREVIOUS ERRORS
    clearErrors();


    // CHECK IF FORM IS VALID
    if (!validateForm()) {

        formFeedback.textContent =
            "Please check the highlighted fields and try again.";

        formFeedback.classList.add("error");

        return;

    }


    // -------------------------------------
    // ALL CHECKS PASSED -> SEND IT TO THE SERVER FOR REAL
    // -------------------------------------
    // Until now everything happened in the browser. Now the form actually
    // POSTs to auth/login.php, which:
    //     1. looks the email up in the `users` table
    //     2. checks the typed password against the stored bcrypt hash
    //     3. starts a PHP session (= "you are logged in")
    //     4. redirects back to the homepage
    // Because the page navigates away, nothing written after submit()
    // would ever be seen - so remember-me is handled BEFORE submitting.

    if (rememberMe.checked) {

        localStorage.setItem("gamehubRememberedEmail", loginEmail.value.trim());

    } else {

        localStorage.removeItem("gamehubRememberedEmail");

    }

    // Native submit(): sends the form to its action attribute and leaves
    // this page. (Using submit() instead of requestSubmit() also means the
    // "submit" event is not fired again - no infinite loop.)
    loginForm.submit();

});


/* =========================================
   6b. ERRORS SENT BACK BY THE SERVER
   -----------------------------------------
   auth/login.php cannot show a message itself (this page is plain HTML),
   so it redirects back with a short code in the URL:

       login/login.html?error=invalid_credentials

   The codes below are the ones auth/login.php / auth/oauth.php can send.
   ========================================= */

const serverErrorMessages = {

    missing_fields:      "Please fill in both your email and password.",

    invalid_email:       "That does not look like a valid email address.",

    // one single message on purpose: it must NOT be possible to find out
    // whether an email is registered just by trying to log in
    invalid_credentials: "Wrong email or password. Please try again.",

    email_taken:         "That email is already in use.",

    email_taken_local:   "That email already has a GameHub account made with " +
                         "the sign-up form. Please log in with your password " +
                         "instead.",

    unknown_provider:    "That sign-in provider is not supported.",

    db_error:            "Could not reach the database. Make sure MySQL is " +
                         "running in WAMP and database/setup.php has been " +
                         "opened once."

};

const serverError = new URLSearchParams(window.location.search).get("error");

if (serverError && formFeedback) {

    formFeedback.textContent =
        serverErrorMessages[serverError] || "Something went wrong, please try again.";

    formFeedback.classList.add("error");

}


/* =========================================
   7. REMOVE ERRORS WHEN USER TYPES
   ========================================= */

const formFields = [
    loginEmail,
    loginPassword
];

formFields.forEach(function (field) {

    field.addEventListener("input", function () {

        // REMOVE INVALID STYLING
        field.classList.remove("invalid-field");

        // REMOVE ASSOCIATED ERROR MESSAGE
        const errorElement = document.getElementById(
            field.id.replace("login", "").toLowerCase() + "Error"
        );

        if (errorElement) {

            errorElement.textContent = "";

        }

    });

});


/* =========================================
   8. FILL REMEMBERED EMAIL
   ========================================= */

const rememberedEmail = localStorage.getItem("gamehubRememberedEmail");

if (rememberedEmail) {

    loginEmail.value = rememberedEmail;
    rememberMe.checked = true;

}
