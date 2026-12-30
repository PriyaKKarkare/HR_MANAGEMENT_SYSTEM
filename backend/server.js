
require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Database
const connectDB = require("./config/db");

// Routes
const employeeRoutes = require("./routes/employeeRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const authRoutes = require("./routes/authRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

// Authentication Middleware
const {
  protect,
  authorizeRoles,
} = require("./middleware/authMiddleware");

const app = express();

// ------------------------------------
// ENVIRONMENT CONFIGURATION
// ------------------------------------

const PORT = process.env.PORT || 5000;

const NODE_ENV = process.env.NODE_ENV || "development";

// Allow both Local and Production Frontends
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

// ------------------------------------
// CORS MIDDLEWARE
// ------------------------------------

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow Postman and server-to-server requests
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
  })
);

// Parse JSON
app.use(express.json());

// ------------------------------------
// PUBLIC ROUTES
// ------------------------------------

app.use("/api/auth", authRoutes);

// ------------------------------------
// ADMIN PROTECTED ROUTES
// ------------------------------------

app.use(
  "/api/employees",
  protect,
  authorizeRoles("Admin"),
  employeeRoutes
);

app.use(
  "/api/attendance",
  protect,
  authorizeRoles("Admin"),
  attendanceRoutes
);

// ------------------------------------
// LEAVE ROUTES
// ------------------------------------

app.use("/api/leaves", leaveRoutes);

// ------------------------------------
// SETTINGS ROUTES
// ------------------------------------

app.use("/api/settings", settingsRoutes);

// ------------------------------------
// HEALTH CHECK
// ------------------------------------

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HR Management System API is running",
    environment: NODE_ENV,
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
  });
});

// ------------------------------------
// START SERVER
// ------------------------------------

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log("--------------------------------");
      console.log("HR MANAGEMENT SYSTEM");
      console.log("--------------------------------");
      console.log(`Environment: ${NODE_ENV}`);
      console.log(`Server running on port ${PORT}`);
      console.log("MongoDB Connected Successfully");
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
