
// Keeps this map from conflicting with other maps

(() => {
    /////////// GROCERY STORE MAP

    // Set map view to DC
    const map = L.map('grocery-map').setView([38.9072, -77.0369], 11);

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

    // LAYER ORDER
    map.createPane("wardPane");
    map.getPane("wardPane").style.zIndex = 400;

    map.createPane("bufferPane");
    map.getPane("bufferPane").style.zIndex = 450;

    map.createPane("groceryPane");
    map.getPane("groceryPane").style.zIndex = 500;

    // Request DC Wards Layer from DC ArcGIS REST Services
    const wardsUrl =
        "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Demographic_WebMercator/MapServer/42/query?where=1%3D1&outFields=NAME%2CDP03_0051E%2CDP03_0074E%2CDP03_0128PE&returnGeometry=true&outSR=4326&f=geojson";

    // WARD LAYER
    // FETCH WARD DATA to send request to URL and retrieve the data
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
                pane: "wardPane",
                // apply ward style from function
                style: {
                    fillColor: "rgba(197, 62, 0, 0.98)",
                    weight: 1,
                    opacity: 1,
                    color: "#131313",
                    fillOpacity: 0.9
                },
                // add popup to each ward
                onEachFeature: function (feature, layer) {
                    const properties = feature.properties;
                    // use DC Ward if NAME is missing
                    const wardName = (properties.NAME || "DC Ward").replace("District of Columbia","").replace(";","").replace(" (2024)","");

                    const popupContent = `
                        <strong>${wardName}</strong><br>
                        
                    `;
                    layer.bindPopup(popupContent);
                }

            }).addTo(map);
            // Add wardsLayer to layer toggles
            layerControl.addOverlay(wardsLayer, "Ward");
            // map.fitBounds(wardsLayer.getBounds());
        })
        .catch(error => {
            console.error("Ward layer error:", error);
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
                pane: "groceryPane",
                filter: function (feature) {
                    // ONLY get grocery stores present in 2026
                    return String(feature.properties.PRESENT26) 
                        .trim()
                        .toLowerCase() == "yes";
                },
                pointToLayer: function(_feature, latlng) {
                    return L.circleMarker(latlng, {
                        pane: "groceryPane",
                        radius: 4,
                        fillColor: "#0398c5",
                        color: "#ffffff",
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                // POPUP
                onEachFeature: function (feature, layer) {
                    const properties = feature.properties;
                    const storeName = properties.STORENAME;
                    const storeAddress = properties.ADDRESS;
                    const storeZipcode = properties.ZIPCODE;
                    console.log("store name: ",storeName);
                    console.log("check this",Object.entries(properties));


                    const popupContent = `
                        <strong>${storeName}</strong><br>${storeAddress} ${storeZipcode}
                    `;
                    layer.bindPopup(popupContent);

                    const groceryBuffer = L.circle(layer.getLatLng(), {
                        pane: "bufferPane",
                        radius: 1609.34, // meters = 1 mi,
                        color: "#0398c5",
                        weight: 1,
                        fillColor:"#bbf5ff",
                        fillOpacity: 0.4
                    });
                    groceryLayer.addLayer(groceryBuffer);
                }
        });
        groceryLayer.addLayer(groceryStores);
        layerControl.addOverlay(
            groceryLayer,"Grocery stores within 1 mile");
        groceryLayer.addTo(map);
        // DOESN'T WORK
        // groceryLayer.bringToFront();


        
    })
    .catch(error => {
        console.error("Grocery store layer error:",error);
    });
})();