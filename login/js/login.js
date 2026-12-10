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
    // SUCCESS FEEDBACK
    // -------------------------------------

    formFeedback.textContent =
        "Welcome back! Your login details are valid. Connect a PHP backend to actually sign in to your account.";

    formFeedback.classList.add("success");


    // -------------------------------------
    // REMEMBER ME
    // -------------------------------------

    if (rememberMe.checked) {

        localStorage.setItem("gamehubRememberedEmail", loginEmail.value.trim());

    } else {

        localStorage.removeItem("gamehubRememberedEmail");

    }

});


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
