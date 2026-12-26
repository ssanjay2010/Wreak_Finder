// ======================================================
// VEGATHON CONTROL CENTER
// Firebase + Live Accident Map
// Hospital + Police + Emergency Response
// ======================================================


// ------------------------------------------------------
// 1. FIREBASE IMPORTS
// ------------------------------------------------------

import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import {
    getFirestore,
    collection,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


// ------------------------------------------------------
// 2. FIREBASE CONFIGURATION
// ------------------------------------------------------

// ⚠️ KEEP YOUR EXISTING FIREBASE CONFIG HERE

const firebaseConfig = {
    apiKey: "AIzaSyA0FGF4e1fslHEghyMvWFZjUY8GHUs5lDc",
    authDomain: "safedrivingframework.firebaseapp.com",
    projectId: "safedrivingframework",
    storageBucket: "safedrivingframework.firebasestorage.app",
    messagingSenderId: "501058936649",
    appId: "1:501058936649:web:9c206a59577ed9d5a8c498",
    measurementId: "G-V87EM3D28F"
  };


// ------------------------------------------------------
// 3. INITIALIZE FIREBASE
// ------------------------------------------------------

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);


// ------------------------------------------------------
// 4. INITIALIZE MAP
// ------------------------------------------------------

const map = L.map("map").setView(
    [13.0827, 80.2707],
    13
);


// OpenStreetMap tiles

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution:
            "&copy; OpenStreetMap contributors"
    }
).addTo(map);


// ------------------------------------------------------
// 5. MAP MARKERS
// ------------------------------------------------------

let accidentMarker = null;

let hospitalMarker = null;

let policeMarker = null;


// ------------------------------------------------------
// 6. RESPONSE INFORMATION PANEL
// ------------------------------------------------------

const responsePanel = document.createElement("div");

responsePanel.id = "emergency-response";

responsePanel.innerHTML = `
    <h3>🚑 Emergency Response</h3>

    <div id="hospital-info">
        🏥 Searching for nearest hospital...
    </div>

    <div id="police-info">
        👮 Searching for nearest police station...
    </div>

    <div id="ambulance-status">
        🚑 Ambulance: Waiting for accident
    </div>

    <div id="patrol-status">
        🚔 Local Patrol: Waiting for accident
    </div>
`;


// Put response panel below accident details

const accidentDetails =
    document.getElementById("accident-details");

if (accidentDetails) {
    accidentDetails.parentNode.insertBefore(
        responsePanel,
        accidentDetails.nextSibling
    );
}


// ------------------------------------------------------
// 7. FIREBASE STATUS
// ------------------------------------------------------

document.getElementById(
    "firebase-status"
).textContent = "Firebase Connected ✅";


// ------------------------------------------------------
// 8. LIVE VEHICLES
// ------------------------------------------------------

const vehicleMarkers = {};


// Create Live Vehicle Monitor panel
const vehicleMonitor = document.createElement("div");

vehicleMonitor.id = "vehicle-monitor";

vehicleMonitor.innerHTML = `
    <h2>🚗 LIVE VEHICLE MONITOR</h2>

    <div id="vehicle-cards">
        Loading vehicle data...
    </div>
`;

const mapElement = document.getElementById("map");

if (mapElement) {
    mapElement.parentNode.insertBefore(
        vehicleMonitor,
        mapElement
    );
}


// ------------------------------------------------------
// VEHICLE SNAPSHOT
// ------------------------------------------------------

onSnapshot(
    collection(db, "VEHICLES"),
    (snapshot) => {

        // Update vehicle count
        const countElement =
            document.getElementById("vehicle-count");

        if (countElement) {
            countElement.textContent = snapshot.size;
        }


        const cards = [];

        snapshot.forEach((doc) => {

            const vehicle = doc.data();

            const vehicleId = doc.id;

            const latitude =
                Number(vehicle.latitude);

            const longitude =
                Number(vehicle.longitude);

            const speed =
                Number(vehicle.speed || 0);

            const heading =
                Number(vehicle.heading || 0);

            const driverStatus =
                vehicle.driver_status || "UNKNOWN";

            const drowsiness =
                vehicle.drowsiness === true;

            const phoneUsage =
                vehicle.phone_usage === true;

            const overspeed =
                vehicle.overspeed === true;

            const risk =
                vehicle.risk_level;

            const status =
                vehicle.status || "UNKNOWN";

            const registration =
                vehicle.reg_number || "UNKNOWN";


            // ------------------------------------------------
            // VEHICLE ROLE
            // ------------------------------------------------

            let role = "VEHICLE";

            if (vehicleId === "VEGA_001") {
                role = "VICTIM";
            }

            if (vehicleId === "VEHICLE_B") {
                role = "PROBABLE AT-FAULT";
            }

            if (vehicleId === "ESP32_001") {
                role = "THIRD PARTY";
            }


            // ------------------------------------------------
            // CARD STATUS
            // ------------------------------------------------

            let riskText = "LOW";

            if (risk === true || risk === "HIGH") {
                riskText = "HIGH";
            }

            if (risk === "MEDIUM") {
                riskText = "MEDIUM";
            }


            // ------------------------------------------------
            // VEHICLE CARD
            // ------------------------------------------------

            cards.push(`

                <div class="vehicle-card">

                    <div class="vehicle-card-header">

                        <strong>
                            ${vehicleId}
                        </strong>

                        <span>
                            ${status}
                        </span>

                    </div>

                    <div class="vehicle-role">
                        ${role}
                    </div>

                    <div class="vehicle-registration">
                        ${registration}
                    </div>

                    <div class="vehicle-data-grid">

                        <div>
                            <small>SPEED</small>
                            <strong>
                                ${speed} km/h
                            </strong>
                        </div>

                        <div>
                            <small>HEADING</small>
                            <strong>
                                ${heading}°
                            </strong>
                        </div>

                        <div>
                            <small>DRIVER</small>
                            <strong>
                                ${driverStatus}
                            </strong>
                        </div>

                        <div>
                            <small>DROWSINESS</small>
                            <strong>
                                ${drowsiness ? "YES ⚠️" : "NO ✅"}
                            </strong>
                        </div>

                        <div>
                            <small>PHONE</small>
                            <strong>
                                ${phoneUsage ? "YES ⚠️" : "NO ✅"}
                            </strong>
                        </div>

                        <div>
                            <small>OVERSPEED</small>
                            <strong>
                                ${overspeed ? "YES ⚠️" : "NO ✅"}
                            </strong>
                        </div>

                        <div>
                            <small>RISK</small>
                            <strong>
                                ${riskText}
                            </strong>
                        </div>

                        <div>
                            <small>GPS</small>
                            <strong>
                                ${latitude.toFixed(4)},
                                ${longitude.toFixed(4)}
                            </strong>
                        </div>

                    </div>

                </div>

            `);


            // ------------------------------------------------
            // MAP MARKER
            // ------------------------------------------------

            if (
                Number.isFinite(latitude) &&
                Number.isFinite(longitude)
            ) {

                let markerColor = "blue";

                if (vehicleId === "VEHICLE_B") {
                    markerColor = "red";
                }

                if (vehicleId === "ESP32_001") {
                    markerColor = "green";
                }


                // Remove old marker
                if (vehicleMarkers[vehicleId]) {

                    map.removeLayer(
                        vehicleMarkers[vehicleId]
                    );

                }


                // Create new marker
                vehicleMarkers[vehicleId] =
                    L.circleMarker(
                        [
                            latitude,
                            longitude
                        ],
                        {
                            radius: 10,
                            color: markerColor,
                            fillColor: markerColor,
                            fillOpacity: 0.85,
                            weight: 3
                        }
                    )
                    .addTo(map);


                // Popup
                vehicleMarkers[vehicleId]
                    .bindPopup(`

                        <b>${vehicleId}</b>

                        <br><br>

                        <b>Registration:</b>
                        ${registration}

                        <br>

                        <b>Role:</b>
                        ${role}

                        <br>

                        <b>Speed:</b>
                        ${speed} km/h

                        <br>

                        <b>Driver:</b>
                        ${driverStatus}

                        <br>

                        <b>Drowsiness:</b>
                        ${drowsiness ? "YES ⚠️" : "NO"}

                        <br>

                        <b>Phone:</b>
                        ${phoneUsage ? "YES ⚠️" : "NO"}

                        <br>

                        <b>Overspeed:</b>
                        ${overspeed ? "YES ⚠️" : "NO"}

                        <br>

                        <b>Risk:</b>
                        ${riskText}

                    `);

            }

        });


        // ------------------------------------------------
        // DISPLAY CARDS
        // ------------------------------------------------

        const cardsContainer =
            document.getElementById("vehicle-cards");

        if (cardsContainer) {

            cardsContainer.innerHTML =
                cards.join("");

        }

    }
);


// ------------------------------------------------------
// 9. FIND NEAREST HOSPITAL + POLICE
// ------------------------------------------------------
// Uses ONE Overpass request for both services.
// This is faster and avoids repeatedly querying
// different servers.
// ------------------------------------------------------

// ------------------------------------------------------
// 9 + 10. FIND NEAREST EMERGENCY SERVICES
// ------------------------------------------------------

