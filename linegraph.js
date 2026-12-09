const years = [
    "2016", "2017", "2018", "2019", "2020",
    "2021", "2022", "2023", "2024", "2025", "2026"
];

// const percentChange = [0.5, 1.7, 2.0, 0.9, 1.2, 4.5, 6.5, 3.3, 2.6, 2.5, 4.1];
const cpiPercentChange = [1.3, 0.5, 2.5, 1.2, 0.8, 4.4, 7.5, 1.8,
    3.7, 2.0, 4.0
];

const snapPercentChange = [null, -6.2, -3.6, -3.6, 18.4, 10.7, 4.9, -6.1, 2.1, 1.3, -8.7];

const costLinegraph = document.getElementById("cost-linegraph");

new Chart(costLinegraph, {
    type: "line",
    data: {
        labels: years,
        datasets: [{
            label: "CPI July Percentage Change",
            data: cpiPercentChange,
            borderColor: "black",
            backgroundColor: "#3182bd",
            borderWidth: 2,
            pointRadius: 5,
            tension: 0.2
        },
        {
            label: "SNAP Household Participation Percentage Change",
            data: snapPercentChange,
            borderColor: "#23b107",
            backgroundColor: "#31bd3d",
            borderWidth: 2,
            pointRadius: 5,
            tension: 0.2
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        // toggle data
        plugins: {
            legend: {
                display: true,
                position: "top"
            }
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: "Year (July)"
                }
            },
            y: {
                title: {
                    display: true,
                    text: "Percent Change from Last Year"
                }
            }
        }
    }
});

// https://www.bls.gov/regions/mid-atlantic/data/consumerpriceindexhistorical_washingtondc_table.htm
// https://www.fna.usda.gov/pd/supplemental-nutrition-assistance-program-snap