const express = require("express");
const cors = require("cors");

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

// ======================================================
// FIREBASE INITIALIZATION
// ======================================================

const serviceAccount = require("./serviceAccountKey.json");

initializeApp({
    credential: cert(serviceAccount)
});

const db = getFirestore();

console.log("🔥 Firebase Admin SDK initialized");

// ======================================================
// EXPRESS SERVER
// ======================================================

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// ======================================================
// TEST ROUTE
// ======================================================

app.get("/", (req, res) => {

    res.json({
        success: true,
        message: "VEGATHON Backend is running 🚗📡🔥"
    });

});

// ======================================================
// RECEIVE VEHICLE DATA
// ======================================================

app.post("/api/vehicle-data", async (req, res) => {

    try {

        console.log("\n=================================");
        console.log("📡 PACKET RECEIVED FROM VEHICLE");
        console.log("=================================");

        const packet = req.body;

        console.log("Complete Packet:");
        console.log(packet);

        // ==================================================
        // EXTRACT BASIC DATA
        // ==================================================

        const vehicleId = packet.vehicle_id;
        const regNumber = packet.reg_number;

        const latitude = Number(packet.latitude);
        const longitude = Number(packet.longitude);

        const speed = Number(packet.speed || 0);
        const heading = Number(packet.heading || 0);

        const status = packet.status || "NORMAL";
        const severity = packet.severity || "NORMAL";

        // ==================================================
        // DRIVER / RISK DATA
        // ==================================================

        const driverStatus =
            packet.driver_status || "UNKNOWN";

        const drowsiness =
            packet.drowsiness === true;

        const phoneUsage =
            packet.phone_usage === true;

        const overspeed =
            packet.overspeed === true;

        const riskLevel =
            packet.risk_level || "LOW";

        // ==================================================
        // SENSOR DATA
        // ==================================================

        const ax = Number(packet.ax || 0);
        const ay = Number(packet.ay || 0);
        const az = Number(packet.az || 0);

        const gx = Number(packet.gx || 0);
        const gy = Number(packet.gy || 0);
        const gz = Number(packet.gz || 0);

        console.log("\n🚗 Vehicle ID :", vehicleId);
        console.log("🪪 Registration:", regNumber);
        console.log("📍 Location   :", latitude, longitude);
        console.log("🚗 Speed      :", speed);
        console.log("🧭 Heading    :", heading);
        console.log("🚨 Status     :", status);
        console.log("⚠️ Severity   :", severity);

        console.log("\n👤 DRIVER");
        console.log("Driver status:", driverStatus);
        console.log("Drowsiness   :", drowsiness);
        console.log("Phone usage  :", phoneUsage);
        console.log("Overspeed    :", overspeed);
        console.log("Risk level   :", riskLevel);

        // ==================================================
        // VALIDATE PACKET
        // ==================================================

        if (
            !vehicleId ||
            !regNumber ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {

            console.log("\n❌ INVALID PACKET");

            return res.status(400).json({
                success: false,
                message: "Invalid vehicle packet"
            });
        }

        console.log("\n✅ PACKET VALIDATED");

        // ==================================================
        // UPDATE LIVE VEHICLE STATE
        // ==================================================

        await db.collection("VEHICLES")
            .doc(vehicleId)
            .set({

                vehicle_id: vehicleId,
                reg_number: regNumber,

                latitude: latitude,
                longitude: longitude,

                speed: speed,
                heading: heading,

                status: status,
                severity: severity,

                driver_status: driverStatus,
                drowsiness: drowsiness,
                phone_usage: phoneUsage,
                overspeed: overspeed,

                risk_level: riskLevel,

                ax: ax,
                ay: ay,
                az: az,

                gx: gx,
                gy: gy,
                gz: gz,

                last_updated:
                    FieldValue.serverTimestamp()

            }, { merge: true });

        console.log("🔥 VEHICLES collection updated");

        // ==================================================
        // STORE IMPORTANT EVENTS
        // ==================================================

        const events = [];

        if (drowsiness) {
            events.push("DROWSINESS_DETECTED");
        }

        if (phoneUsage) {
            events.push("PHONE_USAGE_DETECTED");
        }

        if (overspeed) {
            events.push("OVERSPEED");
        }

        if (riskLevel === "HIGH" || riskLevel === "CRITICAL") {
            events.push("HIGH_RISK");
        }

        // Store events
        for (const eventType of events) {

            await db.collection("VEHICLE_EVENTS").add({

                vehicle_id: vehicleId,
                reg_number: regNumber,

                event_type: eventType,

                latitude: latitude,
                longitude: longitude,

                speed: speed,
                heading: heading,

                timestamp:
                    FieldValue.serverTimestamp(),

                severity:
                    eventType === "HIGH_RISK"
                        ? riskLevel
                        : "WARNING"

            });
        }

        // ==================================================
        // ACCIDENT DETECTION
        // ==================================================

        if (status === "ACCIDENT") {

            console.log("\n🚨🚨 ACCIDENT DETECTED 🚨🚨");

            console.log("📍 Accident Location:");
            console.log(`Latitude : ${latitude}`);
            console.log(`Longitude: ${longitude}`);

            // ==================================================
            // CREATE ACCIDENT RECORD
            // ==================================================

            const accidentData = {

                vehicle_id: vehicleId,
                reg_number: regNumber,

                latitude: latitude,
                longitude: longitude,

                speed_before_impact: speed,
                heading_before_impact: heading,

                severity: severity,

                driver_status: driverStatus,
                drowsiness: drowsiness,
                phone_usage: phoneUsage,
                overspeed: overspeed,

                status: "ACTIVE",

                sms_sent: false,
                call_sent: false,

                accident_time:
                    FieldValue.serverTimestamp(),

                created_at:
                    FieldValue.serverTimestamp()

            };

            const accidentRef =
                await db.collection("ACCIDENTS")
                    .add(accidentData);

            console.log(
                "\n🔥 ACCIDENT SAVED TO FIRESTORE"
            );

            console.log(
                "Accident ID:",
                accidentRef.id
            );

            // ==================================================
            // STORE COLLISION EVIDENCE
            // ==================================================

            await db.collection("EVIDENCE").add({

                accident_id: accidentRef.id,

                vehicle_id: vehicleId,
                reg_number: regNumber,

                timestamp:
                    FieldValue.serverTimestamp(),

                latitude: latitude,
                longitude: longitude,

                speed: speed,
                heading: heading,

                ax: ax,
                ay: ay,
                az: az,

                gx: gx,
                gy: gy,
                gz: gz,

                driver_status: driverStatus,
                drowsiness: drowsiness,
                phone_usage: phoneUsage,
                overspeed: overspeed

            });

            console.log(
                "📦 Collision evidence stored"
            );

            // ==================================================
            // RESPONSE
            // ==================================================

            return res.json({

                success: true,

                message:
                    "Accident packet processed successfully",

                accident_id:
                    accidentRef.id,

                vehicle_id:
                    vehicleId,

                latitude:
                    latitude,

                longitude:
                    longitude,

                status:
                    "ACCIDENT"

            });
        }

        // ==================================================
        // NORMAL VEHICLE RESPONSE
        // ==================================================

        console.log(
            "\n✅ Vehicle status: NORMAL"
        );

        return res.json({

            success: true,

            message:
                "Vehicle packet processed successfully",

            vehicle_id:
                vehicleId,

            latitude:
                latitude,

            longitude:
                longitude,

            speed:
                speed,

            status:
                status

        });

    } catch (error) {

        console.error(
            "\n❌ SERVER ERROR"
        );

        console.error(error);

        return res.status(500).json({

            success: false,

            message:
                "Backend processing failed",

            error:
                error.message

        });
    }

});

// ======================================================
// START SERVER
// ======================================================

app.listen(PORT, "0.0.0.0", () => {

    console.log(
        "\n================================="
    );

    console.log(
        "🚗 VEGATHON BACKEND STARTED"
    );

    console.log(
        "================================="
    );

    console.log(
        `Server running on port ${PORT}`
    );

    console.log(
        `Local: http://localhost:${PORT}`
    );

    console.log(
        "\n🔥 Firebase connected"
    );

    console.log(
        "📡 Waiting for vehicle packets..."
    );

});