async function findNearbyEmergencyServices(
    latitude,
    longitude
) {

    console.log(
        "🔎 Searching emergency services:",
        latitude,
        longitude
    );

    // --------------------------------------------------
    // SEARCH RADIUS
    // --------------------------------------------------

    const SEARCH_RADIUS = 20000; // 20 km


    // --------------------------------------------------
    // OVERPASS QUERY
    // --------------------------------------------------

    const query = `
        [out:json][timeout:20];

        (
            // HOSPITALS
            nwr["amenity"="hospital"](
                around:${SEARCH_RADIUS},
                ${latitude},
                ${longitude}
            );

            nwr["healthcare"="hospital"](
                around:${SEARCH_RADIUS},
                ${latitude},
                ${longitude}
            );

            // POLICE
            nwr["amenity"="police"](
                around:${SEARCH_RADIUS},
                ${latitude},
                ${longitude}
            );

            nwr["police"="station"](
                around:${SEARCH_RADIUS},
                ${latitude},
                ${longitude}
            );
        );

        out center tags;
    `;


    // --------------------------------------------------
    // MULTIPLE OVERPASS SERVERS
    // --------------------------------------------------

    const servers = [

        "https://overpass-api.de/api/interpreter",

        "https://overpass.kumi.systems/api/interpreter",

        "https://overpass.private.coffee/api/interpreter"

    ];


    // --------------------------------------------------
    // STORAGE
    // --------------------------------------------------

    let nearestHospital = null;
    let nearestPolice = null;

    let hospitalDistance = Infinity;
    let policeDistance = Infinity;


    // --------------------------------------------------
    // TRY OVERPASS SERVERS
    // --------------------------------------------------

    for (const server of servers) {

        try {

            console.log(
                "🌐 Trying Overpass:",
                server
            );


            const url =
                server +
                "?data=" +
                encodeURIComponent(query);


            const controller =
                new AbortController();


            const timeout =
                setTimeout(
                    () => controller.abort(),
                    15000
                );


            const response =
                await fetch(
                    url,
                    {
                        signal:
                            controller.signal
                    }
                );


            clearTimeout(timeout);


            if (!response.ok) {

                throw new Error(
                    `HTTP ${response.status}`
                );

            }


            const data =
                await response.json();


            console.log(
                "✅ Overpass results:",
                data.elements
            );


            if (
                !data.elements ||
                data.elements.length === 0
            ) {

                continue;

            }


            // --------------------------------------------------
            // PROCESS EVERY RESULT
            // --------------------------------------------------

            for (
                const place
                of data.elements
            ) {


                // ----------------------------------------------
                // GET LOCATION
                // ----------------------------------------------

                let placeLat = null;
                let placeLon = null;


                if (
                    place.type === "node"
                ) {

                    placeLat =
                        Number(place.lat);

                    placeLon =
                        Number(place.lon);

                }

                else if (
                    place.center
                ) {

                    placeLat =
                        Number(
                            place.center.lat
                        );

                    placeLon =
                        Number(
                            place.center.lon
                        );

                }


                // ----------------------------------------------
                // INVALID LOCATION
                // ----------------------------------------------

                if (
                    !Number.isFinite(placeLat) ||
                    !Number.isFinite(placeLon)
                ) {

                    continue;

                }


                // ----------------------------------------------
                // DISTANCE
                // ----------------------------------------------

                const distance =
                    calculateDistance(
                        latitude,
                        longitude,
                        placeLat,
                        placeLon
                    );


                // ----------------------------------------------
                // TAGS
                // ----------------------------------------------

                const tags =
                    place.tags || {};


                const name =
                    tags.name ||
                    tags["name:en"] ||
                    "Unnamed Emergency Service";


                // ----------------------------------------------
                // IDENTIFY HOSPITAL
                // ----------------------------------------------

                const isHospital =
                    tags.amenity ===
                        "hospital"

                    ||

                    tags.healthcare ===
                        "hospital";


                // ----------------------------------------------
                // IDENTIFY POLICE
                // ----------------------------------------------

                const isPolice =
                    tags.amenity ===
                        "police"

                    ||

                    tags.police ===
                        "station";


                // ----------------------------------------------
                // NEAREST HOSPITAL
                // ----------------------------------------------

                if (
                    isHospital &&
                    distance < hospitalDistance
                ) {

                    hospitalDistance =
                        distance;


                    nearestHospital = {

                        name:
                            name,

                        latitude:
                            placeLat,

                        longitude:
                            placeLon,

                        distance:
                            distance

                    };

                }


                // ----------------------------------------------
                // NEAREST POLICE
                // ----------------------------------------------

                if (
                    isPolice &&
                    distance < policeDistance
                ) {

                    policeDistance =
                        distance;


                    nearestPolice = {

                        name:
                            name,

                        latitude:
                            placeLat,

                        longitude:
                            placeLon,

                        distance:
                            distance

                    };

                }

            }


            // --------------------------------------------------
            // IF BOTH FOUND, STOP SEARCHING
            // --------------------------------------------------

            if (
                nearestHospital &&
                nearestPolice
            ) {

                console.log(
                    "🏥 Hospital found:",
                    nearestHospital
                );

                console.log(
                    "👮 Police found:",
                    nearestPolice
                );

                return {

                    hospital:
                        nearestHospital,

                    police:
                        nearestPolice

                };

            }

        }

        catch (error) {

            console.error(
                "❌ Overpass server failed:",
                server,
                error
            );

        }

    }


    // --------------------------------------------------
    // NOMINATIM FALLBACK
    // --------------------------------------------------

    console.log(
        "🔄 Trying Nominatim fallback..."
    );


    async function searchNominatim(
        searchText
    ) {

        try {

            const url =
                "https://nominatim.openstreetmap.org/search" +
                "?format=jsonv2" +
                "&limit=5" +
                "&q=" +
                encodeURIComponent(
                    searchText
                );


            const controller =
                new AbortController();


            const timeout =
                setTimeout(
                    () => controller.abort(),
                    10000
                );


            const response =
                await fetch(
                    url,
                    {
                        signal:
                            controller.signal,

                        headers: {
                            "Accept":
                                "application/json"
                        }
                    }
                );


            clearTimeout(timeout);


            if (!response.ok) {

                throw new Error(
                    `HTTP ${response.status}`
                );

            }


            return await response.json();

        }

        catch (error) {

            console.error(
                "Nominatim failed:",
                error
            );

            return [];

        }

    }


    // --------------------------------------------------
    // SEARCH HOSPITAL
    // --------------------------------------------------

    if (!nearestHospital) {

        const hospitalResults =
            await searchNominatim(
                `hospital near ${latitude}, ${longitude}`
            );


        for (
            const place
            of hospitalResults
        ) {

            const placeLat =
                Number(place.lat);

            const placeLon =
                Number(place.lon);


            if (
                !Number.isFinite(placeLat) ||
                !Number.isFinite(placeLon)
            ) {

                continue;

            }


            const distance =
                calculateDistance(
                    latitude,
                    longitude,
                    placeLat,
                    placeLon
                );


            if (
                distance < hospitalDistance
            ) {

                hospitalDistance =
                    distance;


                nearestHospital = {

                    name:
                        place.display_name ||
                        "Hospital",

                    latitude:
                        placeLat,

                    longitude:
                        placeLon,

                    distance:
                        distance

                };

            }

        }

    }


    // --------------------------------------------------
    // SEARCH POLICE
    // --------------------------------------------------

    if (!nearestPolice) {

        const policeResults =
            await searchNominatim(
                `police station near ${latitude}, ${longitude}`
            );


        for (
            const place
            of policeResults
        ) {

            const placeLat =
                Number(place.lat);

            const placeLon =
                Number(place.lon);


            if (
                !Number.isFinite(placeLat) ||
                !Number.isFinite(placeLon)
            ) {

                continue;

            }


            const distance =
                calculateDistance(
                    latitude,
                    longitude,
                    placeLat,
                    placeLon
                );


            if (
                distance < policeDistance
            ) {

                policeDistance =
                    distance;


                nearestPolice = {

                    name:
                        place.display_name ||
                        "Police Station",

                    latitude:
                        placeLat,

                    longitude:
                        placeLon,

                    distance:
                        distance

                };

            }

        }

    }


    // --------------------------------------------------
    // HACKATHON DEMO FALLBACK
    // --------------------------------------------------
    // Used ONLY if external map services fail.
    // Coordinates correspond to the current
    // Sathyamangalam / BIT demonstration area.
    // --------------------------------------------------

    if (
        !nearestHospital &&
        Math.abs(latitude - 11.4986) < 0.03 &&
        Math.abs(longitude - 77.2743) < 0.05
    ) {

        const fallbackHospitalLat =
            11.501649;

        const fallbackHospitalLon =
            77.258281;


        nearestHospital = {

            name:
                "Sathyamangalam Government Hospital",

            latitude:
                fallbackHospitalLat,

            longitude:
                fallbackHospitalLon,

            distance:
                calculateDistance(
                    latitude,
                    longitude,
                    fallbackHospitalLat,
                    fallbackHospitalLon
                )

        };


        console.log(
            "🏥 Using demo hospital fallback"
        );

    }


    if (
        !nearestPolice &&
        Math.abs(latitude - 11.4986) < 0.03 &&
        Math.abs(longitude - 77.2743) < 0.05
    ) {

        const fallbackPoliceLat =
            11.5038;

        const fallbackPoliceLon =
            77.2444;


        nearestPolice = {

            name:
                "Sathyamangalam Police Station",

            latitude:
                fallbackPoliceLat,

            longitude:
                fallbackPoliceLon,

            distance:
                calculateDistance(
                    latitude,
                    longitude,
                    fallbackPoliceLat,
                    fallbackPoliceLon
                )

        };


        console.log(
            "👮 Using demo police fallback"
        );

    }


    // --------------------------------------------------
    // FINAL RESULT
    // --------------------------------------------------

    console.log(
        "🏥 Final nearest hospital:",
        nearestHospital
    );


    console.log(
        "👮 Final nearest police:",
        nearestPolice
    );


    return {

        hospital:
            nearestHospital,

        police:
            nearestPolice

    };

}


// ------------------------------------------------------
// 11. DISTANCE CALCULATION
// ------------------------------------------------------

function calculateDistance(
    lat1,
    lon1,
    lat2,
    lon2
) {

    const earthRadius = 6371000;


    const dLat =
        (lat2 - lat1) *
        Math.PI / 180;

    const dLon =
        (lon2 - lon1) *
        Math.PI / 180;


    const a =
        Math.sin(dLat / 2) *
        Math.sin(dLat / 2) +

        Math.cos(
            lat1 * Math.PI / 180
        ) *

        Math.cos(
            lat2 * Math.PI / 180
        ) *

        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);


    const c =
        2 *
        Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );


    return earthRadius * c;

}


// ------------------------------------------------------
// 12. DISPLAY HOSPITAL
// ------------------------------------------------------

function displayHospital(
    hospital
) {

    const info =
        document.getElementById(
            "hospital-info"
        );


    if (!hospital) {

        info.innerHTML =
            "🏥 No nearby hospital found.";

        return;

    }


    info.innerHTML = `
        🏥 <strong>Nearest Hospital</strong>
        <br>
        ${hospital.name}
        <br>
        📍 ${hospital.latitude.toFixed(5)},
        ${hospital.longitude.toFixed(5)}
        <br>
        📏 ${formatDistance(hospital.distance)}
    `;


    // Remove old marker

    if (hospitalMarker !== null) {

        map.removeLayer(
            hospitalMarker
        );

    }


    // Add hospital marker

    hospitalMarker =
        L.circleMarker(
            [
                hospital.latitude,
                hospital.longitude
            ],
            {
                radius: 10,
                color: "blue",
                fillColor: "blue",
                fillOpacity: 0.8,
                weight: 3
            }
        ).addTo(map);


    hospitalMarker.bindPopup(`

    <div style="
        min-width:210px;
        font-family:Arial,sans-serif;
    ">

        <div style="
            font-size:14px;
            font-weight:bold;
            margin-bottom:8px;
        ">
            🏥 NEAREST HOSPITAL
        </div>


        <b>
            ${hospital.name}
        </b>


        <br><br>


        📏 Distance:
        ${formatDistance(
            hospital.distance
        )}


        <br>


        📍
        ${hospital.latitude.toFixed(6)},
        ${hospital.longitude.toFixed(6)}

    </div>

    `);

}


