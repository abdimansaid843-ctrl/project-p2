/* ============================================================
   GAME OVERVIEW - FILTER + SORT LOGIC
   ------------------------------------------------------------
   1. DROPDOWNS    - click to open/close (Platform, Genre, Sort)
                     Platform and Genre allow MULTIPLE selections
   2. PRICE SLIDER - two sliders: minimum (Free) and maximum (€300)
   3. SORTING      - reorders the cards (popularity, rating,
                     price, name)
   4. CLEAR ALL    - resets every filter back to the defaults
   ============================================================ */


/* ----------------------------------------
   1. GET THE ELEMENTS WE NEED
   ---------------------------------------- */

// Every game card on the page
const gameCards = document.querySelectorAll(".game-card");

// The container that holds all the cards (needed for re-sorting)
const gamesGrid = document.getElementById("gamesGrid");

// Text that shows "Showing X of Y games"
const resultsCount = document.getElementById("resultsCount");

// Message shown when nothing matches the filters
const noResults = document.getElementById("noResults");

// "Clear all" button in the panel
const clearButton = document.getElementById("clearFilters");

// Total number of cards on the page (used in the results text)
const totalGames = gameCards.length;

// Price range sliders + labels + fill bar
const priceMin = document.getElementById("priceMin");
const priceMax = document.getElementById("priceMax");
const priceMinLabel = document.getElementById("priceMinLabel");
const priceMaxLabel = document.getElementById("priceMaxLabel");
const rangeFill = document.getElementById("rangeFill");

// The highest value of the slider (€300)
const PRICE_MAX = 300;


/* ----------------------------------------
   2. DROPDOWN OPEN / CLOSE
   Works for ALL dropdowns on the page
   (Sort, Platform and Genre).
   ---------------------------------------- */

// Close every open dropdown (used when clicking elsewhere)
function closeAllDropdowns() {
    document.querySelectorAll(".filter-dropdown").forEach(dd => {
        dd.classList.remove("open");
        const trigger = dd.querySelector(".dropdown-trigger");
        if (trigger) {
            trigger.setAttribute("aria-expanded", "false");
        }
    });
}

// Set up each dropdown
document.querySelectorAll(".filter-dropdown").forEach(dd => {

    const trigger = dd.querySelector(".dropdown-trigger");
    const menu = dd.querySelector(".dropdown-menu");

    // CLICK ON THE BOX = open or close this dropdown
    trigger.addEventListener("click", function (e) {
        e.stopPropagation();           // stop the document click from closing it instantly

        const isOpen = dd.classList.contains("open");

        closeAllDropdowns();           // only one dropdown open at a time

        if (!isOpen) {
            dd.classList.add("open");
            trigger.setAttribute("aria-expanded", "true");
        }
    });

    // CLICKING INSIDE THE LIST = keep the dropdown open
    // (otherwise choosing an option would close it immediately)
    menu.addEventListener("click", function (e) {
        e.stopPropagation();
    });

});

// CLICKING ANYWHERE ELSE ON THE PAGE = close all dropdowns
document.addEventListener("click", closeAllDropdowns);

// PRESSING ESCAPE = close all dropdowns
document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
        closeAllDropdowns();
    }
});


/* ----------------------------------------
   3. MULTI-SELECT DROPDOWNS (Platform / Genre)
   Updates the text on the dropdown box:
   - 0 selected  -> "All platforms" / "All genres"
   - 1+ selected -> "2 selected"
   ---------------------------------------- */

// Every checkbox inside the Platform and Genre dropdowns
const multiInputs = document.querySelectorAll('.filter-input[data-filter="platform"], .filter-input[data-filter="genre"]');

// Update the label text of one dropdown based on how many boxes are ticked
function updateDropdownLabel(filterType) {

    const dd = document.querySelector('.filter-dropdown[data-dropdown="' + filterType + '"]');
    if (!dd) return;

    const current = dd.querySelector(".dropdown-current");
    const count = document.querySelectorAll(
        '.filter-input[data-filter="' + filterType + '"]:checked'
    ).length;

    if (count === 0) {
        // no selection = show the default "All ..." text
        current.textContent = current.dataset.default;
    } else {
        current.textContent = count + " selected";
    }

}

