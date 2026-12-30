
const express = require("express");
const mongoose = require("mongoose");
const Employee = require("../models/Employee");

const router = express.Router();

// CREATE Employee
router.post("/", async (req, res) => {
	try {
		const { name, email, department, position, status } = req.body;

		const employee = await Employee.create({
			name,
			email,
			department,
			position,
			status,
		});

		res.status(201).json({
			success: true,
			message: "Employee created successfully",
			employee,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "Email already exists",
			});
		}

		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// READ All Employees
router.get("/", async (req, res) => {
	try {
		const employees = await Employee.find().sort({ createdAt: -1 });

		res.status(200).json({
			success: true,
			count: employees.length,
			employees,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// READ Single Employee
router.get("/:id", async (req, res) => {
	try {
		if (!mongoose.isValidObjectId(req.params.id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid employee ID",
			});
		}

		const employee = await Employee.findById(req.params.id);

		if (!employee) {
			return res.status(404).json({
				success: false,
				message: "Employee not found",
			});
		}

		res.status(200).json({
			success: true,
			employee,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// UPDATE Employee
router.put("/:id", async (req, res) => {
	try {
		if (!mongoose.isValidObjectId(req.params.id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid employee ID",
			});
		}

		const employee = await Employee.findByIdAndUpdate(
			req.params.id,
			req.body,
			{
				new: true,
				runValidators: true,
			}
		);

		if (!employee) {
			return res.status(404).json({
				success: false,
				message: "Employee not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Employee updated successfully",
			employee,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "Email already exists",
			});
		}

		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// DELETE Employee
router.delete("/:id", async (req, res) => {
	try {
		if (!mongoose.isValidObjectId(req.params.id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid employee ID",
			});
		}

		const employee = await Employee.findByIdAndDelete(req.params.id);

		if (!employee) {
			return res.status(404).json({
				success: false,
				message: "Employee not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Employee deleted successfully",
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
