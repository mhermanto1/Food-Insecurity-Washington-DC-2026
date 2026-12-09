const incomeUrl = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Demographic_WebMercator/MapServer/42/query?where=1%3D1&outFields=NAME,DP03_0062E&returnGeometry=false&f=json";

// Fetch incomeUrl data
    fetch(incomeUrl)
        .then(response=> {
            if(!response.ok) {
                throw new Error("Could not fetch income data");
            }
            return response.json();
        })

        .then(data => {
            // Sort wards from 1-8
            data.features.sort((a, b) => {
                const wardA = Number(a.attributes.NAME.match(/\d+/)[0]);
                const wardB = Number(b.attributes.NAME.match(/\d+/)[0]);

                return wardA - wardB;
            });
            // Get ward names
            const wardNames = data.features.map((feature, index) =>
                "Ward " + (index + 1)
            );

            // Get median household income vals
            const medianIncomes = data.features.map(feature =>
                feature.attributes.DP03_0062E
            );
            console.log("wardNames val",wardNames);
            console.log("medianIncomes val", medianIncomes);


            const incomeBargraph = document.querySelector("#income-bargraph");

            new Chart(incomeBargraph, {
                type: "bar",
                data: {
                    labels: wardNames,
                    datasets: [{
                        label: "Median Household Income",
                        data: medianIncomes,
                        backgroundColor: "rgba(197, 62, 0, 0.98)"
                    }]
                },
                options: {
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        });