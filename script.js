// Set map view to DC
const map = L.map('map').setView([38.9072, -77.0369], 11);

// Base map
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	maxZoom: 19,
	attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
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
    const totalHouseholds = Number(properties.DP03_)

    // Get num of households receiving SNp
    const snapHouseholds = Number(properties.DP03_0074E)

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

// HEATMAP FUNCTION - the map already exists just make it int o aheatmap
// Function: gets percentage val; returns color representing that val
function getWardColor(value) {
    // if null, return gray
    if (value === null) return "#cccccc";

    return value < 10 ? "#fff5eb":
            value < 15 ? " #fee6ce":
            value < 20 ? "#fdae6b":
            value < 25 ? "#e6550d":
                "#e63603";
}

// testing that DC wards displays
// fetch(wardsUrl)
//     .then(response => response.json())
//     .then(data => {
//         const wardsLayer = L.geoJSON(data).addTo(map);

//         // Zoom the map to fit the wards
//         map.fitBounds(wardsLayer.getBounds());
//     })
//     .catch(error => {
//         console.error("Error loading ward data:", error);
//     });