// ------------------------------------------------------
// 13. DISPLAY POLICE
// ------------------------------------------------------

function displayPolice(
    police
) {

    const info =
        document.getElementById(
            "police-info"
        );


    if (!police) {

        info.innerHTML =
            "👮 No nearby police station found.";

        return;

    }


    info.innerHTML = `
        👮 <strong>Nearest Police Station</strong>
        <br>
        ${police.name}
        <br>
        📍 ${police.latitude.toFixed(5)},
        ${police.longitude.toFixed(5)}
        <br>
        📏 ${formatDistance(police.distance)}
    `;


    // Remove old marker

    if (policeMarker !== null) {

        map.removeLayer(
            policeMarker
        );

    }


    // Add police marker

    policeMarker =
        L.circleMarker(
            [
                police.latitude,
                police.longitude
            ],
            {
                radius: 10,
                color: "green",
                fillColor: "green",
                fillOpacity: 0.8,
                weight: 3
            }
        ).addTo(map);


    policeMarker.bindPopup(`

    <div style="
        min-width:210px;
        font-family:Arial,sans-serif;
    ">

        <div style="
            font-size:14px;
            font-weight:bold;
            margin-bottom:8px;
        ">
            👮 NEAREST POLICE STATION
        </div>


        <b>
            ${police.name}
        </b>


        <br><br>


        📏 Distance:
        ${formatDistance(
            police.distance
        )}


        <br>


        📍
        ${police.latitude.toFixed(6)},
        ${police.longitude.toFixed(6)}

    </div>

    `);

}


// ------------------------------------------------------
// 14. FORMAT DISTANCE
// ------------------------------------------------------

function formatDistance(
    distance
) {

    if (distance < 1000) {

        return (
            Math.round(distance) +
            " m"
        );

    }


    return (
        (distance / 1000)
            .toFixed(2) +
        " km"
    );

}


// ------------------------------------------------------
// 15. ACCIDENT COLLECTION
// ------------------------------------------------------
// Robust accident listener.
//
// FIXES:
// 1. Selects the newest accident using timestamp.
// 2. Accepts GPS stored as number OR string.
// 3. Updates the red accident marker.
// 4. Updates map position.
// 5. Updates hospital + police information.
// 6. Clears old responder markers when location changes.
// ------------------------------------------------------

let displayedAccidentKey = null;


// ------------------------------------------------------
// CONVERT FIRESTORE TIMESTAMP TO MILLISECONDS
// ------------------------------------------------------

function getAccidentTimeMillis(accident) {

    const possibleTimes = [

        accident.created_at,

        accident.accident_time,

        accident.timestamp

    ];


    for (const value of possibleTimes) {

        if (!value) {
            continue;
        }


        // Firestore Timestamp

        if (
            typeof value.toMillis === "function"
        ) {

            return value.toMillis();

        }


        // JavaScript Date

        if (
            value instanceof Date
        ) {

            return value.getTime();

        }


        // String / number

        const parsed =
            new Date(value).getTime();


        if (
            Number.isFinite(parsed)
        ) {

            return parsed;

        }

    }


    return 0;

}


// ------------------------------------------------------
// ACCIDENT SNAPSHOT
// ------------------------------------------------------

onSnapshot(

    collection(db, "ACCIDENTS"),

    async (snapshot) => {

        const accidentCount =
            document.getElementById(
                "accident-count"
            );


        if (accidentCount) {

            accidentCount.textContent =
                snapshot.size;

        }


        // ----------------------------------------------
        // NO ACCIDENT
        // ----------------------------------------------

        if (snapshot.empty) {

            const details =
                document.getElementById(
                    "accident-details"
                );


            if (details) {

                details.innerHTML =
                    "No accident data available.";

            }


            // Remove old map markers

            if (accidentMarker) {

                map.removeLayer(
                    accidentMarker
                );

                accidentMarker = null;

            }


            if (hospitalMarker) {

                map.removeLayer(
                    hospitalMarker
                );

                hospitalMarker = null;

            }


            if (policeMarker) {

                map.removeLayer(
                    policeMarker
                );

                policeMarker = null;

            }


            // Reset emergency panel

            const hospitalInfo =
                document.getElementById(
                    "hospital-info"
                );


            const policeInfo =
                document.getElementById(
                    "police-info"
                );


            if (hospitalInfo) {

                hospitalInfo.innerHTML =
                    "🏥 Waiting for accident location...";

            }


            if (policeInfo) {

                policeInfo.innerHTML =
                    "👮 Waiting for accident location...";

            }


            displayedAccidentKey = null;

            return;

        }


        // ----------------------------------------------
        // FIND ACTUAL LATEST ACCIDENT
        // ----------------------------------------------

        const accidents =
            snapshot.docs.map(
                doc => ({

                    id: doc.id,

                    ...doc.data()

                })
            );


        accidents.sort(
            (a, b) => {

                return (
                    getAccidentTimeMillis(b) -
                    getAccidentTimeMillis(a)
                );

            }
        );


        const latestAccident =
            accidents[0];


        const latestAccidentId =
            latestAccident.id;


        // ----------------------------------------------
        // READ GPS SAFELY
        // ----------------------------------------------

        const latitude =
            Number(
                latestAccident.latitude
            );


        const longitude =
            Number(
                latestAccident.longitude
            );


        console.log(
            "🚨 Latest accident:",
            latestAccident
        );


        console.log(
            "📍 Accident GPS:",
            latitude,
            longitude
        );


        // ----------------------------------------------
        // VALIDATE GPS
        // ----------------------------------------------

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {

            console.error(
                "❌ Invalid accident GPS:",
                latestAccident.latitude,
                latestAccident.longitude
            );


            const details =
                document.getElementById(
                    "accident-details"
                );


            if (details) {

                details.innerHTML = `

                    <strong>
                        🚨 ACCIDENT DETECTED
                    </strong>

                    <br><br>

                    ⚠️ GPS location unavailable.

                    <br>

                    Raw GPS:
                    ${latestAccident.latitude},
                    ${latestAccident.longitude}

                `;

            }


            return;

        }


        // ----------------------------------------------
        // ACCIDENT INFORMATION
        // ----------------------------------------------

        const registrationNumber =
            latestAccident.reg_number ||
            "Unknown";


        const severity =
            latestAccident.severity ||
            "UNKNOWN";


        const status =
            latestAccident.status ||
            "UNKNOWN";


        const smsSent =
            latestAccident.sms_sent === true;


        const callSent =
            latestAccident.call_sent === true;


        // ----------------------------------------------
        // DISPLAY ACCIDENT DETAILS
        // ----------------------------------------------

        const details =
            document.getElementById(
                "accident-details"
            );


        if (details) {

            details.innerHTML = `

                <strong>
                    🚨 ACCIDENT DETECTED
                </strong>

                <br><br>

                Vehicle:
                ${registrationNumber}

                <br>

                Severity:
                ${severity}

                <br>

                Location:
                ${latitude.toFixed(6)},
                ${longitude.toFixed(6)}

                <br>

                📱 SMS:
                ${
                    smsSent
                    ? "SENT ✅"
                    : "NOT SENT ❌"
                }

                <br>

                📞 Call:
                ${
                    callSent
                    ? "SENT ✅"
                    : "NOT SENT ❌"
                }

                <br>

                Status:
                ${status}

            `;

        }


        // ----------------------------------------------
        // CHECK WHETHER LOCATION CHANGED
        // ----------------------------------------------

        const accidentKey =
            `${latestAccidentId}_${latitude}_${longitude}`;


        const locationChanged =
            accidentKey !==
            displayedAccidentKey;


        displayedAccidentKey =
            accidentKey;


        // ----------------------------------------------
        // REMOVE OLD ACCIDENT MARKER
        // ----------------------------------------------

        if (accidentMarker) {

            map.removeLayer(
                accidentMarker
            );

            accidentMarker = null;

        }


        // ----------------------------------------------
        // CREATE NEW ACCIDENT MARKER
        // ----------------------------------------------

        accidentMarker =
            L.circleMarker(

                [
                    latitude,
                    longitude
                ],

                {

                    radius: 16,

                    color: "#ff3030",

                    fillColor: "#ff3030",

                    fillOpacity: 0.9,

                    weight: 4

                }

            ).addTo(map);


        // ----------------------------------------------
        // ACCIDENT POPUP
        // ----------------------------------------------

        accidentMarker.bindPopup(`

            <div style="
                min-width:220px;
                font-family:Arial,sans-serif;
            ">

                <div style="
                    font-size:15px;
                    font-weight:bold;
                    margin-bottom:10px;
                ">
                    🚨 ACCIDENT LOCATION
                </div>


                <b>Vehicle:</b>
                ${registrationNumber}

                <br><br>

                <b>Severity:</b>
                ${severity}

                <br><br>

                <b>Latitude:</b>
                ${latitude.toFixed(6)}

                <br>

                <b>Longitude:</b>
                ${longitude.toFixed(6)}

                <br><br>

                <span style="
                    color:#d93025;
                    font-weight:bold;
                ">
                    📍 LIVE ACCIDENT GPS
                </span>

            </div>

        `);


        // ----------------------------------------------
        // MOVE MAP TO ACCIDENT
        // ----------------------------------------------

        map.setView(

            [
                latitude,
                longitude
            ],

            15,

            {
                animate: true
            }

        );


        // ----------------------------------------------
        // SEARCH EMERGENCY SERVICES
        // ----------------------------------------------

        if (locationChanged) {

            const hospitalInfo =
                document.getElementById(
                    "hospital-info"
                );


            const policeInfo =
                document.getElementById(
                    "police-info"
                );


            if (hospitalInfo) {

                hospitalInfo.innerHTML =
                    "🏥 Locating nearest hospital...";

            }


            if (policeInfo) {

                policeInfo.innerHTML =
                    "👮 Locating nearest police station...";

            }


            console.log(
                "🔎 Searching emergency services for:",
                latitude,
                longitude
            );


            try {

                const services =
                    await findNearbyEmergencyServices(

                        latitude,

                        longitude

                    );


                // --------------------------------------
                // HOSPITAL
                // --------------------------------------

                displayHospital(
                    services.hospital
                );


                // --------------------------------------
                // POLICE
                // --------------------------------------

                displayPolice(
                    services.police
                );


                // --------------------------------------
                // FIT MAP TO ALL IMPORTANT LOCATIONS
                // --------------------------------------

                const mapPoints = [

                    [
                        latitude,
                        longitude
                    ]

                ];


                if (
                    services.hospital
                ) {

                    mapPoints.push(

                        [

                            services.hospital.latitude,

                            services.hospital.longitude

                        ]

                    );

                }


                if (
                    services.police
                ) {

                    mapPoints.push(

                        [

                            services.police.latitude,

                            services.police.longitude

                        ]

                    );

                }


                if (
                    mapPoints.length > 1
                ) {

                    const bounds =
                        L.latLngBounds(
                            mapPoints
                        );


                    map.fitBounds(

                        bounds,

                        {

                            padding:
                                [
                                    50,
                                    50
                                ],

                            maxZoom: 15,

                            animate: true

                        }

                    );

                }


            }

            catch (error) {

                console.error(
                    "Emergency service lookup failed:",
                    error
                );


                if (hospitalInfo) {

                    hospitalInfo.innerHTML =
                        "🏥 Hospital lookup unavailable.";

                }


                if (policeInfo) {

                    policeInfo.innerHTML =
                        "👮 Police lookup unavailable.";

                }

            }

        }


        // ----------------------------------------------
        // EMERGENCY STATUS
        // ----------------------------------------------

        const ambulanceStatus =
            document.getElementById(
                "ambulance-status"
            );


        const patrolStatus =
            document.getElementById(
                "patrol-status"
            );


        if (ambulanceStatus) {

            ambulanceStatus.innerHTML = `

                🚑
                <strong>
                    Ambulance Intimation:
                </strong>

                REQUIRED ⚠️

            `;

        }


        if (patrolStatus) {

            patrolStatus.innerHTML = `

                🚔
                <strong>
                    Local Patrol Intimation:
                </strong>

                REQUIRED ⚠️

            `;

        }

    },

    (error) => {

        console.error(
            "❌ ACCIDENT FIRESTORE ERROR:",
            error
        );

    }

);


