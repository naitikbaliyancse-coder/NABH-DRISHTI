// ==================== CONFIGURATION & STATE ====================
const APP_STATE = {
    currentFilter: 'all',
    searchQuery: '',
    darkMode: localStorage.getItem('darkMode') === 'true',
    colorScheme: localStorage.getItem('colorScheme') || 'default',
    showLabels: localStorage.getItem('showLabels') !== 'false',
    allGridData: [],
    filteredGridData: [],
    floodChart: null
};

// ==================== MAP INITIALIZATION ====================
const map = L.map('map').setView([13.0827, 80.2707], 12);

// Add modern OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
    className: 'map-tiles'
}).addTo(map);

// Create a layer group for grids
const gridLayer = L.layerGroup();

// Apply saved dark mode setting
if (APP_STATE.darkMode) {
    document.body.classList.add('dark-mode');
}

// ==================== COLOR SCHEMES ==================== 
const colorSchemes = {
    default: {
        P1: "#e74c3c",
        P2: "#f39c12",
        P3: "#f1c40f"
    },
    vibrant: {
        P1: "#ff4757",
        P2: "#ffa502",
        P3: "#ffd700"
    },
    pastel: {
        P1: "#f8a5a5",
        P2: "#ffd9a8",
        P3: "#fffaaa"
    }
};

function getPriorityColor(priority) {
    const scheme = colorSchemes[APP_STATE.colorScheme] || colorSchemes.default;
    return scheme[priority] || "#95a5a6";
}

// ==================== UTILITY FUNCTIONS ====================

function updateStatistics(data) {
    if (!Array.isArray(data) || data.length === 0) {
        document.getElementById("highCount").textContent = "0";
        document.getElementById("mediumCount").textContent = "0";
        document.getElementById("lowCount").textContent = "0";
        document.getElementById("avgFlood").textContent = "0%";
        updateChart([]);
        return;
    }

    const stats = {
        P1: 0,
        P2: 0,
        P3: 0,
        totalFlood: 0
    };

    data.forEach(grid => {
        if (grid.priority === "P1") stats.P1++;
        else if (grid.priority === "P2") stats.P2++;
        else if (grid.priority === "P3") stats.P3++;
        
        stats.totalFlood += grid.flood_percentage || 0;
    });

    const avgFlood = data.length > 0 ? Math.round(stats.totalFlood / data.length) : 0;

    document.getElementById("highCount").textContent = stats.P1;
    document.getElementById("mediumCount").textContent = stats.P2;
    document.getElementById("lowCount").textContent = stats.P3;
    document.getElementById("avgFlood").textContent = avgFlood + "%";

    updateChart([stats.P1, stats.P2, stats.P3]);
}

function updateChart(data) {
    const chartCanvas = document.getElementById('floodChart');
    if (!chartCanvas) return;

    const ctx = chartCanvas.getContext('2d');
    
    if (APP_STATE.floodChart) {
        APP_STATE.floodChart.destroy();
    }

    APP_STATE.floodChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['P1', 'P2', 'P3'],
            datasets: [{
                label: 'Zones',
                data: data,
                backgroundColor: [
                    getPriorityColor('P1'),
                    getPriorityColor('P2'),
                    getPriorityColor('P3')
                ],
                borderRadius: 6,
                borderSkipped: false,
                maxBarThickness: 40
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: { display: false },
                    ticks: { font: { size: 10 } }
                },
                y: {
                    grid: { display: false },
                    ticks: { font: { size: 11, weight: 'bold' } }
                }
            }
        }
    });
}

// ==================== DATA LOADING ====================

const dummyData = [
    {
        "id": "z1",
        "priority": "P1",
        "flood_percentage": 85,
        "location": "Velachery",
        "bounds": {
            "north": 13.0627,
            "south": 13.0427,
            "east": 80.2807,
            "west": 80.2607
        }
    },
    {
        "id": "z2",
        "priority": "P1",
        "flood_percentage": 78,
        "location": "Adyar",
        "bounds": {
            "north": 13.1127,
            "south": 13.0927,
            "east": 80.3007,
            "west": 80.2807
        }
    },
    {
        "id": "z3",
        "priority": "P2",
        "flood_percentage": 65,
        "location": "Besant Nagar",
        "bounds": {
            "north": 13.1027,
            "south": 13.0827,
            "east": 80.2707,
            "west": 80.2507
        }
    },
    {
        "id": "z4",
        "priority": "P2",
        "flood_percentage": 58,
        "location": "DPI Area",
        "bounds": {
            "north": 13.0727,
            "south": 13.0527,
            "east": 80.3107,
            "west": 80.2907
        }
    },
    {
        "id": "z5",
        "priority": "P3",
        "flood_percentage": 45,
        "location": "San Thome",
        "bounds": {
            "north": 13.0327,
            "south": 13.0127,
            "east": 80.2507,
            "west": 80.2307
        }
    },
    {
        "id": "z6",
        "priority": "P3",
        "flood_percentage": 32,
        "location": "Mylapore",
        "bounds": {
            "north": 13.0527,
            "south": 13.0327,
            "east": 80.2907,
            "west": 80.2707
        }
    }
];