// Run the update + the filter whenever a checkbox changes
multiInputs.forEach(input => {
    input.addEventListener("change", function () {
        updateDropdownLabel(input.dataset.filter);
        applyFilters();
    });
});


/* ----------------------------------------
   4. SORT DROPDOWN (single selection)
   Clicking an option picks it, shows the
   check mark, closes the list and re-sorts.
   ---------------------------------------- */

const sortDropdown = document.getElementById("sortDropdown");
const sortCurrent = document.getElementById("sortCurrent");
const sortOptions = sortDropdown.querySelectorAll(".dropdown-option");

sortOptions.forEach(option => {

    option.addEventListener("click", function () {

        // remove the check from the old option
        sortOptions.forEach(o => o.classList.remove("active"));

        // add the check to the clicked option
        option.classList.add("active");

        // copy the option text onto the dropdown box
        sortCurrent.textContent = option.textContent.trim();

        // close the dropdown
        sortDropdown.classList.remove("open");

        // re-order the cards
        sortGames();

    });

});


/* ----------------------------------------
   5. PRICE RANGE SLIDER (Free - €300)
   Two range inputs on top of each other.
   Keeps min <= max, updates the labels
   and the orange-gold fill bar.
   ---------------------------------------- */

function formatPrice(value) {
    // 0 is shown as "Free", everything else as "€50"
    return Number(value) === 0 ? "Free" : "€" + value;
}

function updatePriceRange() {

    let min = Number(priceMin.value);
    let max = Number(priceMax.value);

    // STOP THE THUMBS FROM CROSSING OVER
    if (min > max) {
        // whichever slider moved too far pushes the other one along
        if (document.activeElement === priceMin) {
            max = min;
            priceMax.value = max;
        } else {
            min = max;
            priceMin.value = min;
        }
    }

    // UPDATE THE LABELS ("Free" ... "€300")
    priceMinLabel.textContent = formatPrice(min);
    priceMaxLabel.textContent = formatPrice(max);

    // UPDATE THE FILL BAR BETWEEN THE TWO THUMBS
    const leftPercent = (min / PRICE_MAX) * 100;
    const widthPercent = ((max - min) / PRICE_MAX) * 100;
    rangeFill.style.left = leftPercent + "%";
    rangeFill.style.width = widthPercent + "%";

    // RE-FILTER THE GAMES WITH THE NEW PRICE RANGE
    applyFilters();

}

// RUN WHEN EITHER SLIDER MOVES
priceMin.addEventListener("input", updatePriceRange);
priceMax.addEventListener("input", updatePriceRange);


/* ----------------------------------------
   6. APPLY THE FILTERS
   Runs every time a filter or price changes.
   ---------------------------------------- */

function applyFilters() {

    // COLLECT ALL CHECKED PLATFORMS (ex: ["playstation", "pc"])
    const selectedPlatforms = Array.from(
        document.querySelectorAll('.filter-input[data-filter="platform"]:checked')
    ).map(input => input.value);

    // COLLECT ALL CHECKED GENRES (ex: ["rpg", "horror"])
    const selectedGenres = Array.from(
        document.querySelectorAll('.filter-input[data-filter="genre"]:checked')
    ).map(input => input.value);

    // CURRENT PRICE RANGE FROM THE SLIDERS
    const minPrice = Number(priceMin.value);
    const maxPrice = Number(priceMax.value);

    // COUNTER FOR HOW MANY CARDS ARE VISIBLE NOW
    let visibleCount = 0;


    // CHECK EVERY GAME CARD ONE BY ONE
    gameCards.forEach(card => {

        // READ THE DATA ATTRIBUTES FROM THE CARD
        // (example: data-platform="playstation xbox pc")
        const cardPlatforms = card.dataset.platform.split(" ");
        const cardGenres = card.dataset.genre.split(" ");
        const cardPrice = parseFloat(card.dataset.price);

        // PLATFORM MATCH:
        // - no platforms selected = everything passes
        // - otherwise the card must support at least ONE selected platform
        const platformMatch =
            selectedPlatforms.length === 0 ||
            selectedPlatforms.some(p => cardPlatforms.includes(p));

        // GENRE MATCH: same logic as platform
        const genreMatch =
            selectedGenres.length === 0 ||
            selectedGenres.some(g => cardGenres.includes(g));

        // PRICE MATCH: card price must be inside the slider range
        const priceMatch = cardPrice >= minPrice && cardPrice <= maxPrice;

        // SHOW THE CARD ONLY IF ALL THREE FILTERS MATCH
        if (platformMatch && genreMatch && priceMatch) {
            card.hidden = false;
            visibleCount++;
        } else {
            card.hidden = true;
        }

    });


    // UPDATE THE "SHOWING X OF Y GAMES" TEXT
    resultsCount.innerHTML =
        "Showing <strong>" + visibleCount + "</strong> of <strong>" +
        totalGames + "</strong> games";

    // SHOW OR HIDE THE "NO GAMES FOUND" MESSAGE
    if (visibleCount === 0) {
        noResults.classList.add("visible");
    } else {
        noResults.classList.remove("visible");
    }

}