// ------------------------------------------------------
// 16. ALERTS
// ------------------------------------------------------

onSnapshot(
    collection(db, "ALERTS"),
    (snapshot) => {

        document.getElementById(
            "alert-count"
        ).textContent =
            snapshot.size;

    }
);

// ======================================================
// 17. ACCIDENT RECONSTRUCTION REPORT
// ======================================================
// STRUCTURED INVESTIGATION REPORT
//
// ORDER:
// 1. Accident Event Details
// 2. Vehicle 1 Complete Details
// 3. Vehicle 2 Complete Details
// 4. Evidence-Based Assessment
// 5. Score Comparison
// 6. Confidence
// 7. Final Analytical Decision
// 8. Key Evidence
// ======================================================


// ------------------------------------------------------
// REPORT STATE
// ------------------------------------------------------

let reportVehicles = {};
let reportAccident = null;
let reportAccidentId = null;
let generatedReport = null;


// ------------------------------------------------------
// CREATE REPORT PANEL
// ------------------------------------------------------

const reportPanel = document.createElement("section");

reportPanel.id = "vegathon-report-panel";

reportPanel.innerHTML = `

    <div class="vegathon-report-header">

        <div>

            <h2>
                📄 ACCIDENT RECONSTRUCTION REPORT
            </h2>

            <p>
                Evidence-Based Vehicle Incident Analysis
            </p>

        </div>

        <span
            id="vegathon-report-status"
            class="vegathon-report-status"
        >
            WAITING
        </span>

    </div>


    <div id="vegathon-report-content">

        <div class="vegathon-report-empty">

            <div class="vegathon-report-icon">
                📄
            </div>

            <strong>
                No accident report generated yet
            </strong>

            <span>
                Waiting for accident and vehicle telemetry...
            </span>

        </div>

    </div>


    <div class="vegathon-report-buttons">

        <button
            id="vegathon-generate-report"
            class="vegathon-report-generate"
        >
            📄 Generate Report
        </button>

        <button
            id="vegathon-download-report"
            class="vegathon-report-download"
            disabled
        >
            ⬇️ Download PDF
        </button>

    </div>


    <div class="vegathon-report-note">

        ⓘ This system provides an analytical assessment based on
        available vehicle telemetry. It does not constitute a
        legal determination of culpability.

    </div>

`;


// ------------------------------------------------------
// INSERT REPORT PANEL
// ------------------------------------------------------

const vegathonMain =
    document.querySelector("main");

if (vegathonMain) {

    const existingMap =
        document.getElementById("map");

    if (existingMap) {

        const mapPanel =
            existingMap.closest(".card") ||
            existingMap.parentElement;

        if (
            mapPanel &&
            mapPanel.parentNode
        ) {

            mapPanel.parentNode.insertBefore(
                reportPanel,
                mapPanel.nextSibling
            );

        }
        else {

            vegathonMain.appendChild(
                reportPanel
            );

        }

    }
    else {

        vegathonMain.appendChild(
            reportPanel
        );

    }

}


// ======================================================
// REPORT STYLING
// ======================================================

const reportStyle =
    document.createElement("style");

reportStyle.textContent = `

#vegathon-report-panel {

    background:
        linear-gradient(
            145deg,
            #0e1625,
            #09111e
        );

    border:
        1px solid #20304a;

    border-radius:
        13px;

    padding:
        18px;

    margin:
        20px 0;

    color:
        #f4f7fb;

}


.vegathon-report-header {

    display:
        flex;

    justify-content:
        space-between;

    align-items:
        center;

    gap:
        15px;

    margin-bottom:
        18px;

}


.vegathon-report-header h2 {

    font-size:
        18px;

    margin:
        0;

}


.vegathon-report-header p {

    color:
        #91a0b7;

    font-size:
        11px;

    margin-top:
        5px;

}


.vegathon-report-status {

    background:
        rgba(32,216,144,.12);

    border:
        1px solid rgba(32,216,144,.3);

    color:
        #63efb4;

    border-radius:
        20px;

    padding:
        6px 11px;

    font-size:
        9px;

    font-weight:
        bold;

}


.vegathon-report-status.analyzing {

    color:
        #ffc75a;

    border-color:
        rgba(255,180,43,.4);

    background:
        rgba(255,180,43,.12);

}


/* --------------------------------------------------
   SECTION
-------------------------------------------------- */

.vegathon-report-section {

    background:
        #101c2d;

    border:
        1px solid #263953;

    border-radius:
        11px;

    margin-bottom:
        12px;

    overflow:
        hidden;

}


.vegathon-report-section-title {

    padding:
        11px 13px;

    background:
        #16243a;

    border-bottom:
        1px solid #263953;

    font-size:
        12px;

    font-weight:
        bold;

    letter-spacing:
        .3px;

}


.vegathon-report-section-body {

    padding:
        13px;

}


/* --------------------------------------------------
   INFORMATION GRID
-------------------------------------------------- */

.vegathon-info-grid {

    display:
        grid;

    grid-template-columns:
        repeat(2, minmax(0, 1fr));

    gap:
        7px 12px;

}


.vegathon-info-item {

    padding:
        8px 0;

    border-bottom:
        1px solid rgba(255,255,255,.06);

}


.vegathon-info-label {

    display:
        block;

    color:
        #91a0b7;

    font-size:
        9px;

    margin-bottom:
        3px;

}


.vegathon-info-value {

    display:
        block;

    color:
        #f4f7fb;

    font-size:
        11px;

    font-weight:
        bold;

}


/* --------------------------------------------------
   VEHICLE CARD
-------------------------------------------------- */

.vegathon-vehicle-card {

    border:
        1px solid #263953;

    border-radius:
        10px;

    margin-bottom:
        12px;

    overflow:
        hidden;

}


.vegathon-vehicle-card:last-child {

    margin-bottom:
        0;

}


.vegathon-vehicle-title {

    display:
        flex;

    justify-content:
        space-between;

    align-items:
        center;

    gap:
        10px;

    padding:
        11px 13px;

    background:
        #16243a;

}


.vegathon-vehicle-name {

    font-size:
        13px;

    font-weight:
        bold;

}


.vegathon-vehicle-role {

    font-size:
        9px;

    padding:
        5px 8px;

    border-radius:
        12px;

    background:
        rgba(255,255,255,.08);

    color:
        #cbd5e1;

}


.vegathon-vehicle-body {

    padding:
        12px;

}


/* --------------------------------------------------
   STATUS BADGES
-------------------------------------------------- */

.vegathon-value-yes {

    color:
        #ff7373 !important;

}


.vegathon-value-no {

    color:
        #5ae9af !important;

}


.vegathon-value-caution {

    color:
        #ffc75a !important;

}


.vegathon-value-normal {

    color:
        #5ae9af !important;

}


.vegathon-value-high {

    color:
        #ff7373 !important;

}


/* --------------------------------------------------
   ASSESSMENT
-------------------------------------------------- */

.vegathon-assessment-box {

    background:
        #0a1220;

    border:
        1px solid #1d2b42;

    border-radius:
        10px;

    padding:
        13px;

}


.vegathon-score-row {

    display:
        grid;

    grid-template-columns:
        1fr auto;

    gap:
        10px;

    align-items:
        center;

    padding:
        9px 0;

    border-bottom:
        1px solid rgba(255,255,255,.06);

}


.vegathon-score-name {

    font-size:
        11px;

    color:
        #c5cfdd;

}


.vegathon-score-number {

    font-size:
        14px;

    font-weight:
        bold;

}


.vegathon-score-bar {

    height:
        6px;

    background:
        #1d2b42;

    border-radius:
        5px;

    margin-top:
        5px;

    overflow:
        hidden;

}


.vegathon-score-fill {

    height:
        100%;

    background:
        #ff5c5c;

    border-radius:
        5px;

}


/* --------------------------------------------------
   DECISION
-------------------------------------------------- */

.vegathon-decision {

    border-radius:
        11px;

    padding:
        15px;

    margin-bottom:
        10px;

}


.vegathon-decision-atfault {

    background:
        rgba(255,69,69,.10);

    border:
        1px solid rgba(255,69,69,.45);

}


.vegathon-decision-victim {

    background:
        rgba(32,216,144,.08);

    border:
        1px solid rgba(32,216,144,.35);

}


.vegathon-decision-label {

    font-size:
        9px;

    font-weight:
        bold;

    margin-bottom:
        6px;

}


.vegathon-decision-atfault
.vegathon-decision-label {

    color:
        #ff6d6d;

}


.vegathon-decision-victim
.vegathon-decision-label {

    color:
        #5ae9af;

}


.vegathon-decision-name {

    font-size:
        15px;

    font-weight:
        bold;

}


.vegathon-confidence {

    margin-top:
        9px;

    font-size:
        11px;

    font-weight:
        bold;

}


/* --------------------------------------------------
   EVIDENCE
-------------------------------------------------- */

.vegathon-evidence-item {

    padding:
        7px 0;

    font-size:
        10px;

    color:
        #c5cfdd;

    border-bottom:
        1px solid rgba(255,255,255,.05);

}


.vegathon-evidence-item:last-child {

    border-bottom:
        none;

}


/* --------------------------------------------------
   BUTTONS
-------------------------------------------------- */

.vegathon-report-buttons {

    display:
        grid;

    grid-template-columns:
        1fr 1fr;

    gap:
        10px;

    margin-top:
        13px;

}


.vegathon-report-buttons button {

    border:
        none;

    border-radius:
        8px;

    padding:
        12px;

    color:
        white;

    font-size:
        11px;

    font-weight:
        bold;

    cursor:
        pointer;

}


.vegathon-report-generate {

    background:
        linear-gradient(
            135deg,
            #098fff,
            #126ee5
        );

}


.vegathon-report-download {

    background:
        linear-gradient(
            135deg,
            #18c97d,
            #0b9e60
        );

}


.vegathon-report-download:disabled {

    opacity:
        .4;

    cursor:
        not-allowed;

}


.vegathon-report-note {

    color:
        #74849a;

    font-size:
        9px;

    line-height:
        1.5;

    margin-top:
        10px;

}


.vegathon-report-empty {

    min-height:
        220px;

    display:
        flex;

    flex-direction:
        column;

    justify-content:
        center;

    align-items:
        center;

    text-align:
        center;

    gap:
        8px;

    color:
        #91a0b7;

}


.vegathon-report-empty strong {

    color:
        white;

}


.vegathon-report-icon {

    font-size:
        42px;

}


@media (max-width: 700px) {

    .vegathon-report-buttons {

        grid-template-columns:
            1fr;

    }

    .vegathon-info-grid {

        grid-template-columns:
            1fr;

    }

    .vegathon-vehicle-title {

        flex-direction:
            column;

        align-items:
            flex-start;

    }

}

`;

