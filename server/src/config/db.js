import dns from "dns";
import mongoose from "mongoose";
import { setupQueryProfiling } from "../middleware/queryProfiler.js";

/**
 * Database Configuration
 * SECURITY: MongoDB URI must be provided via environment variable
 * Never hardcode database credentials in source code
 */

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error("❌ CRITICAL: MONGO_URI environment variable is not set!");
    console.error("Please set MONGO_URI in your .env file");
}

let hasLoggedConnection = false;
let hasSetupProfiling = false;

async function connectWithOptions() {
    await mongoose.connect(MONGO_URI, {
        dbName: process.env.DB_NAME || "renters",
        serverSelectionTimeoutMS: 8000,
    });
}

export async function connectDB() {
    if (!MONGO_URI) {
        throw new Error("MONGO_URI environment variable is required. Please configure it in your .env file.");
    }

    if (mongoose.connection.readyState === 1) return;
    if (mongoose.connection.readyState === 2) return;

    try {
        try {
            await connectWithOptions();
        } catch (firstError) {
            // Windows/local DNS resolvers sometimes refuse Node's c-ares SRV queries for mongodb+srv://
            if (
                MONGO_URI.startsWith("mongodb+srv://") &&
                (firstError?.code === "ECONNREFUSED" || firstError?.message?.includes("ECONNREFUSED"))
            ) {
                dns.setServers(["8.8.8.8", "1.1.1.1"]);
                await connectWithOptions();
            } else {
                throw firstError;
            }
        }

        if (!hasLoggedConnection) {
            const msg = `✅ MongoDB Connected Successfully to database: ${mongoose.connection.name} on host: ${mongoose.connection.host}`;
            console.log(msg);
            hasLoggedConnection = true;
        }

        if (!hasSetupProfiling) {
            setupQueryProfiling();
            hasSetupProfiling = true;
        }
    } catch (error) {
        console.error("❌ MongoDB connection error:", error.message);
        throw new Error("Database connection failed");
    }
}
