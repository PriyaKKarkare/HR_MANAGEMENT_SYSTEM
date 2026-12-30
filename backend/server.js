
const express = require("express");
const cors = require("cors");
require("dotenv").config();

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

// Middleware
app.use(
	cors({
		origin: "http://localhost:3000",
	})
);

app.use(express.json());

// Public Authentication Routes
app.use("/api/auth", authRoutes);

// Admin Only Routes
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

// Leave Routes
app.use("/api/leaves", leaveRoutes);
app.use("/api/settings", settingsRoutes);

// Home API
app.get("/", (req, res) => {
	res.status(200).json({
		success: true,
		message: "HR Management System API is running",
	});
});

// Start Server
const startServer = async () => {
	try {
		await connectDB();

		const PORT = process.env.PORT || 5000;

		app.listen(PORT, () => {
			console.log(`Server running on port ${PORT}`);
		});
	} catch (error) {
		console.error("Server startup failed:", error.message);
		process.exit(1);
	}
};

startServer();