async function loadGridData() {
    const refreshBtn = document.getElementById("refreshBtn");
    if (refreshBtn) {
        refreshBtn.classList.add("loading");
    }

    gridLayer.clearLayers();

    try {
        const response = await fetch("http://127.0.0.1:8000/api/grids");
        const data = await response.json();
        APP_STATE.allGridData = data;
        displayGrids(data);
    } catch {
        try {
            const response = await fetch("./backend/gridData.json");
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            APP_STATE.allGridData = data;
            displayGrids(data);
        } catch {
            console.log("Using demo data");
            APP_STATE.allGridData = dummyData;
            displayGrids(dummyData);
        }
    } finally {
        if (refreshBtn) {
            refreshBtn.classList.remove("loading");
        }
    }
}

function displayGrids(data) {
    if (!Array.isArray(data) || data.length === 0) {
        console.warn("No valid grid data to display");
        return;
    }

    APP_STATE.allGridData = data;
    applyFiltersAndDisplay();
}

function applyFiltersAndDisplay() {
    gridLayer.clearLayers();
    
    let filteredData = APP_STATE.allGridData;

    // Apply priority filter
    if (APP_STATE.currentFilter !== 'all') {
        filteredData = filteredData.filter(g => g.priority === APP_STATE.currentFilter);
    }

    // Apply search filter
    if (APP_STATE.searchQuery) {
        const query = APP_STATE.searchQuery.toLowerCase();
        filteredData = filteredData.filter(g => 
            (g.location && g.location.toLowerCase().includes(query)) ||
            (g.priority && g.priority.toLowerCase().includes(query)) ||
            (g.id && g.id.toLowerCase().includes(query))
        );
    }

    APP_STATE.filteredGridData = filteredData;

    // Display filtered grids on map
    filteredData.forEach(grid => {
        const bounds = [
            [grid.bounds.south, grid.bounds.west],
            [grid.bounds.north, grid.bounds.east]
        ];

        const rect = L.rectangle(bounds, {
            color: getPriorityColor(grid.priority),
            weight: 2.5,
            fillOpacity: 0.45,
            opacity: 0.8
        });

        const popupContent = `
            <div style="padding: 12px; font-family: 'Segoe UI', sans-serif;">
                <div style="font-weight: 700; color: #0b1c2d; margin-bottom: 8px; font-size: 14px;">
                    ${grid.location || 'Zone ' + grid.id}
                </div>
                <div style="color: #666; font-size: 12px; margin-bottom: 4px;">
                    <strong>Priority:</strong> <span style="color: ${getPriorityColor(grid.priority)}; font-weight: 700;">${grid.priority}</span>
                </div>
                <div style="color: #666; font-size: 12px;">
                    <strong>Flood Level:</strong> <span style="font-weight: 700;">${grid.flood_percentage}%</span>
                </div>
            </div>
        `;

        rect.bindPopup(popupContent);
        rect.addTo(gridLayer);
    });

    if (!map.hasLayer(gridLayer)) {
        map.addLayer(gridLayer);
    }

    updateStatistics(filteredData);
}

// ==================== UI INTERACTION FUNCTIONS ====================

function toggleModal(modalId, show) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    
    if (show) {
        modal.classList.add('active');
        if (modalId === 'searchModal') {
            document.getElementById('searchInput').focus();
        }
    } else {
        modal.classList.remove('active');
    }
}

function setupSearch() {
    const zoneSearch = document.getElementById('zoneSearch');
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');
    const searchBtn = document.getElementById('searchBtn');

    // Side panel search
    if (zoneSearch) {
        zoneSearch.addEventListener('input', (e) => {
            APP_STATE.searchQuery = e.target.value.trim();
            clearSearch.style.display = APP_STATE.searchQuery ? 'block' : 'none';
            applyFiltersAndDisplay();
        });
    }

    if (clearSearch) {
        clearSearch.addEventListener('click', () => {
            APP_STATE.searchQuery = '';
            if (zoneSearch) zoneSearch.value = '';
            clearSearch.style.display = 'none';
            applyFiltersAndDisplay();
        });
    }

    // Modal search
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const results = APP_STATE.allGridData.filter(grid =>
                (grid.location && grid.location.toLowerCase().includes(query)) ||
                (grid.id && grid.id.toLowerCase().includes(query)) ||
                grid.priority.includes(query.toUpperCase())
            );

            displaySearchResults(results);
        });
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            toggleModal('searchModal', true);
        });
    }
}