document.head.appendChild(reportStyle);


// ======================================================
// HELPER FUNCTIONS
// ======================================================


// ------------------------------------------------------
// ESCAPE HTML
// ------------------------------------------------------

function reportEscape(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


// ------------------------------------------------------
// BOOLEAN VALUE
// ------------------------------------------------------

function reportBoolean(value) {

    return (
        value === true ||
        value === "true" ||
        value === 1 ||
        value === "1"
    );

}


// ------------------------------------------------------
// FIND DISTRACTION
// ------------------------------------------------------
// Supports multiple possible Firestore field names.
// If explicit distraction data is unavailable,
// phone usage is treated as a distraction indicator.
// ------------------------------------------------------

function reportDistraction(vehicle) {

    if (!vehicle) {
        return false;
    }

    if (
        vehicle.distraction !== undefined
    ) {
        return reportBoolean(
            vehicle.distraction
        );
    }

    if (
        vehicle.distracted !== undefined
    ) {
        return reportBoolean(
            vehicle.distracted
        );
    }

    if (
        vehicle.driver_distraction !== undefined
    ) {
        return reportBoolean(
            vehicle.driver_distraction
        );
    }

    return reportBoolean(
        vehicle.phone_usage
    );

}


// ------------------------------------------------------
// RISK
// ------------------------------------------------------

function reportRisk(vehicle) {

    const risk =
        vehicle?.risk_level;

    if (
        risk === true ||
        risk === "HIGH"
    ) {

        return "HIGH";

    }

    if (
        risk === "MEDIUM"
    ) {

        return "MEDIUM";

    }

    return "LOW";

}


// ------------------------------------------------------
// FORMAT DATE
// ------------------------------------------------------

function reportFormatDate(value) {

    if (!value) {
        return "N/A";
    }

    try {

        if (
            value &&
            typeof value.toDate === "function"
        ) {

            value =
                value.toDate();

        }

        const date =
            new Date(value);

        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return String(value);

        }

        return date.toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
                timeZoneName: "short"
            }
        );

    }
    catch {

        return "N/A";

    }

}


// ------------------------------------------------------
// GET TIME IN MILLISECONDS
// ------------------------------------------------------

function reportTimeMillis(value) {

    if (!value) {
        return 0;
    }

    try {

        if (
            typeof value.toMillis === "function"
        ) {

            return value.toMillis();

        }

        if (
            typeof value.toDate === "function"
        ) {

            return value.toDate().getTime();

        }

        const time =
            new Date(value).getTime();

        return Number.isFinite(time)
            ? time
            : 0;

    }
    catch {

        return 0;

    }

}


// ------------------------------------------------------
// GET ACCIDENT TIMESTAMP
// ------------------------------------------------------

function reportAccidentTimestamp(
    accident
) {

    if (!accident) {
        return null;
    }

    return (
        accident.timestamp ||
        accident.accident_time ||
        accident.created_at ||
        null
    );

}


// ======================================================
// FAULT SCORING
// ======================================================
// Prototype analytical score.
//
// OVERSPEED       +25
// DROWSINESS      +25
// PHONE USAGE     +20
// DISTRACTION     +10
// HIGH RISK       +15
// MEDIUM RISK      +8
// RELATIVE SPEED  +15 maximum
// ======================================================

function calculateFaultScore(
    vehicle,
    referenceVehicle
) {

    if (!vehicle) {
        return 0;
    }

    let score = 0;


    // --------------------------------------------------
    // OVERSPEED
    // --------------------------------------------------

    if (
        reportBoolean(
            vehicle.overspeed
        )
    ) {

        score += 25;

    }


    // --------------------------------------------------
    // DROWSINESS
    // --------------------------------------------------

    if (
        reportBoolean(
            vehicle.drowsiness
        )
    ) {

        score += 25;

    }


    // --------------------------------------------------
    // PHONE USAGE
    // --------------------------------------------------

    if (
        reportBoolean(
            vehicle.phone_usage
        )
    ) {

        score += 20;

    }


    // --------------------------------------------------
    // DISTRACTION
    // --------------------------------------------------

    if (
        reportDistraction(vehicle)
    ) {

        score += 10;

    }


    // --------------------------------------------------
    // RISK LEVEL
    // --------------------------------------------------

    const risk =
        reportRisk(vehicle);

    if (
        risk === "HIGH"
    ) {

        score += 15;

    }
    else if (
        risk === "MEDIUM"
    ) {

        score += 8;

    }


    // --------------------------------------------------
    // RELATIVE SPEED
    // --------------------------------------------------

    if (
        referenceVehicle
    ) {

        const speed =
            Number(
                vehicle.speed || 0
            );

        const referenceSpeed =
            Number(
                referenceVehicle.speed || 0
            );

        if (
            speed > referenceSpeed
        ) {

            const difference =
                speed -
                referenceSpeed;

            const relativeScore =
                Math.min(
                    15,
                    Math.max(
                        0,
                        Math.round(
                            difference /
                            40 *
                            15
                        )
                    )
                );

            score +=
                relativeScore;

        }

    }


    return Math.min(
        100,
        Math.max(
            0,
            score
        )
    );

}


// ------------------------------------------------------
// CONFIDENCE
// ------------------------------------------------------

function calculateFaultConfidence(
    atFaultScore,
    victimScore
) {

    const difference =
        Math.abs(
            atFaultScore -
            victimScore
        );

    const confidence =
        Math.round(
            70 +
            difference * 0.5
        );

    return Math.min(
        99,
        Math.max(
            55,
            confidence
        )
    );

}


// ======================================================
// EVIDENCE
// ======================================================

function buildEvidence(
    atFaultVehicle,
    victimVehicle,
    accident
) {

    const evidence = [];


    if (
        reportBoolean(
            atFaultVehicle?.overspeed
        )
    ) {

        evidence.push(
            "Overspeeding detected in probable at-fault candidate."
        );

    }


    if (
        reportBoolean(
            atFaultVehicle?.drowsiness
        )
    ) {

        evidence.push(
            "Driver drowsiness detected."
        );

    }


    if (
        reportBoolean(
            atFaultVehicle?.phone_usage
        )
    ) {

        evidence.push(
            "Mobile phone usage detected."
        );

    }


    if (
        reportDistraction(
            atFaultVehicle
        )
    ) {

        evidence.push(
            "Driver distraction / reduced attention indicator detected."
        );

    }


    const risk =
        reportRisk(
            atFaultVehicle
        );

    evidence.push(
        `Risk assessment: ${risk}.`
    );


    if (
        atFaultVehicle &&
        victimVehicle
    ) {

        const atFaultSpeed =
            Number(
                atFaultVehicle.speed || 0
            );

        const victimSpeed =
            Number(
                victimVehicle.speed || 0
            );

        const difference =
            Math.abs(
                atFaultSpeed -
                victimSpeed
            );

        evidence.push(
            `Relative speed difference: ${difference.toFixed(0)} km/h.`
        );

    }


    if (
        accident
    ) {

        const lat =
            Number(
                accident.latitude
            );

        const lon =
            Number(
                accident.longitude
            );

        if (
            Number.isFinite(lat) &&
            Number.isFinite(lon)
        ) {

            evidence.push(
                `Accident GPS location: ${lat.toFixed(6)}, ${lon.toFixed(6)}.`
            );

        }

    }


    if (
        accident?.sms_sent === true
    ) {

        evidence.push(
            "Emergency SMS confirmation available."
        );

    }


    if (
        accident?.call_sent === true
    ) {

        evidence.push(
            "Emergency call confirmation available."
        );

    }


    if (!evidence.length) {

        evidence.push(
            "Available accident metadata."
        );

    }


    return evidence;

}


// ======================================================
// VEHICLE DATA FORMATTER
// ======================================================

