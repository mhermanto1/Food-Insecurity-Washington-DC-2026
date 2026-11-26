// Set map view to DC
const map = L.map('map').setView([38.9072, -77.0369], 11);

// FOR LAYERS
const overlayMaps = {};

// Base map
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
	maxZoom: 19,
	attribution: "&copy; OpenStreeMap contributers"
}).addTo(map);

// Request DC Wards Layer from DC ArcGIS REST Services
const wardsUrl =
    "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Demographic_WebMercator/MapServer/42/query?where=1%3D1&outFields=NAME%2CDP03_0051E%2CDP03_0074E%2CDP03_0128PE&returnGeometry=true&outSR=4326&f=geojson";

// Function: calculate percentage of households receiving SNAP by ward
// - feature: one ward polygon
// Total households: With Food Stamp/SNAP benefits in the past 12 months
function getSnapPercentage(feature) {
    // Get attribute data of each ward polygon
    const properties = feature.properties;

    // Get total num of households for this ward
    const totalHouseholds = Number(properties.DP03_0051E);

    // Get num of households receiving SNp
    const snapHouseholds = Number(properties.DP03_0074E);

    // if num is real (not NaN) or not less than 0, retwurn null
    if (!Number.isFinite(totalHouseholds) ||
        totalHouseholds <= 0 ||
        !Number.isFinite(snapHouseholds)
    ) {
        return null;
    }

    // Return percentage of SNAP households / total households
    return snapHouseholds/totalHouseholds * 100;
}

// CONDITIONAL FUNCTION - the map already exists just make it int o aheatmap
// Function: gets percentage val; returns color representing that val
function getWardColor(value) {
    // if null, return gray
    if (value === null) return "#cccccc";

    return value < 10 ? "#fff5eb":
            value < 15 ? "#fee6ce":
            value < 20 ? "#fdae6b":
            value < 25 ? "#e6550d":
            // else
            "#e63603";
}

// FILLING IN WARDS FUNCTION
function wardStyle(feature) {
    // call getSnapPercentage function to get snap percentage
    const snapPercentage = getSnapPercentage(feature);
    return {
        fillColor: getWardColor(snapPercentage),
        // Width, opacity, color of ward polygon borders
        weight: 1,
        opacity: 1,
        color: "#131313",
        // For polygon filling
        fillOpacity: 0.75
    };
}

// fetch to send request to URL and retrieve the data
fetch(wardsUrl)
    // .then() runs after the server responds
    .then(response => {
        if(!response.ok) {
            throw new Error("Could not load ward data");
        }
    return response.json();
    })
    .then(data => {
    // .then() runs after GeoJSON has been parsed
    // L.geoJSON: create a Leaflet layer from geoJSON
        const wardsLayer = L.geoJSON(data, {
            // apply ward style from function
            style: wardStyle,
            onEachFeature: function (feature, layer) {
                const properties = feature.properties;
                // use DC Ward if NAME is missing
                const wardName = properties.NAME || "DC Ward";

                // get each ward's SNAP percentage
                const snapPercentage = getSnapPercentage(feature);
                const popupContent = `
                    <strong>${wardName}</strong><br>
                    SNAP households: ${
                        snapPercentage === null
                            ? "Data unavailable"
                            : snapPercentage.toFixed(1) + "%"
                    }
                `;
                layer.bindPopup(popupContent);

            }

        }).addTo(map);
        // Add wardsLayer to layer toggles
        overlayMaps["SNAP Households by Ward"] = wardsLayer;
        L.control.layers(null, overlayMaps).addTo(map);
        map.fitBounds(wardsLayer.getBounds());
    })
    .catch(error => {

        // Print error in browser's developer console
        console.error("Ward layer error:", error);
    });

// LEGEND
const legend = L.control({
    position: "bottomright"
});

// Function runs when legend is added to map
legend.onAdd = function (map) {
    const div = L.DomUtil.create("div","info legend");

    const grades = [
        ["#fff5eb", "Less than 10%"],
        ["#fee6ce", "10% - 15%"],
        ["#fdae6b", "15% - 20%"],
        ["#e6550d", "20% - 25%"],
        ["#e63603", "25% or higher"],
        ["#cccccc", "Data unavailable"]
    ];
    // Legend title
    div.innerHTML = "<strong>SNAP Households</strong><br>";
    grades.forEach(function (grade) { 
        div.innerHTML +=
           '<i style="background:' + grade[0] + '"></i> ' +
            grade[1] + '<br>';
    });

    // Return the completed legend element to Leaflet.
    return div;
};


// Add the legend control to the map.
legend.addTo(map);
