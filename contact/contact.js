
/* =========================================
   1. GET HTML ELEMENTS
   ========================================= */

// CONTACT FORM
const contactForm = document.getElementById("contactForm");

// INPUT FIELDS
const contactName = document.getElementById("contactName");
const contactEmail = document.getElementById("contactEmail");
const contactSubject = document.getElementById("contactSubject");
const contactMessage = document.getElementById("contactMessage");
const privacyCheck = document.getElementById("privacyCheck");

// CHARACTER COUNTER
const characterCount = document.getElementById("characterCount");

// FORM FEEDBACK
const formFeedback = document.getElementById("formFeedback");


/* =========================================
   2. CHARACTER COUNTER
   ========================================= */

contactMessage.addEventListener("input", function () {

    // GET CURRENT MESSAGE LENGTH
    const currentLength = contactMessage.value.length;

    // UPDATE CHARACTER COUNTER
    characterCount.textContent = currentLength;

    // PREVENT MORE THAN 1000 CHARACTERS
    if (currentLength > 1000) {

        contactMessage.value = contactMessage.value.substring(0, 1000);

        characterCount.textContent = 1000;

    }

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
    const nameError = document.getElementById("nameError");
    const emailError = document.getElementById("emailError");
    const subjectError = document.getElementById("subjectError");
    const messageError = document.getElementById("messageError");
    const privacyError = document.getElementById("privacyError");


    // -------------------------------------
    // NAME VALIDATION
    // -------------------------------------

    const nameValue = contactName.value.trim();

    if (nameValue.length < 2) {

        showError(
            contactName,
            nameError,
            "Please enter your full name."
        );

        isValid = false;

    }


    // -------------------------------------
    // EMAIL VALIDATION
    // -------------------------------------

    const emailValue = contactEmail.value.trim();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(emailValue)) {

        showError(
            contactEmail,
            emailError,
            "Please enter a valid email address."
        );

        isValid = false;

    }


    // -------------------------------------
    // SUBJECT VALIDATION
    // -------------------------------------

    if (contactSubject.value === "") {

        showError(
            contactSubject,
            subjectError,
            "Please select a subject."
        );

        isValid = false;

    }


    // -------------------------------------
    // MESSAGE VALIDATION
    // -------------------------------------

    const messageValue = contactMessage.value.trim();

    if (messageValue.length < 10) {

        showError(
            contactMessage,
            messageError,
            "Your message must contain at least 10 characters."
        );

        isValid = false;

    } else if (messageValue.length > 1000) {

        showError(
            contactMessage,
            messageError,
            "Your message cannot exceed 1000 characters."
        );

        isValid = false;

    }


    // -------------------------------------
    // PRIVACY CHECKBOX VALIDATION
    // -------------------------------------

    if (!privacyCheck.checked) {

        privacyError.textContent =
            "Please accept the privacy statement.";

        isValid = false;

    }


    // RETURN VALIDATION RESULT
    return isValid;

}


/* =========================================
   6. CONTACT FORM SUBMISSION
   ========================================= */

contactForm.addEventListener("submit", function (event) {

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
        "Your form is valid! The contact page is ready. Connect a PHP backend or email service to actually send messages.";

    formFeedback.classList.add("success");


    // RESET FORM AFTER SUCCESS
    contactForm.reset();

    // RESET CHARACTER COUNTER
    characterCount.textContent = "0";

});


/* =========================================
   7. REMOVE ERRORS WHEN USER TYPES
   ========================================= */

const formFields = [
    contactName,
    contactEmail,
    contactSubject,
    contactMessage
];

formFields.forEach(function (field) {

    field.addEventListener("input", function () {

        // REMOVE INVALID STYLING
        field.classList.remove("invalid-field");

        // REMOVE ASSOCIATED ERROR MESSAGE
        const errorElement = document.getElementById(
            field.id.replace("contact", "").toLowerCase() + "Error"
        );

        if (errorElement) {

            errorElement.textContent = "";

        }

    });

});


/* =========================================
   8. PRIVACY CHECKBOX ERROR
   ========================================= */

privacyCheck.addEventListener("change", function () {

    if (privacyCheck.checked) {

        document.getElementById("privacyError").textContent = "";

    }

});