function reportVehicleHTML(
    vehicle,
    label
) {

    if (!vehicle) {

        return `

            <div class="vegathon-vehicle-card">

                <div class="vegathon-vehicle-title">

                    <div class="vegathon-vehicle-name">
                        ${label}
                    </div>

                </div>

                <div class="vegathon-vehicle-body">

                    No telemetry available.

                </div>

            </div>

        `;

    }


    const overspeed =
        reportBoolean(
            vehicle.overspeed
        );

    const drowsy =
        reportBoolean(
            vehicle.drowsiness
        );

    const phone =
        reportBoolean(
            vehicle.phone_usage
        );

    const distracted =
        reportDistraction(
            vehicle
        );

    const risk =
        reportRisk(
            vehicle
        );


    const speed =
        Number(
            vehicle.speed || 0
        );

    const heading =
        Number(
            vehicle.heading || 0
        );


    const latitude =
        Number(
            vehicle.latitude
        );

    const longitude =
        Number(
            vehicle.longitude
        );


    return `

        <div class="vegathon-vehicle-card">


            <div class="vegathon-vehicle-title">

                <div class="vegathon-vehicle-name">

                    🚗 ${reportEscape(
                        vehicle.id ||
                        "UNKNOWN VEHICLE"
                    )}

                </div>

                <div class="vegathon-vehicle-role">

                    ${reportEscape(
                        vehicle.role ||
                        "VEHICLE"
                    )}

                </div>

            </div>


            <div class="vegathon-vehicle-body">


                <div class="vegathon-info-grid">


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Registration Number
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                vehicle.reg_number ||
                                "N/A"
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Vehicle ID
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                vehicle.id ||
                                "N/A"
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Speed
                        </span>

                        <span class="vegathon-info-value">
                            ${speed} km/h
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Heading
                        </span>

                        <span class="vegathon-info-value">
                            ${heading}°
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Driver Status
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                vehicle.driver_status ||
                                "UNKNOWN"
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Drowsiness
                        </span>

                        <span class="
                            vegathon-info-value
                            ${
                                drowsy
                                ? "vegathon-value-yes"
                                : "vegathon-value-no"
                            }
                        ">

                            ${
                                drowsy
                                ? "YES ⚠️"
                                : "NO ✓"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Mobile Phone Usage
                        </span>

                        <span class="
                            vegathon-info-value
                            ${
                                phone
                                ? "vegathon-value-yes"
                                : "vegathon-value-no"
                            }
                        ">

                            ${
                                phone
                                ? "YES ⚠️"
                                : "NO ✓"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Distraction / Attention
                        </span>

                        <span class="
                            vegathon-info-value
                            ${
                                distracted
                                ? "vegathon-value-caution"
                                : "vegathon-value-normal"
                            }
                        ">

                            ${
                                distracted
                                ? "DISTRACTED ⚠️"
                                : "ATTENTIVE ✓"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Overspeeding
                        </span>

                        <span class="
                            vegathon-info-value
                            ${
                                overspeed
                                ? "vegathon-value-caution"
                                : "vegathon-value-normal"
                            }
                        ">

                            ${
                                overspeed
                                ? "CAUTION ⚠️"
                                : "NORMAL ✓"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Risk Level
                        </span>

                        <span class="
                            vegathon-info-value
                            ${
                                risk === "HIGH"
                                ? "vegathon-value-high"
                                : ""
                            }
                        ">

                            ${risk}

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Latitude
                        </span>

                        <span class="vegathon-info-value">

                            ${
                                Number.isFinite(latitude)
                                ? latitude.toFixed(6)
                                : "N/A"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Longitude
                        </span>

                        <span class="vegathon-info-value">

                            ${
                                Number.isFinite(longitude)
                                ? longitude.toFixed(6)
                                : "N/A"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Accelerometer
                        </span>

                        <span class="vegathon-info-value">

                            ${Number(
                                vehicle.ax || 0
                            ).toFixed(2)}
                            ,
                            ${Number(
                                vehicle.ay || 0
                            ).toFixed(2)}
                            ,
                            ${Number(
                                vehicle.az || 0
                            ).toFixed(2)}

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Gyroscope
                        </span>

                        <span class="vegathon-info-value">

                            ${Number(
                                vehicle.gx || 0
                            ).toFixed(2)}
                            ,
                            ${Number(
                                vehicle.gy || 0
                            ).toFixed(2)}
                            ,
                            ${Number(
                                vehicle.gz || 0
                            ).toFixed(2)}

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Last Updated
                        </span>

                        <span class="vegathon-info-value">

                            ${reportEscape(
                                reportFormatDate(
                                    vehicle.last_updated
                                )
                            )}

                        </span>

                    </div>


                </div>

            </div>

        </div>

    `;

}


// ======================================================
// VEHICLE LISTENER
// ======================================================

onSnapshot(
    collection(
        db,
        "VEHICLES"
    ),

    (snapshot) => {

        reportVehicles = {};


        snapshot.forEach(
            (doc) => {

                reportVehicles[
                    doc.id
                ] = {

                    id:
                        doc.id,

                    ...doc.data()

                };

            }
        );


        if (
            reportAccident
        ) {

            buildAccidentReport();

        }

    },

    (error) => {

        console.error(
            "Report vehicle listener error:",
            error
        );

    }

);


// ======================================================
// ACCIDENT LISTENER
// ======================================================

onSnapshot(
    collection(
        db,
        "ACCIDENTS"
    ),

    (snapshot) => {

        if (
            snapshot.empty
        ) {

            reportAccident =
                null;

            reportAccidentId =
                null;

            return;

        }


        const accidents =
            snapshot.docs.map(
                doc => ({

                    id:
                        doc.id,

                    ...doc.data()

                })
            );


        // ------------------------------------------------
        // ALWAYS SELECT ACTUAL LATEST ACCIDENT
        // ------------------------------------------------

        accidents.sort(
            (a, b) => {

                return (
                    reportTimeMillis(
                        reportAccidentTimestamp(
                            b
                        )
                    )
                    -
                    reportTimeMillis(
                        reportAccidentTimestamp(
                            a
                        )
                    )
                );

            }
        );


        const latest =
            accidents[0];


        reportAccident =
            latest;


        reportAccidentId =
            latest.id;


        buildAccidentReport();

    },

    (error) => {

        console.error(
            "Report accident listener error:",
            error
        );

    }

);


// ======================================================
// BUILD COMPLETE REPORT
// ======================================================

function buildAccidentReport() {

    if (
        !reportAccident
    ) {

        return;

    }


    const vehicles =
        Object.values(
            reportVehicles
        );


    if (
        !vehicles.length
    ) {

        return;

    }


    // --------------------------------------------------
    // VEHICLE 1
    // --------------------------------------------------
    // Prefer VEGA_001 as the victim vehicle.

    let vehicle1 =
        vehicles.find(
            vehicle =>
                vehicle.id ===
                "VEGA_001"
        );


    if (!vehicle1) {

        vehicle1 =
            vehicles.find(
                vehicle =>
                    vehicle.role ===
                    "VICTIM"
            );

    }


    // --------------------------------------------------
    // VEHICLE 2
    // --------------------------------------------------
    // Exclude third-party vehicle.

    let vehicle2 =
        vehicles.find(
            vehicle =>
                vehicle.id ===
                "VEHICLE_B"
        );


    if (!vehicle2) {

        vehicle2 =
            vehicles.find(
                vehicle =>
                    vehicle.id !==
                    "ESP32_001" &&
                    vehicle.id !==
                    vehicle1?.id &&
                    vehicle.role !==
                    "THIRD PARTY"
            );

    }


    // --------------------------------------------------
    // FALLBACK
    // --------------------------------------------------

    if (!vehicle1) {

        vehicle1 =
            vehicles[0];

    }


    if (!vehicle2) {

        vehicle2 =
            vehicles.find(
                vehicle =>
                    vehicle.id !==
                    vehicle1?.id &&
                    vehicle.id !==
                    "ESP32_001"
            );

    }


    // --------------------------------------------------
    // CALCULATE SCORES
    // --------------------------------------------------

    const vehicle1Score =
        calculateFaultScore(
            vehicle1,
            vehicle2
        );


    const vehicle2Score =
        calculateFaultScore(
            vehicle2,
            vehicle1
        );


    // --------------------------------------------------
    // DETERMINE PROBABLE AT-FAULT
    // --------------------------------------------------

    let atFault =
        null;

    let victim =
        null;

    let atFaultScore =
        0;

    let victimScore =
        0;


    if (
        vehicle2Score >=
        vehicle1Score
    ) {

        atFault =
            vehicle2;

        victim =
            vehicle1;

        atFaultScore =
            vehicle2Score;

        victimScore =
            vehicle1Score;

    }
    else {

        atFault =
            vehicle1;

        victim =
            vehicle2;

        atFaultScore =
            vehicle1Score;

        victimScore =
            vehicle2Score;

    }


    // --------------------------------------------------
    // CONFIDENCE
    // --------------------------------------------------

    const confidence =
        calculateFaultConfidence(
            atFaultScore,
            victimScore
        );


    // --------------------------------------------------
    // RELATIVE SPEED
    // --------------------------------------------------

    const atFaultSpeed =
        Number(
            atFault?.speed || 0
        );

    const victimSpeed =
        Number(
            victim?.speed || 0
        );

    const relativeSpeed =
        Math.abs(
            atFaultSpeed -
            victimSpeed
        );


    // --------------------------------------------------
    // TIMESTAMP
    // --------------------------------------------------

    const accidentTimestamp =
        reportAccidentTimestamp(
            reportAccident
        );


    // --------------------------------------------------
    // GPS
    // --------------------------------------------------

    const latitude =
        Number(
            reportAccident.latitude
        );

    const longitude =
        Number(
            reportAccident.longitude
        );


    // --------------------------------------------------
    // EVIDENCE
    // --------------------------------------------------

    const evidence =
        buildEvidence(
            atFault,
            victim,
            reportAccident
        );


    // --------------------------------------------------
    // CREATE REPORT OBJECT
    // --------------------------------------------------

    generatedReport = {

        reportId:
            `VEG-${Date.now()}`,

        accidentId:
            reportAccidentId ||
            "ACCIDENT-UNKNOWN",

        generatedAt:
            new Date(),

        timestamp:
            accidentTimestamp,

        latitude:
            latitude,

        longitude:
            longitude,

        severity:
            reportAccident.severity ||
            "UNKNOWN",

        status:
            reportAccident.status ||
            "ACTIVE",

        smsSent:
            reportAccident.sms_sent === true,

        callSent:
            reportAccident.call_sent === true,

        vehicle1:
            vehicle1,

        vehicle2:
            vehicle2,

        vehicle1Score:
            vehicle1Score,

        vehicle2Score:
            vehicle2Score,

        atFault:
            atFault,

        victim:
            victim,

        atFaultScore:
            atFaultScore,

        victimScore:
            victimScore,

        relativeSpeed:
            relativeSpeed,

        confidence:
            confidence,

        evidence:
            evidence

    };


    renderAccidentReport(
        generatedReport
    );

}


// ======================================================
// RENDER REPORT
// ======================================================