/* ----------------------------------------
   7. SORTING
   Reads the selected sort option and puts
   the cards back in order inside the grid.
   ---------------------------------------- */

function sortGames() {

    // WHICH OPTION HAS THE CHECK MARK?
    const activeOption = sortDropdown.querySelector(".dropdown-option.active");
    const mode = activeOption ? activeOption.dataset.value : "popularity";

    // TURN THE CARDS INTO A REAL ARRAY SO WE CAN SORT IT
    const cards = Array.from(gamesGrid.querySelectorAll(".game-card"));

    cards.sort(function (a, b) {

        switch (mode) {

            // MOST POPULAR FIRST (highest data-popularity number)
            case "popularity":
                return Number(b.dataset.popularity) - Number(a.dataset.popularity);

            // HIGHEST RATED FIRST (highest data-rating number)
            case "rating":
                return Number(b.dataset.rating) - Number(a.dataset.rating);

            // CHEAPEST FIRST
            case "price-asc":
                return Number(a.dataset.price) - Number(b.dataset.price);

            // MOST EXPENSIVE FIRST
            case "price-desc":
                return Number(b.dataset.price) - Number(a.dataset.price);

            // NAME A -> Z
            case "name":
                return a.dataset.name.localeCompare(b.dataset.name);

            default:
                return 0;
        }

    });

    // PUT THE CARDS BACK IN THE GRID IN THE NEW ORDER
    cards.forEach(card => gamesGrid.appendChild(card));

}


/* ----------------------------------------
   8. CLEAR ALL BUTTON
   Resets every filter, the price slider
   and the sort order back to the defaults.
   ---------------------------------------- */

clearButton.addEventListener("click", function () {

    // uncheck every platform and genre checkbox
    document.querySelectorAll(
        '.filter-input[data-filter="platform"], .filter-input[data-filter="genre"]'
    ).forEach(input => {
        input.checked = false;
    });

    // reset the dropdown labels to "All platforms" / "All genres"
    updateDropdownLabel("platform");
    updateDropdownLabel("genre");

    // reset the price slider to the full range (Free - €300)
    priceMin.value = 0;
    priceMax.value = PRICE_MAX;

    // reset the sort order back to "Most popular"
    sortOptions.forEach(o => o.classList.remove("active"));
    const defaultSort = sortDropdown.querySelector('.dropdown-option[data-value="popularity"]');
    defaultSort.classList.add("active");
    sortCurrent.textContent = defaultSort.textContent.trim();

    // close any open dropdowns
    closeAllDropdowns();

    // show every game again, in the default order
    updatePriceRange();   // also updates labels + fill, then calls applyFilters()
    sortGames();

});


/* ----------------------------------------
   9. START: SET EVERYTHING UP ON PAGE LOAD
   ---------------------------------------- */

updateDropdownLabel("platform");   // "All platforms"
updateDropdownLabel("genre");      // "All genres"
updatePriceRange();                // fill bar + labels + first filter pass
sortGames();                       // cards in "Most popular" order
