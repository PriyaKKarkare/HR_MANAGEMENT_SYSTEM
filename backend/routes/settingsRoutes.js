
const express = require("express");

const Settings = require("../models/Settings");
const User = require("../models/User");

const {
	protect,
	authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// GET: Fetch Admin Profile and Company Settings
router.get(
	"/",
	protect,
	authorizeRoles("Admin"),
	async (req, res) => {
		try {
			const admin = await User.findById(req.user.id).select(
				"name email role"
			);

			if (!admin) {
				return res.status(404).json({
					success: false,
					message: "Admin account not found",
				});
			}

			let settings = await Settings.findOne({
				key: "company",
			});

			if (!settings) {
				settings = {
					company: "HR Nexus",
					phone: "",
					address: "",
				};
			}

			res.status(200).json({
				success: true,
				admin: {
					name: admin.name,
					email: admin.email,
				},
				settings,
			});
		} catch (error) {
			res.status(500).json({
				success: false,
				message: error.message,
			});
		}
	}
);

// PUT: Update Admin Profile and Company Settings
router.put(
	"/",
	protect,
	authorizeRoles("Admin"),
	async (req, res) => {
		try {
			const {
				name,
				email,
				company,
				phone,
				address,
			} = req.body;

			if (
				!name?.trim() ||
				!email?.trim() ||
				!company?.trim()
			) {
				return res.status(400).json({
					success: false,
					message: "Name, email and company name are required",
				});
			}

			const normalizedEmail = email.trim().toLowerCase();

			const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

			if (!emailPattern.test(normalizedEmail)) {
				return res.status(400).json({
					success: false,
					message: "Please enter a valid email address",
				});
			}

			// Check whether email belongs to another account
			const existingUser = await User.findOne({
				email: normalizedEmail,
				_id: { $ne: req.user.id },
			});

			if (existingUser) {
				return res.status(409).json({
					success: false,
					message: "Email is already registered",
				});
			}

			// Update Admin Profile
			const updatedAdmin = await User.findByIdAndUpdate(
				req.user.id,
				{
					name: name.trim(),
					email: normalizedEmail,
				},
				{
					new: true,
					runValidators: true,
				}
			).select("name email role");

			if (!updatedAdmin) {
				return res.status(404).json({
					success: false,
					message: "Admin account not found",
				});
			}

			// Save Company Settings
			const updatedSettings = await Settings.findOneAndUpdate(
				{ key: "company" },
				{
					$set: {
						company: company.trim(),
						phone: phone?.trim() || "",
						address: address?.trim() || "",
						updatedBy: req.user.id,
					},
				},
				{
					new: true,
					upsert: true,
					runValidators: true,
					setDefaultsOnInsert: true,
				}
			);

			res.status(200).json({
				success: true,
				message: "Settings saved successfully",
				admin: {
					name: updatedAdmin.name,
					email: updatedAdmin.email,
				},
				settings: updatedSettings,
			});
		} catch (error) {
			res.status(error.code === 11000 ? 409 : 500).json({
				success: false,
				message:
					error.code === 11000
						? "Email is already registered"
						: error.message,
			});
		}
	}
);

module.exports = router;
