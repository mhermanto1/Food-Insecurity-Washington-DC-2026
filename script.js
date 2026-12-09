// Keeps this map from conflicting with other maps
(() => {



    /////////// MAIN MAP
    // Set map view to DC
    const map = L.map('summary-map').setView([38.9072, -77.0369], 11);

    // FOR TOGGLING LAYERS
    const overlayMaps = {};
    const layerControl = L.control.layers(null, overlayMaps).addTo(map);

    // BUFFER GRUOP
    const groceryLayer = L.layerGroup();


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
            layerControl.addOverlay(wardsLayer, "SNAP Households by Ward");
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

    // FOOD BANK LAYER
    const foodProvidersUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Public_Safety_WebMercator/MapServer/26/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson";

    fetch(foodProvidersUrl)
        // .then() runs after the server responds
        .then(response => {
            if(!response.ok) {
                throw new Error("Could not load food provider data");
            }
            return response.json();
        })

        .then(data => {
            // create layer from geoJSON
            const foodProvidersLayer = L.geoJSON(data, {
                // point customization
                // feature = info about one food provider (not using it atm)
                // latlng = location of that food provider
                pointToLayer: function (_feature, latlng) {
                    return L.circleMarker(latlng, {
                        radius: 6,
                        fillColor: "#3182bd",
                        color: "#ffffff",
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                // Add popups to each point
                onEachFeature: function (feature, layer) {
                    const properties = feature.properties;
                    console.log("show feature properties!!",Object.entries(properties));

                    let popupContent = "<strong>Food Provider</strong><br>";

                    // for key, value in properties.items()
                    for (const [key, value] of Object.entries(properties)) {
                        if (
                            value !== null &&
                            value !== "" && (
                            key.toUpperCase() =="AGENCY_NAM" ||
                            key.toUpperCase() == "ADDRESS_FU"
                            )
                            // LOOK INTO WHAT THE OTHER KEYS MEAN AND MAYBE ADD THEM TOO
                        ) {
                            // set better looking name for the keys
                            let displayName = key;
                            if (key.toUpperCase() === "AGENCY_NAM") {
                                displayName = "Agency Name";
                            }
                            if (key.toUpperCase() === "ADDRESS_FU") {
                                displayName = "Address"
                            }
                            popupContent += "<strong>",displayName, ":</strong> ",value,"<br>";
                            }
                    }
                    layer.bindPopup(popupContent);
                }
            });
            foodProvidersLayer.addTo(map);
            layerControl.addOverlay(
                foodProvidersLayer,
                "Food Providers"
            );
        })

    // METRO ENTRACNCES LAYER
    const metroUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Transportation_Rail_Bus_WebMercator/MapServer/50/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson"

    // Get metro entrance data
    fetch(metroUrl)
        .then(response=> {
            if(!response.ok) {
                throw new Error("Could not fetch metro data");
            }
            return response.json();
        })

        // CREATE METRO LAYER
        .then(data => {
            // create layer from geoJSON
            const metroLayer = L.geoJSON(data, {
                // point customization
                // feature = info about one food provider (not using it atm)
                // latlng = location of that food provider
                pointToLayer: function (_feature, latlng) {
                    return L.circleMarker(latlng, {
                        radius: 4,
                        fillColor: "#24410d",
                        color: "#ffffff",
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                onEachFeature: function (feature, layer) {
                    const properties = feature.properties;
                    console.log("check this",Object.entries(properties));

                    let popupContent = "<strong>Metro Entrance</strong><br>"

                    for (const [key, value] of Object.entries(properties)) {
                        if (
                            value !== null &&
                            value !== ""
                        ) {
                            popupContent += "<strong>", key, ":</strong>", value, "<br>";
                        }
                    }
                    layer.bindPopup(popupContent);
                }
        });
        metroLayer.addTo(map);

        layerControl.addOverlay(
            metroLayer,"Metro Station Entrances"
        );
    })
    .catch(error => {
        console.error("Metro entrance layer error:",error);
    });

    ///////// GROCERY STORE LAYER
    // URL for grocery store locations
    const groceryUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Business_Goods_and_Service_WebMercator/MapServer/4/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson";


    // Get grocery store data
    fetch(groceryUrl)
        .then(response=> {
            if(!response.ok) {
                throw new Error("Could not fetch grocery store data");
            }
            return response.json();
        })

        // CREATE GROCERY STORE LAYER
        .then(data => {
            // create layer from geoJSON
            // const groceryLayer = L.layerGroup();
            const groceryStores = L.geoJSON(data, {
                filter: function (feature) {
                    return String(feature.properties.PRESENT26) 
                        .trim()
                        .toLowerCase() == "yes";
                },
                pointToLayer: function(_feature, latlng) {
                    return L.circleMarker(latlng, {
                        radius: 4,
                        fillColor: "#ee0fa4",
                        color: "#ffffff",
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                // POPUP
                onEachFeature: function (feature, layer) {
                    const properties = feature.properties;
                    console.log("check this",Object.entries(properties));

                    let popupContent = "<strong>Grocery Store</strong><br>"

                    for (const [key, value] of Object.entries(properties)) {
                        if (
                            value !== null &&
                            value !== ""
                        ) {
                            popupContent += "<strong>", key, ":</strong>", value, "<br>";
                        }
                    }
                    layer.bindPopup(popupContent);

                    const groceryBuffer = L.circle(layer.getLatLng(), {
                        radius: 1609.34, // meters = 1 mi,
                        color: "#6dd1e2",
                        weight: 1,
                        fillColor:"#bbf5ff",
                        fillOpacity: 0.2
                    });
                    groceryLayer.addLayer(groceryBuffer);
                }
        });
        groceryLayer.addLayer(groceryStores);
        groceryLayer.addTo(map);

        layerControl.addOverlay(
            groceryLayer,"Grocery stores within 1 miles"
        );
    })
    .catch(error => {
        console.error("Grocery store layer error:",error);
    });


})();