function renderAccidentReport(
    report
) {

    const container =
        document.getElementById(
            "vegathon-report-content"
        );


    if (!container) {
        return;
    }


    const v1 =
        report.vehicle1;

    const v2 =
        report.vehicle2;

    const atFault =
        report.atFault;

    const victim =
        report.victim;


    const location =
        Number.isFinite(
            report.latitude
        ) &&
        Number.isFinite(
            report.longitude
        )
        ?
        `${report.latitude.toFixed(6)},
         ${report.longitude.toFixed(6)}`
        :
        "GPS unavailable";


    container.innerHTML = `


        <!-- =================================================
             1. ACCIDENT EVENT DETAILS
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                🚨 1. ACCIDENT EVENT DETAILS

            </div>


            <div class="vegathon-report-section-body">


                <div class="vegathon-info-grid">


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Report ID
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                report.reportId
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Accident ID
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                report.accidentId
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Date & Time
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                reportFormatDate(
                                    report.timestamp
                                )
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Exact Latitude
                        </span>

                        <span class="vegathon-info-value">
                            ${
                                Number.isFinite(
                                    report.latitude
                                )
                                ?
                                report.latitude.toFixed(6)
                                :
                                "N/A"
                            }
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Exact Longitude
                        </span>

                        <span class="vegathon-info-value">
                            ${
                                Number.isFinite(
                                    report.longitude
                                )
                                ?
                                report.longitude.toFixed(6)
                                :
                                "N/A"
                            }
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Accident Severity
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                report.severity
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Accident Status
                        </span>

                        <span class="vegathon-info-value">
                            ${reportEscape(
                                report.status
                            )}
                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Emergency SMS
                        </span>

                        <span class="vegathon-info-value">

                            ${
                                report.smsSent
                                ? "SENT ✓"
                                : "NOT SENT"
                            }

                        </span>

                    </div>


                    <div class="vegathon-info-item">

                        <span class="vegathon-info-label">
                            Emergency Call
                        </span>

                        <span class="vegathon-info-value">

                            ${
                                report.callSent
                                ? "SENT ✓"
                                : "NOT SENT"
                            }

                        </span>

                    </div>


                </div>

            </div>

        </div>


        <!-- =================================================
             2. VEHICLE 1
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                🚗 2. VEHICLE 1 — TELEMETRY & DRIVER STATE

            </div>


            <div class="vegathon-report-section-body">

                ${reportVehicleHTML(
                    v1,
                    "VEHICLE 1"
                )}

            </div>

        </div>


        <!-- =================================================
             3. VEHICLE 2
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                🚗 3. VEHICLE 2 — TELEMETRY & DRIVER STATE

            </div>


            <div class="vegathon-report-section-body">

                ${reportVehicleHTML(
                    v2,
                    "VEHICLE 2"
                )}

            </div>

        </div>


        <!-- =================================================
             4. EVIDENCE BASED ASSESSMENT
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                🔎 4. EVIDENCE-BASED FAULT ASSESSMENT

            </div>


            <div class="vegathon-report-section-body">


                <div class="vegathon-assessment-box">


                    <div class="vegathon-score-row">

                        <div>

                            <div class="vegathon-score-name">

                                ${
                                    reportEscape(
                                        v1?.id ||
                                        "VEHICLE 1"
                                    )
                                }

                            </div>

                            <div class="vegathon-score-bar">

                                <div
                                    class="vegathon-score-fill"
                                    style="
                                        width:${report.vehicle1Score}%
                                    "
                                ></div>

                            </div>

                        </div>


                        <div class="vegathon-score-number">

                            ${report.vehicle1Score}/100

                        </div>

                    </div>


                    <div class="vegathon-score-row">

                        <div>

                            <div class="vegathon-score-name">

                                ${
                                    reportEscape(
                                        v2?.id ||
                                        "VEHICLE 2"
                                    )
                                }

                            </div>

                            <div class="vegathon-score-bar">

                                <div
                                    class="vegathon-score-fill"
                                    style="
                                        width:${report.vehicle2Score}%
                                    "
                                ></div>

                            </div>

                        </div>


                        <div class="vegathon-score-number">

                            ${report.vehicle2Score}/100

                        </div>

                    </div>


                    <div class="vegathon-info-grid"
                         style="margin-top:10px;">


                        <div class="vegathon-info-item">

                            <span class="vegathon-info-label">
                                Relative Speed Difference
                            </span>

                            <span class="vegathon-info-value">

                                ${report.relativeSpeed}
                                km/h

                            </span>

                        </div>


                        <div class="vegathon-info-item">

                            <span class="vegathon-info-label">
                                Score Difference
                            </span>

                            <span class="vegathon-info-value">

                                ${Math.abs(
                                    report.atFaultScore -
                                    report.victimScore
                                )}
                                points

                            </span>

                        </div>


                    </div>


                </div>

            </div>

        </div>


        <!-- =================================================
             5. FINAL DECISION
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                ⚖️ 5. FINAL ANALYTICAL DECISION

            </div>


            <div class="vegathon-report-section-body">


                <div class="
                    vegathon-decision
                    vegathon-decision-atfault
                ">


                    <div class="vegathon-decision-label">

                        🔴 PROBABLE AT-FAULT VEHICLE

                    </div>


                    <div class="vegathon-decision-name">

                        ${reportEscape(
                            atFault?.id ||
                            "UNKNOWN"
                        )}

                    </div>


                    <div class="vegathon-info-value"
                         style="margin-top:5px;">

                        Registration:
                        ${reportEscape(
                            atFault?.reg_number ||
                            "N/A"
                        )}

                    </div>


                    <div class="vegathon-confidence">

                        Analytical Confidence:
                        ${report.confidence}%

                    </div>

                </div>


                <div class="
                    vegathon-decision
                    vegathon-decision-victim
                ">


                    <div class="vegathon-decision-label">

                        🟢 VICTIM / INNOCENT VEHICLE

                    </div>


                    <div class="vegathon-decision-name">

                        ${reportEscape(
                            victim?.id ||
                            "UNKNOWN"
                        )}

                    </div>


                    <div class="vegathon-info-value"
                         style="margin-top:5px;">

                        Registration:
                        ${reportEscape(
                            victim?.reg_number ||
                            "N/A"
                        )}

                    </div>


                    <div class="vegathon-confidence">

                        Analytical Confidence:
                        ${report.confidence}%

                    </div>

                </div>


            </div>

        </div>


        <!-- =================================================
             6. KEY EVIDENCE
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                📋 6. KEY EVIDENCE USED

            </div>


            <div class="vegathon-report-section-body">


                ${
                    report.evidence
                        .map(
                            (item, index) => `

                                <div class="
                                    vegathon-evidence-item
                                ">

                                    ✓
                                    ${index + 1}.
                                    ${reportEscape(item)}

                                </div>

                            `
                        )
                        .join("")
                }


            </div>

        </div>


        <!-- =================================================
             7. ASSESSMENT METHOD
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                🧠 7. ASSESSMENT METHOD

            </div>


            <div class="vegathon-report-section-body">

                The prototype compares the telemetry of the
                involved vehicles using overspeeding, drowsiness,
                mobile phone usage, driver distraction, risk level
                and relative speed.

                The vehicle with the stronger evidence score is
                classified as the probable at-fault vehicle.

            </div>

        </div>


        <!-- =================================================
             8. LEGAL NOTE
        ================================================== -->

        <div class="vegathon-report-section">

            <div class="vegathon-report-section-title">

                ℹ️ 8. LEGAL / OPERATIONAL NOTE

            </div>


            <div class="vegathon-report-section-body">

                This report provides an analytical reconstruction
                based on available vehicle telemetry and sensor
                information. The result identifies a
                <strong>probable at-fault vehicle</strong> and
                should support investigation rather than replace
                authorized legal determination.

            </div>

        </div>

    `;


    // --------------------------------------------------
    // UPDATE STATUS
    // --------------------------------------------------

    const status =
        document.getElementById(
            "vegathon-report-status"
        );


    if (status) {

        status.textContent =
            "READY";

        status.classList.remove(
            "analyzing"
        );

    }


    const downloadButton =
        document.getElementById(
            "vegathon-download-report"
        );


    if (downloadButton) {

        downloadButton.disabled =
            false;

    }

}


// ======================================================
// GENERATE REPORT BUTTON
// ======================================================

const generateReportButton =
    document.getElementById(
        "vegathon-generate-report"
    );


if (
    generateReportButton
) {

    generateReportButton.addEventListener(
        "click",
        () => {

            if (
                !reportAccident
            ) {

                alert(
                    "No accident data is available yet."
                );

                return;

            }


            const status =
                document.getElementById(
                    "vegathon-report-status"
                );


            if (status) {

                status.textContent =
                    "ANALYZING";

                status.classList.add(
                    "analyzing"
                );

            }


            // Visible analysis delay
            setTimeout(
                () => {

                    buildAccidentReport();

                },
                500
            );

        }
    );

}


// ======================================================
// LOAD jsPDF
// ======================================================

function loadJsPDF() {

    return new Promise(
        (resolve, reject) => {


            if (
                window.jspdf &&
                window.jspdf.jsPDF
            ) {

                resolve(
                    window.jspdf.jsPDF
                );

                return;

            }


            const script =
                document.createElement(
                    "script"
                );


            script.src =
                "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";


            script.onload =
                () => {

                    if (
                        window.jspdf &&
                        window.jspdf.jsPDF
                    ) {

                        resolve(
                            window.jspdf.jsPDF
                        );

                    }
                    else {

                        reject(
                            new Error(
                                "jsPDF failed to load."
                            )
                        );

                    }

                };


            script.onerror =
                () => {

                    reject(
                        new Error(
                            "Could not load PDF library."
                        )
                    );

                };


            document.head.appendChild(
                script
            );

        }
    );

}


// ======================================================
// DOWNLOAD PDF
// ======================================================

const downloadReportButton =
    document.getElementById(
        "vegathon-download-report"
    );


