// Initialize map
let map;
let marker;
let latitude = null;
let longitude = null;

document.addEventListener('DOMContentLoaded', () => {
    initializeMap();
    setupEventListeners();
});

function initializeMap() {
    // Initialize map centered on Jharkhand, India
    map = L.map('map').setView([23.6102, 85.2799], 10);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    // Allow clicking on map to set location
    map.on('click', function(e) {
        setLocation(e.latlng.lat, e.latlng.lng);
    });
}

function setupEventListeners() {
    // Form submission
    document.getElementById('issueForm').addEventListener('submit', handleSubmit);
    
    // Get location button
    document.getElementById('getLocation').addEventListener('click', getCurrentLocation);
    
    // Photo preview
    document.getElementById('photo').addEventListener('change', handlePhotoSelect);
}

function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation(position.coords.latitude, position.coords.longitude);
                map.setView([position.coords.latitude, position.coords.longitude], 15);
            },
            (error) => {
                alert('Unable to get location. Please click on the map to set location manually.');
                console.error('Geolocation error:', error);
            }
        );
    } else {
        alert('Geolocation is not supported by your browser. Please click on the map to set location.');
    }
}

function setLocation(lat, lng) {
    latitude = lat;
    longitude = lng;
    
    // Update hidden inputs
    document.getElementById('latitude').value = lat;
    document.getElementById('longitude').value = lng;
    
    // Update marker on map
    if (marker) {
        marker.setLatLng([lat, lng]);
    } else {
        marker = L.marker([lat, lng]).addTo(map);
    }
    
    // Center map on marker
    map.setView([lat, lng], 15);
}

function handlePhotoSelect(event) {
    const file = event.target.files[0];
    const preview = document.getElementById('photoPreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Photo preview" style="max-width: 100%; height: auto; margin-top: 10px;">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

async function handleSubmit(event) {
    event.preventDefault();
    
    // Validate location
    if (!latitude || !longitude) {
        alert('Please set the location by clicking on the map or using the "Get Current Location" button.');
        return;
    }
    
    const formData = new FormData(event.target);
    
    try {
        const response = await fetch('/api/reports', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('Failed to submit report');
        }
        
        const result = await response.json();
        showSuccessMessage(result.id);
        
    } catch (error) {
        alert('Error submitting report: ' + error.message);
        console.error('Submit error:', error);
    }
}

function showSuccessMessage(reportId) {
    document.getElementById('reportForm').classList.add('hidden');
    document.getElementById('successMessage').classList.remove('hidden');
    document.getElementById('reportId').textContent = reportId;
}

async function viewReports() {
    try {
        const response = await fetch('/api/reports');
        const reports = await response.json();
        
        displayReports(reports);
        
        document.getElementById('successMessage').classList.add('hidden');
        document.getElementById('reportForm').classList.add('hidden');
        document.getElementById('reportsList').classList.remove('hidden');
        
    } catch (error) {
        alert('Error loading reports: ' + error.message);
        console.error('Load error:', error);
    }
}

function displayReports(reports) {
    const container = document.getElementById('reportsContainer');
    
    if (reports.length === 0) {
        container.innerHTML = '<p>No reports found.</p>';
        return;
    }
    
    container.innerHTML = reports.map(report => `
        <div class="report-item">
            <div class="report-header">
                <h3>${escapeHtml(report.title)}</h3>
                <span class="status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
            </div>
            <div class="report-meta">
                <span>📁 ${report.category}</span>
                <span>📅 ${new Date(report.created_at).toLocaleDateString()}</span>
            </div>
            <p>${escapeHtml(report.description || 'No description provided')}</p>
            ${report.photo_path ? `<img src="${report.photo_path}" alt="Issue photo" class="report-photo">` : ''}
        </div>
    `).join('');
}

function showReportForm() {
    document.getElementById('reportsList').classList.add('hidden');
    document.getElementById('reportForm').classList.remove('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}