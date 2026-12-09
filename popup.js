const popupContainers = document.querySelectorAll(".popup-container");

popupContainers.forEach(container => {
    // Question mark button
    const questionMark = container.querySelector(".question-mark");

    // Popup box
    const popupBox = container.querySelector(".popup-box");

    // x button
    const closeButton = container.querySelector(".popup-close");

    // CLICK QUESTION MARK FUNCTIONALITY
    questionMark.addEventListener("click", function() {
        const isOpen = popupBox.classList.contains("active");

    // Close all other popups
    document.querySelectorAll(".popup-box").forEach(popup => {
        popup.classList.remove("active");
    });

    if (!isOpen) {
        popupBox.classList.add("active");
    }
});

// CLICK X BUTTON FUNCTINOALITY
closeButton.addEventListener("click", function() {
    popupBox.classList.remove("active");
        });
    });
