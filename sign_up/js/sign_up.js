/* =========================================
   1. GET HTML ELEMENTS
   ========================================= */

// SIGN-UP FORM
const signupForm = document.getElementById("signupForm");

// INPUT FIELDS
const signupName = document.getElementById("signupName");
const signupEmail = document.getElementById("signupEmail");
const signupPassword = document.getElementById("signupPassword");
const signupConfirmPassword = document.getElementById("signupConfirmPassword");
const termsCheck = document.getElementById("termsCheck");

// PASSWORD TOGGLE BUTTONS
const toggleButtons = document.querySelectorAll(".toggle-password");

// FORM FEEDBACK
const formFeedback = document.getElementById("formFeedback");

// ERROR ELEMENTS
const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");
const termsError = document.getElementById("termsError");

// LINK EVERY FIELD TO ITS ERROR MESSAGE
const fieldErrorMap = [
    { field: signupName, error: nameError },
    { field: signupEmail, error: emailError },
    { field: signupPassword, error: passwordError },
    { field: signupConfirmPassword, error: confirmPasswordError }
];


/* =========================================
   2. SHOW / HIDE PASSWORD
   ========================================= */

toggleButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        // FIND THE INPUT NEXT TO THIS BUTTON
        const input = button.parentElement.querySelector("input");

        // SWITCH BETWEEN PASSWORD AND TEXT
        const isPassword = input.type === "password";

        input.type = isPassword ? "text" : "password";

        // SWAP THE ICON
        button.innerHTML = isPassword
            ? '<i class="bi bi-eye-slash"></i>'
            : '<i class="bi bi-eye"></i>';

        // UPDATE ACCESSIBILITY LABEL
        button.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );

    });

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


    // -------------------------------------
    // FULL NAME VALIDATION
    // -------------------------------------

    const nameValue = signupName.value.trim();

    if (nameValue.length < 2) {

        showError(
            signupName,
            nameError,
            "Please enter your full name."
        );

        isValid = false;

    }


    // -------------------------------------
    // EMAIL VALIDATION
    // -------------------------------------

    const emailValue = signupEmail.value.trim();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailValue === "") {

        showError(
            signupEmail,
            emailError,
            "Please enter your email address."
        );

        isValid = false;

    } else if (!emailPattern.test(emailValue)) {

        showError(
            signupEmail,
            emailError,
            "Please enter a valid email address."
        );

        isValid = false;

    }


    // -------------------------------------
    // PASSWORD VALIDATION
    // -------------------------------------

    const passwordValue = signupPassword.value;

    if (passwordValue === "") {

        showError(
            signupPassword,
            passwordError,
            "Please create a password."
        );

        isValid = false;

    } else if (passwordValue.length < 8) {

        showError(
            signupPassword,
            passwordError,
            "Your password must contain at least 8 characters."
        );

        isValid = false;

    }


    // -------------------------------------
    // CONFIRM PASSWORD VALIDATION
    // -------------------------------------

    const confirmValue = signupConfirmPassword.value;

    if (confirmValue === "") {

        showError(
            signupConfirmPassword,
            confirmPasswordError,
            "Please repeat your password."
        );

        isValid = false;

    } else if (confirmValue !== passwordValue) {

        showError(
            signupConfirmPassword,
            confirmPasswordError,
            "The passwords do not match."
        );

        isValid = false;

    }


    // -------------------------------------
    // TERMS CHECKBOX VALIDATION
    // -------------------------------------

    if (!termsCheck.checked) {

        termsError.textContent =
            "Please accept the terms of service.";

        isValid = false;

    }


    // RETURN VALIDATION RESULT
    return isValid;

}


/* =========================================
   6. SIGN-UP FORM SUBMISSION
   ========================================= */

signupForm.addEventListener("submit", function (event) {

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
    // ALL CHECKS PASSED -> CREATE THE ACCOUNT FOR REAL
    // -------------------------------------
    // The form now really POSTs to auth/register.php, which:
    //     1. re-validates everything (the browser can be bypassed)
    //     2. checks that the email is not already used
    //     3. hashes the password with bcrypt  (never stores plain text)
    //     4. INSERTs the new row into the `users` table
    //     5. starts a PHP session and redirects to the homepage
    // The page navigates away, so there is nothing to "reset" afterwards.

    signupForm.submit();

});


/* =========================================
   6b. ERRORS SENT BACK BY THE SERVER
   -----------------------------------------
   auth/register.php cannot show a message itself (this page is plain HTML),
   so it redirects back with a short code in the URL:

       sign_up/sign_up.html?error=email_taken

   The codes below are the ones auth/register.php can send.
   ========================================= */

const serverErrorMessages = {

    missing_fields:    "Please fill in every required field.",

    name_short:        "Your name must be at least 2 characters long.",

    invalid_email:     "That does not look like a valid email address.",

    weak_password:     "Your password must be at least 8 characters long.",

    password_mismatch: "The two passwords do not match.",

    terms_required:    "You have to agree to the terms of service.",

    email_taken:       "That email address is already registered. Try logging in instead.",

    hash_failed:       "Something went wrong while securing your password. Please try again.",

    db_error:          "Could not reach the database. Make sure MySQL is running " +
                       "in WAMP and database/setup.php has been opened once."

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

fieldErrorMap.forEach(function (item) {

    item.field.addEventListener("input", function () {

        // REMOVE INVALID STYLING
        item.field.classList.remove("invalid-field");

        // REMOVE ASSOCIATED ERROR MESSAGE
        item.error.textContent = "";

    });

});


/* =========================================
   8. TERMS CHECKBOX ERROR
   ========================================= */

termsCheck.addEventListener("change", function () {

    if (termsCheck.checked) {

        termsError.textContent = "";

    }

});
