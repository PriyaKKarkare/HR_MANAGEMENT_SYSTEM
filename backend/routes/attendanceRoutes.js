
const express = require("express");
const mongoose = require("mongoose");

const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");

const router = express.Router();

// CREATE Attendance
router.post("/", async (req, res) => {
	try {
		const { employee, date, status } = req.body;

		if (!employee || !date || !status) {
			return res.status(400).json({
				success: false,
				message: "Employee, date and status are required",
			});
		}

		if (!mongoose.isValidObjectId(employee)) {
			return res.status(400).json({
				success: false,
				message: "Invalid employee ID",
			});
		}

		const employeeExists = await Employee.findById(employee);

		if (!employeeExists) {
			return res.status(404).json({
				success: false,
				message: "Employee not found",
			});
		}

		const attendance = await Attendance.create({
			employee,
			date,
			status,
		});

		const populatedAttendance = await Attendance.findById(
			attendance._id
		).populate("employee", "name email department position");

		res.status(201).json({
			success: true,
			message: "Attendance created successfully",
			attendance: populatedAttendance,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "Attendance already exists for this employee on this date",
			});
		}

		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

// GET All Attendance
// Optional filter: ?date=2026-12-29
router.get("/", async (req, res) => {
	try {
		const filter = {};

		if (req.query.date) {
			filter.date = req.query.date;
		}

		const attendance = await Attendance.find(filter)
			.populate("employee", "name email department position")
			.sort({ date: -1, createdAt: -1 });

		res.status(200).json({
			success: true,
			count: attendance.length,
			attendance,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// GET Single Attendance
router.get("/:id", async (req, res) => {
	try {
		if (!mongoose.isValidObjectId(req.params.id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid attendance ID",
			});
		}

		const attendance = await Attendance.findById(req.params.id)
			.populate("employee", "name email department position");

		if (!attendance) {
			return res.status(404).json({
				success: false,
				message: "Attendance record not found",
			});
		}

		res.status(200).json({
			success: true,
			attendance,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
});

// UPDATE Attendance Status
router.put("/:id", async (req, res) => {
	try {
		if (!mongoose.isValidObjectId(req.params.id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid attendance ID",
			});
		}

		const { status } = req.body;

		if (!["Present", "Absent", "Leave"].includes(status)) {
			return res.status(400).json({
				success: false,
				message: "Invalid attendance status",
			});
		}

		const attendance = await Attendance.findByIdAndUpdate(
			req.params.id,
			{ status },
			{
				new: true,
				runValidators: true,
			}
		).populate("employee", "name email department position");

		if (!attendance) {
			return res.status(404).json({
				success: false,
				message: "Attendance record not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Attendance updated successfully",
			attendance,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
});

module.exports = router;