function displaySearchResults(results) {
    const searchResults = document.getElementById('searchResults');
    if (!searchResults) return;

    if (results.length === 0) {
        searchResults.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">No zones found</div>';
        return;
    }

    searchResults.innerHTML = results.map(grid => `
        <div class="search-result-item" data-grid-id="${grid.id}">
            <div>
                <span class="search-result-priority p${grid.priority.charAt(1)}">${grid.priority}</span>
            </div>
            <div class="search-result-text">${grid.location || 'Zone ' + grid.id}</div>
            <div class="search-result-flood">Flood Level: ${grid.flood_percentage}%</div>
        </div>
    `).join('');

    // Add click handlers
    document.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const gridId = item.dataset.gridId;
            const grid = APP_STATE.allGridData.find(g => g.id === gridId);
            if (grid) {
                const center = [
                    (grid.bounds.north + grid.bounds.south) / 2,
                    (grid.bounds.east + grid.bounds.west) / 2
                ];
                map.setView(center, 14);
                toggleModal('searchModal', false);
            }
        });
    });
}

function setupFilters() {
    document.querySelectorAll('.filter-tag').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-tag').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            APP_STATE.currentFilter = btn.dataset.filter;
            applyFiltersAndDisplay();
        });
    });
}

function setupSettings() {
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsModal = document.getElementById('settingsModal');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const colorScheme = document.getElementById('colorScheme');

    darkModeToggle.checked = APP_STATE.darkMode;
    colorScheme.value = APP_STATE.colorScheme;

    darkModeToggle.addEventListener('change', (e) => {
        APP_STATE.darkMode = e.target.checked;
        localStorage.setItem('darkMode', APP_STATE.darkMode);
        document.body.classList.toggle('dark-mode', APP_STATE.darkMode);
    });

    colorScheme.addEventListener('change', (e) => {
        APP_STATE.colorScheme = e.target.value;
        localStorage.setItem('colorScheme', APP_STATE.colorScheme);
        applyFiltersAndDisplay(); // Redraw with new colors
    });

    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            toggleModal('settingsModal', true);
        });
    }

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                toggleModal(modal.id, false);
            }
        });
    });
}

// ==================== KEYBOARD SHORTCUTS ====================

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl+F - Search
        if (e.ctrlKey && e.key === 'f') {
            e.preventDefault();
            toggleModal('searchModal', true);
        }
        // Ctrl+, - Settings
        if (e.ctrlKey && e.key === ',') {
            e.preventDefault();
            toggleModal('settingsModal', true);
        }
        // F - Fullscreen
        if (e.key === 'f' && !e.ctrlKey && !e.shiftKey) {
            const fullscreenBtn = document.getElementById('fullscreenBtn');
            fullscreenBtn.click();
        }
        // R - Refresh
        if (e.key === 'r' && !e.ctrlKey) {
            loadGridData();
        }
        // Esc - Close modals
        if (e.key === 'Escape') {
            toggleModal('searchModal', false);
            toggleModal('settingsModal', false);
        }
    });
}

// ==================== GRID TOGGLE ====================

function setupGridToggle() {
    const gridToggle = document.getElementById("toggleGrid");
    if (gridToggle) {
        gridToggle.addEventListener("change", (e) => {
            if (e.target.checked) {
                map.addLayer(gridLayer);
            } else {
                map.removeLayer(gridLayer);
            }
            const fullscreenToggle = document.getElementById("toggleGridFullscreen");
            if (fullscreenToggle) {
                fullscreenToggle.checked = e.target.checked;
            }
        });
    }

    const gridToggleFullscreen = document.getElementById("toggleGridFullscreen");
    if (gridToggleFullscreen) {
        gridToggleFullscreen.addEventListener("change", (e) => {
            if (e.target.checked) {
                map.addLayer(gridLayer);
            } else {
                map.removeLayer(gridLayer);
            }
            const normalToggle = document.getElementById("toggleGrid");
            if (normalToggle) {
                normalToggle.checked = e.target.checked;
            }
        });
    }
}

// ==================== FULLSCREEN ====================

function setupFullscreen() {
    const fullscreenBtn = document.getElementById("fullscreenBtn");
    const exitFullscreenBtn = document.getElementById("exitFullscreenBtn");
    const fullscreenPanel = document.getElementById("fullscreenPanel");
    const mapContainer = document.getElementById("map");

    if (fullscreenBtn) {
        fullscreenBtn.addEventListener("click", () => {
            if (!document.fullscreenElement) {
                mapContainer.requestFullscreen().catch(err => {
                    console.error("Fullscreen error:", err);
                });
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

    document.addEventListener("fullscreenchange", () => {
        if (document.fullscreenElement) {
            if (fullscreenPanel) fullscreenPanel.classList.add("active");
        } else {
            if (fullscreenPanel) fullscreenPanel.classList.remove("active");
        }
        setTimeout(() => map.invalidateSize(), 250);
    });
}

// ==================== INITIALIZATION ====================

document.addEventListener("DOMContentLoaded", () => {
    loadGridData();
    setupSearch();
    setupFilters();
    setupSettings();
    setupKeyboardShortcuts();
    setupGridToggle();
    setupFullscreen();
});

const refreshBtn = document.getElementById("refreshBtn");
if (refreshBtn) {
    refreshBtn.addEventListener("click", loadGridData);
}