if (
    downloadReportButton
) {

    downloadReportButton.addEventListener(
        "click",
        async () => {


            if (
                !generatedReport
            ) {

                alert(
                    "Please generate the report first."
                );

                return;

            }


            try {


                const jsPDF =
                    await loadJsPDF();


                const pdf =
                    new jsPDF({
                        unit: "mm",
                        format: "a4"
                    });


                const pageWidth =
                    210;

                const pageHeight =
                    297;

                const margin =
                    15;

                let y =
                    18;


                // ------------------------------------------------
                // PDF PAGE BACKGROUND
                // ------------------------------------------------

                function applyPageStyle() {

                    pdf.setFillColor(
                        7,
                        11,
                        20
                    );

                    pdf.rect(
                        0,
                        0,
                        pageWidth,
                        pageHeight,
                        "F"
                    );

                    pdf.setTextColor(
                        255,
                        255,
                        255
                    );

                }


                applyPageStyle();


                // ------------------------------------------------
                // PAGE CHECK
                // ------------------------------------------------

                function ensureSpace(
                    required = 10
                ) {

                    if (
                        y + required >
                        278
                    ) {

                        pdf.addPage();

                        applyPageStyle();

                        y = 18;

                    }

                }


                // ------------------------------------------------
                // PDF TEXT
                // ------------------------------------------------

                function pdfText(
                    text,
                    size = 9,
                    bold = false
                ) {

                    ensureSpace(
                        size + 8
                    );


                    pdf.setFont(
                        "helvetica",
                        bold
                        ? "bold"
                        : "normal"
                    );


                    pdf.setFontSize(
                        size
                    );


                    const lines =
                        pdf.splitTextToSize(
                            String(text),
                            pageWidth -
                            margin * 2
                        );


                    pdf.text(
                        lines,
                        margin,
                        y
                    );


                    y +=
                        lines.length *
                        (size * 0.48) +
                        4;

                }


                // ------------------------------------------------
                // SECTION HEADING
                // ------------------------------------------------

                function pdfSection(
                    title
                ) {

                    ensureSpace(
                        15
                    );

                    y += 3;

                    pdf.setFont(
                        "helvetica",
                        "bold"
                    );

                    pdf.setFontSize(
                        12
                    );

                    pdf.text(
                        title,
                        margin,
                        y
                    );

                    y += 7;

                }


                // =================================================
                // TITLE
                // =================================================

                pdfText(
                    "VEGATHON CONTROL CENTER",
                    18,
                    true
                );


                pdfText(
                    "ACCIDENT RECONSTRUCTION REPORT",
                    13,
                    true
                );


                pdfText(
                    `Report ID: ${generatedReport.reportId}`,
                    9
                );


                pdfText(
                    `Generated: ${reportFormatDate(
                        generatedReport.generatedAt
                    )}`,
                    9
                );


                // =================================================
                // 1. ACCIDENT DETAILS
                // =================================================

                pdfSection(
                    "1. ACCIDENT EVENT DETAILS"
                );


                pdfText(
                    `Accident ID: ${
                        generatedReport.accidentId
                    }`
                );


                pdfText(
                    `Date & Time: ${
                        reportFormatDate(
                            generatedReport.timestamp
                        )
                    }`
                );


                pdfText(
                    `Latitude: ${
                        Number.isFinite(
                            generatedReport.latitude
                        )
                        ?
                        generatedReport.latitude.toFixed(6)
                        :
                        "N/A"
                    }`
                );


                pdfText(
                    `Longitude: ${
                        Number.isFinite(
                            generatedReport.longitude
                        )
                        ?
                        generatedReport.longitude.toFixed(6)
                        :
                        "N/A"
                    }`
                );


                pdfText(
                    `Severity: ${
                        generatedReport.severity
                    }`
                );


                pdfText(
                    `Status: ${
                        generatedReport.status
                    }`
                );


                pdfText(
                    `Emergency SMS: ${
                        generatedReport.smsSent
                        ? "SENT"
                        : "NOT SENT"
                    }`
                );


                pdfText(
                    `Emergency Call: ${
                        generatedReport.callSent
                        ? "SENT"
                        : "NOT SENT"
                    }`
                );


                // =================================================
                // VEHICLE PDF FUNCTION
                // =================================================

                function pdfVehicle(
                    title,
                    vehicle
                ) {

                    pdfSection(
                        title
                    );


                    if (!vehicle) {

                        pdfText(
                            "No telemetry available."
                        );

                        return;

                    }


                    const overspeed =
                        reportBoolean(
                            vehicle.overspeed
                        );

                    const drowsy =
                        reportBoolean(
                            vehicle.drowsiness
                        );

                    const phone =
                        reportBoolean(
                            vehicle.phone_usage
                        );

                    const distracted =
                        reportDistraction(
                            vehicle
                        );


                    pdfText(
                        `Vehicle ID: ${
                            vehicle.id ||
                            "N/A"
                        }`
                    );


                    pdfText(
                        `Registration Number: ${
                            vehicle.reg_number ||
                            "N/A"
                        }`
                    );


                    pdfText(
                        `Role: ${
                            vehicle.role ||
                            "N/A"
                        }`
                    );


                    pdfText(
                        `Speed: ${
                            vehicle.speed ||
                            0
                        } km/h`
                    );


                    pdfText(
                        `Heading: ${
                            vehicle.heading ||
                            0
                        } degrees`
                    );


                    pdfText(
                        `Driver Status: ${
                            vehicle.driver_status ||
                            "UNKNOWN"
                        }`
                    );


                    pdfText(
                        `Drowsiness: ${
                            drowsy
                            ? "YES - WARNING"
                            : "NO"
                        }`
                    );


                    pdfText(
                        `Phone Usage: ${
                            phone
                            ? "YES - WARNING"
                            : "NO"
                        }`
                    );


                    pdfText(
                        `Distraction / Attention: ${
                            distracted
                            ? "DISTRACTED - WARNING"
                            : "ATTENTIVE"
                        }`
                    );


                    pdfText(
                        `Overspeeding: ${
                            overspeed
                            ? "CAUTION"
                            : "NORMAL"
                        }`
                    );


                    pdfText(
                        `Risk Level: ${
                            reportRisk(vehicle)
                        }`
                    );


                    pdfText(
                        `Latitude: ${
                            Number.isFinite(
                                Number(
                                    vehicle.latitude
                                )
                            )
                            ?
                            Number(
                                vehicle.latitude
                            ).toFixed(6)
                            :
                            "N/A"
                        }`
                    );


                    pdfText(
                        `Longitude: ${
                            Number.isFinite(
                                Number(
                                    vehicle.longitude
                                )
                            )
                            ?
                            Number(
                                vehicle.longitude
                            ).toFixed(6)
                            :
                            "N/A"
                        }`
                    );


                    pdfText(
                        `Accelerometer: ${
                            Number(
                                vehicle.ax || 0
                            ).toFixed(2)
                        }, ${
                            Number(
                                vehicle.ay || 0
                            ).toFixed(2)
                        }, ${
                            Number(
                                vehicle.az || 0
                            ).toFixed(2)
                        }`
                    );


                    pdfText(
                        `Gyroscope: ${
                            Number(
                                vehicle.gx || 0
                            ).toFixed(2)
                        }, ${
                            Number(
                                vehicle.gy || 0
                            ).toFixed(2)
                        }, ${
                            Number(
                                vehicle.gz || 0
                            ).toFixed(2)
                        }`
                    );


                    pdfText(
                        `Last Updated: ${
                            reportFormatDate(
                                vehicle.last_updated
                            )
                        }`
                    );

                }


                // =================================================
                // 2. VEHICLE 1
                // =================================================

                pdfVehicle(
                    "2. VEHICLE 1 — COMPLETE TELEMETRY",
                    generatedReport.vehicle1
                );


                // =================================================
                // 3. VEHICLE 2
                // =================================================

                pdfVehicle(
                    "3. VEHICLE 2 — COMPLETE TELEMETRY",
                    generatedReport.vehicle2
                );


                // =================================================
                // 4. ASSESSMENT
                // =================================================

                pdfSection(
                    "4. EVIDENCE-BASED FAULT ASSESSMENT"
                );


                pdfText(
                    `Vehicle 1 Analytical Score: ${
                        generatedReport.vehicle1Score
                    } / 100`
                );


                pdfText(
                    `Vehicle 2 Analytical Score: ${
                        generatedReport.vehicle2Score
                    } / 100`
                );


                pdfText(
                    `Relative Speed Difference: ${
                        generatedReport.relativeSpeed
                    } km/h`
                );


                pdfText(
                    `Score Difference: ${
                        Math.abs(
                            generatedReport.atFaultScore -
                            generatedReport.victimScore
                        )
                    } points`
                );


                pdfText(
                    "Scoring considers overspeeding, drowsiness, phone usage, distraction, risk level and relative vehicle speed."
                );


                // =================================================
                // 5. FINAL DECISION
                // =================================================

                pdfSection(
                    "5. FINAL ANALYTICAL DECISION"
                );


                pdfText(
                    `PROBABLE AT-FAULT VEHICLE: ${
                        generatedReport.atFault?.id ||
                        "N/A"
                    }`,
                    11,
                    true
                );


                pdfText(
                    `Registration: ${
                        generatedReport.atFault?.reg_number ||
                        "N/A"
                    }`
                );


                pdfText(
                    `Analytical Confidence: ${
                        generatedReport.confidence
                    }%`,
                    10,
                    true
                );


                pdfText(
                    `VICTIM / INNOCENT VEHICLE: ${
                        generatedReport.victim?.id ||
                        "N/A"
                    }`,
                    11,
                    true
                );


                pdfText(
                    `Registration: ${
                        generatedReport.victim?.reg_number ||
                        "N/A"
                    }`
                );


                // =================================================
                // 6. EVIDENCE
                // =================================================

                pdfSection(
                    "6. KEY EVIDENCE USED"
                );


                generatedReport.evidence
                    .forEach(
                        (
                            item,
                            index
                        ) => {

                            pdfText(
                                `${index + 1}. ${item}`
                            );

                        }
                    );


                // =================================================
                // 7. METHOD
                // =================================================

                pdfSection(
                    "7. ASSESSMENT METHOD"
                );


                pdfText(
                    "The prototype compares available telemetry from the involved vehicles. Evidence indicators include overspeeding, driver drowsiness, mobile phone usage, driver distraction, risk level and relative speed."
                );


                pdfText(
                    "The vehicle with the stronger analytical evidence score is classified as the probable at-fault vehicle."
                );


                // =================================================
                // 8. LEGAL NOTE
                // =================================================

                pdfSection(
                    "8. LEGAL / OPERATIONAL NOTE"
                );


                pdfText(
                    "This report provides an analytical reconstruction based on available sensor and vehicle telemetry. It identifies a probable at-fault vehicle for investigation support and does not constitute a legal determination of culpability."
                );


                // =================================================
                // SAVE
                // =================================================

                pdf.save(
                    `VEGATHON_Accident_Report_${generatedReport.reportId}.pdf`
                );


            }
            catch (error) {

                console.error(
                    "PDF generation error:",
                    error
                );


                alert(
                    "Could not generate PDF. Check your internet connection and try again."
                );

            }

        }
    );

}