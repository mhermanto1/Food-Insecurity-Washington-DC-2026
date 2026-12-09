const downArrow = document.getElementById("p1-down-arrow");
const heading = document.getElementById("p2-typewriter");

// when down arrow clicked
downArrow.addEventListener("click", function() {
    heading.classList.add("active");
})

// when scrolled into view
const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
        if (entry.isIntersecting) {
            heading.classList.add("active")
        }
    });
});

observer.observe(heading);