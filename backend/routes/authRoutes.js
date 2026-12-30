
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const User = require("../models/User");
const Employee = require("../models/Employee");

const router = express.Router();

// Generate JWT Token
const generateToken = (user) => {
	if (!process.env.JWT_SECRET) {
		throw new Error("JWT_SECRET is not configured");
	}

	return jwt.sign(
		{
			id: user._id,
			role: user.role,
		},
		process.env.JWT_SECRET,
		{
			expiresIn: "1d",
		}
	);
};

// REGISTER EMPLOYEE
router.post("/register", async (req, res) => {
	try {
		const { employeeId, email, password } = req.body;

		if (!employeeId || !email || !password) {
			return res.status(400).json({
				success: false,
				message: "Employee ID, email and password are required",
			});
		}

		if (!mongoose.isValidObjectId(employeeId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid employee ID",
			});
		}

		const normalizedEmail = email.trim().toLowerCase();

		if (password.length < 8) {
			return res.status(400).json({
				success: false,
				message: "Password must contain at least 8 characters",
			});
		}

		// Check existing employee
		const employee = await Employee.findById(employeeId);

		if (!employee) {
			return res.status(404).json({
				success: false,
				message: "Employee not found",
			});
		}

		// Verify employee email
		if (employee.email.toLowerCase() !== normalizedEmail) {
			return res.status(400).json({
				success: false,
				message: "Email does not match employee record",
			});
		}

		// Check existing user account
		const existingUser = await User.findOne({
			$or: [
				{ email: normalizedEmail },
				{ employee: employee._id },
			],
		});

		if (existingUser) {
			return res.status(409).json({
				success: false,
				message: "User account already exists",
			});
		}

		// Create Employee Account
		// Role is always Employee. Public registration cannot create Admin.
		const user = await User.create({
			name: employee.name,
			email: normalizedEmail,
			password,
			role: "Employee",
			employee: employee._id,
		});

		const token = generateToken(user);

		res.status(201).json({
			success: true,
			message: "Employee registered successfully",
			token,
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				role: user.role,
				employee: user.employee,
			},
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "Email already registered",
			});
		}

		res.status(500).json({
			success: false,
			message: "Registration failed",
		});
	}
});

// LOGIN
router.post("/login", async (req, res) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({
				success: false,
				message: "Email and password are required",
			});
		}

		const normalizedEmail = email.trim().toLowerCase();

		// Fetch password explicitly because select: false
		const user = await User.findOne({
			email: normalizedEmail,
		}).select("+password");

		if (!user) {
			return res.status(401).json({
				success: false,
				message: "Invalid email or password",
			});
		}

		if (!user.isActive) {
			return res.status(403).json({
				success: false,
				message: "Your account is inactive",
			});
		}

		// Compare entered password with hashed password
		const isPasswordValid = await user.comparePassword(password);

		if (!isPasswordValid) {
			return res.status(401).json({
				success: false,
				message: "Invalid email or password",
			});
		}

		const token = generateToken(user);

		res.status(200).json({
			success: true,
			message: "Login successful",
			token,
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				role: user.role,
				employee: user.employee,
			},
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Login failed",
		});
	}
});

// GET Logged-in User Profile
router.get("/me", protect, (req, res) => {
	res.status(200).json({
		success: true,
		message: "User authenticated successfully",
		user: req.user,
	});
});

// ADMIN ONLY TEST API
router.get(
	"/admin-test",
	protect,
	authorizeRoles("Admin"),
	(req, res) => {
		res.status(200).json({
			success: true,
			message: "Welcome Admin! Access granted.",
			user: req.user,
		});
	}
);

module.exports = router;
