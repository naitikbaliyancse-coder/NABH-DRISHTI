// Sidebar toggle functionality for mobile
const sidebarToggle = document.getElementById("sidebarToggle");
const closeSidebar = document.getElementById("closeSidebar");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function openSidebar() {
    sidebar.classList.add("active");
    sidebarOverlay.classList.add("active");
}

function closeSidebarFn() {
    sidebar.classList.remove("active");
    sidebarOverlay.classList.remove("active");
}

if (sidebarToggle) {
    sidebarToggle.addEventListener("click", openSidebar);
}

if (closeSidebar) {
    closeSidebar.addEventListener("click", closeSidebarFn);
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebarFn);
}

// Resize map when sidebar is toggled
window.addEventListener("resize", () => {
    if (map) {
        setTimeout(() => map.invalidateSize(), 250);
    }
});

// Initialize the Leaflet map
const map = L.map('map').setView([13.0827, 80.2707], 12); // Chennai center

// Add OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Create a layer group for grids
const gridLayer = L.layerGroup().addTo(map);

// Function to get color based on priority
function getPriorityColor(priority) {
    switch (priority) {
        case "P1": return "red";    // High
        case "P2": return "orange"; // Medium
        case "P3": return "yellow"; // Low
        default: return "gray";
    }
}

// Function to load and display grid data
function loadGridData() {
    // Clear existing grid layers
    gridLayer.clearLayers();

    // Fetch grid data from your backend
    fetch("http://127.0.0.1:8000/api/grids") // <-- your FastAPI endpoint
        .then(response => response.json())
        .then(data => {
            console.log("Grid data received:", data);
            data.forEach(grid => {
                const bounds = [
                    [grid.bounds.south, grid.bounds.west],
                    [grid.bounds.north, grid.bounds.east]
                ];

                // Draw rectangle on the map
                const rect = L.rectangle(bounds, {
                    color: getPriorityColor(grid.priority),
                    weight: 2,
                    fillOpacity: 0.5
                }).addTo(gridLayer); // Add to gridLayer instead of map

                // Add popup
                rect.bindPopup(`
                    <b>Priority:</b> ${grid.priority}<br>
                    <b>Flood %:</b> ${grid.flood_percentage}%
                `);
            });
        })
        .catch(err => console.error("Error fetching grid data:", err));
}

// Load grid data on initial page load
loadGridData();

// Refresh button functionality
const refreshBtn = document.getElementById("refreshBtn");
if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
        loadGridData();
        console.log("Map refreshed successfully");
    });
}

// Grid toggle functionality
const gridToggle = document.getElementById("toggleGrid");
if (gridToggle) {
    gridToggle.addEventListener("change", e => {
        if (e.target.checked) {
            map.addLayer(gridLayer);
            // Sync with fullscreen toggle
            const fullscreenToggle = document.getElementById("toggleGridFullscreen");
            if (fullscreenToggle) {
                fullscreenToggle.checked = true;
            }
        } else {
            map.removeLayer(gridLayer);
            // Sync with fullscreen toggle
            const fullscreenToggle = document.getElementById("toggleGridFullscreen");
            if (fullscreenToggle) {
                fullscreenToggle.checked = false;
            }
        }
    });
}

// Fullscreen toggle for fullscreen panel
const gridToggleFullscreen = document.getElementById("toggleGridFullscreen");
if (gridToggleFullscreen) {
    gridToggleFullscreen.addEventListener("change", e => {
        if (e.target.checked) {
            map.addLayer(gridLayer);
            // Sync with normal toggle
            const normalToggle = document.getElementById("toggleGrid");
            if (normalToggle) {
                normalToggle.checked = true;
            }
        } else {
            map.removeLayer(gridLayer);
            // Sync with normal toggle
            const normalToggle = document.getElementById("toggleGrid");
            if (normalToggle) {
                normalToggle.checked = false;
            }
        }
    });
}

// Fullscreen button functionality
const fullscreenBtn = document.getElementById("fullscreenBtn");
const exitFullscreenBtn = document.getElementById("exitFullscreenBtn");
const fullscreenPanel = document.getElementById("fullscreenPanel");

if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", () => {
        const mapContainer = document.getElementById("map");
        if (!document.fullscreenElement) {
            mapContainer.requestFullscreen().catch(err => {
                console.error("Error attempting to enable fullscreen:", err);
                alert("Fullscreen not supported or denied");
            });
            fullscreenBtn.textContent = "✕ Exit Fullscreen";
            if (fullscreenPanel) {
                fullscreenPanel.classList.add("active");
            }
        } else {
            document.exitFullscreen();
        }
    });
}

if (exitFullscreenBtn) {
    exitFullscreenBtn.addEventListener("click", () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        }
    });
}

// Listen for fullscreen change events
document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) {
        fullscreenBtn.textContent = "⛶ Fullscreen";
        if (fullscreenPanel) {
            fullscreenPanel.classList.remove("active");
        }
    }
});

// Resize map when entering/exiting fullscreen
document.addEventListener("fullscreenchange", () => {
    if (map) {
        setTimeout(() => map.invalidateSize(), 250);
    }
});