
// Keeps this map from conflicting with other maps

(() => {
   /////////// GROCERY STORE CHOROPLETH MAP
    // Set map view to DC
    const map = L.map('public-transport-map').setView([38.9072, -77.0369], 11);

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

    map.createPane("busPane");
    map.getPane("busPane").style.zIndex = 550;
    
    map.createPane("metroPane");
    map.getPane("metroPane").style.zIndex = 600;

    // Request DC Wards Layer from DC ArcGIS REST Services
    const wardsUrl =
        "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Demographic_WebMercator/MapServer/42/query?where=1%3D1&outFields=NAME%2CDP03_0051E%2CDP03_0074E%2CDP03_0128PE&returnGeometry=true&outSR=4326&f=geojson";

    ///////// GROCERY STORE LAYER
    // URL for grocery store locations
    const groceryUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Business_Goods_and_Service_WebMercator/MapServer/4/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson";


    // Get grocery store data
    Promise.all([
        fetch(wardsUrl)
            .then(response=> {
                if(!response.ok) {
                    throw new Error("Could not fetch ward data");
                }
                return response.json();
            }),
        fetch(groceryUrl)
            .then(response=> {
                if(!response.ok) {
                    throw new Error("Could not fetch grocery store data");
                }
                return response.json();
            })
    ]).then(([wardsData,groceryData]) => {
        // Stores bufferrs
        const bufferFeatures = [];

        groceryData.features.forEach(feature => {
            // Get grocery stores only present in  2026
            const present = 
                String(feature.properties.PRESENT26).trim().toLowerCase();
            
            if (present === "yes") {
                // 1 mi buffer
                const buffer = turf.buffer(feature, 1, {
                    units: "miles"
                });

                if (buffer) {
                    bufferFeatures.push(buffer);
                }
            }
        });
        console.log("num buffers",bufferFeatures.length);
        
        let combinedBuffers = null;
        
        if (bufferFeatures.length > 0) {
            const buffersCollection = turf.featureCollection(bufferFeatures);
            combinedBuffers = turf.union(buffersCollection);
        }
        console.log("combined buffers ",combinedBuffers);
        
        wardsData.features.forEach(ward => {
            // Get total area of ward
            const totalWardArea = turf.area(ward);

            let coveragePercentage = 0;

            if (combinedBuffers) {
                const coveredArea = turf.intersect(
                    turf.featureCollection([
                        ward,
                        combinedBuffers
                    ])
                );
                if (coveredArea) {
                    const coveredWardArea = turf.area(coveredArea);

                    coveragePercentage = (coveredWardArea / totalWardArea) * 100;
                }
            }
            // save percentage in ward's properties
            ward.properties.coveragePercentage = coveragePercentage;

            console.log(ward.properties.NAME, coveragePercentage.toFixed(2) + "%");
        });
        function wardStyle(feature) {
            const percentage = feature.properties.coveragePercentage;

            let fillColor;

            if (percentage < 20) {
                fillColor = "#fff5eb";

            } else if (percentage < 40) {
                fillColor = "#fdd0a2";

            } else if (percentage < 60) {
                fillColor = "#fdae6b";

            } else if (percentage < 80) {
                fillColor = "#e6550d";

            } else {
                fillColor = "#a63603";
            }

            return {
                fillColor: fillColor,
                weight: 1,
                opacity: 0.8,
                color: "#131313",
                fillOpacity: 0.75
            };
        }
        const wardsLayer = L.geoJSON(wardsData, {
            pane: "wardPane",
            // Apply the ward colors
            style: wardStyle,

            // Create popup for each ward
            onEachFeature: function(feature, layer) {

                const wardName =
                    feature.properties.NAME || "DC Ward";

                const percentage =
                    feature.properties.coveragePercentage;

                const popupContent = `
                    <strong>${wardName}</strong><br>
                    Area covered by grocery buffers:
                    ${percentage.toFixed(2)}%
                `;

                layer.bindPopup(popupContent);
            }

        }).addTo(map);
        layerControl.addOverlay(
            wardsLayer,
            "Ward coverage"
        );
        // map.fitBounds(wardsLayer.getBounds());
    })

 



    // const groceryUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Business_Goods_and_Service_WebMercator/MapServer/4/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson";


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
                        pane: "bufferPane",
                        radius: 1609.34, // meters = 1 mi,
                        color: "#0398c5",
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
                        pane: "metroPane",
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

// BUS LAYER
const busUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Transportation_Rail_Bus_WebMercator/MapServer/53/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson";

Promise.all([
    fetch(busUrl).then(response => {
        if (!response.ok) {
            throw new Error("Could not fetch bus data");
        }
        return response.json();
    }),

    fetch(wardsUrl).then(response => {
        if (!response.ok) {
            throw new Error("Could not fetch ward data");
        }
        return response.json();
    })

])

.then(([busData, wardsData]) => {

    // filter to only bus stops inside
    const dcBusStops = busData.features.filter(busStop => {  
        return wardsData.features.some(ward => {

            return turf.booleanPointInPolygon(busStop, ward);
        });
    });
    console.log("Original bus stops:", busData.features.length);
    console.log("Bus stops inside DC:", dcBusStops.length);

    // create new GeoJSON layer using dc bus stops
    const busLayer = L.geoJSON(dcBusStops, {
        pointToLayer: function (_feature, latlng) {
            return L.circleMarker(latlng, {
                pane: "busPane",
                radius: 4,
                fillColor: "#7a00b3",
                color: "#ffffff",
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            });
        },

        onEachFeature: function(feature, layer) {
            const properties = feature.properties;
            let popupContent = "<strong>Bus Stop</strong><br>";
            for (const [key, value] of Object.entries(properties)) {
                if (value !== null && value !== "") {
                    popupContent += "<strong>" + key + ":</strong> " + value + "<br>";
                }
            }
            layer.bindPopup(popupContent);
        }
    });

    busLayer.addTo(map);

    layerControl.addOverlay(
        busLayer,
        "Bus Stops"
    );

})

.catch(error => {
    console.error("Bus stop error:", error);
});


})();