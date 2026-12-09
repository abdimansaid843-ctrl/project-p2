
/* =========================================
   NEWS PAGE - CATEGORY FILTER + SEARCH
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {

    var pills = document.querySelectorAll(".filter-pill");
    var cards = document.querySelectorAll(".news-card");
    var resultsCount = document.getElementById("resultsCount");
    var noResults = document.getElementById("noResults");
    var searchForm = document.getElementById("newsSearchForm");
    var searchInput = document.getElementById("newsSearchInput");

    var currentFilter = "all";
    var currentQuery = "";


    /* -----------------------------------------
       UPDATE THE GRID
       A card is shown when it matches the
       selected category AND the search word.
       ----------------------------------------- */

    function updateGrid() {

        var visible = 0;

        cards.forEach(function (card) {

            var category = card.getAttribute("data-category") || "";
            var text = card.textContent.toLowerCase();

            var matchesCategory =
                currentFilter === "all" || category === currentFilter;

            var matchesSearch =
                currentQuery === "" || text.indexOf(currentQuery) !== -1;

            if (matchesCategory && matchesSearch) {
                card.classList.remove("hidden");
                visible++;
            } else {
                card.classList.add("hidden");
            }

        });

        /* SHOW HOW MANY ARTICLES ARE LEFT */
        if (resultsCount) {
            resultsCount.innerHTML =
                "Showing <strong>" + visible +
                "</strong> of <strong>" + cards.length + "</strong> articles";
        }

        /* MESSAGE WHEN NOTHING MATCHES */
        if (noResults) {
            noResults.classList.toggle("visible", visible === 0);
        }

    }


    /* -----------------------------------------
       CATEGORY PILLS
       ----------------------------------------- */

    pills.forEach(function (pill) {

        pill.addEventListener("click", function () {

            pills.forEach(function (other) {
                other.classList.remove("active");
            });

            pill.classList.add("active");

            currentFilter = pill.getAttribute("data-filter") || "all";

            updateGrid();

        });

    });


    /* -----------------------------------------
       SEARCH BAR
       ----------------------------------------- */

    if (searchForm) {
        searchForm.addEventListener("submit", function (event) {
            event.preventDefault();
            currentQuery = searchInput.value.trim().toLowerCase();
            updateGrid();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            currentQuery = searchInput.value.trim().toLowerCase();
            updateGrid();
        });
    }


    /* -----------------------------------------
       ARRIVING FROM AN ARTICLE PAGE
       ?q=warframe applies the search at once
       ----------------------------------------- */

    var params = new URLSearchParams(window.location.search);
    var incoming = params.get("q");

    if (incoming && searchInput) {
        searchInput.value = incoming;
        currentQuery = incoming.trim().toLowerCase();
    }

    updateGrid();

});
