const connectionInfo = document.querySelector("#connection-info");

const connections = document.querySelectorAll(".connection");


connections.forEach(connection => {
    // hover
    connection.addEventListener("mouseenter", function() {
        // get info stored in data-info
        const info = connection.dataset.info;

        // display info
        connectionInfo.textContent = info;
    });
    // not hovering
    connection.addEventListener("mouseleave", function() {
        connectionInfo.textContent = "";
    });
})

const returnConnectionInfo = document.querySelector("#connection-info");

const returnConnections = document.querySelectorAll(".return-connection");


returnConnections.forEach(connection => {
    // hover
    connection.addEventListener("mouseenter", function() {
        // get info stored in data-info
        const info = connection.dataset.info;

        // display info
        connectionInfo.textContent = info;
    });
    // not hovering
    connection.addEventListener("mouseleave", function() {
        connectionInfo.textContent = "";
    });
})