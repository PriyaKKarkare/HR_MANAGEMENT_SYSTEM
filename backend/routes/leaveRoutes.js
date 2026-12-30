
const express = require("express");
const mongoose = require("mongoose");

const Leave = require("../models/Leave");
const Employee = require("../models/Employee");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Create Router BEFORE defining routes
const router = express.Router();

// CREATE Leave Request
// Admin can apply on behalf of an employee.
// Employee can apply only for their own account.
router.post(
  "/",
  protect,
  authorizeRoles("Admin", "Employee"),
  async (req, res) => {
    try {
      const { employee, leaveType, fromDate, toDate, reason } = req.body;

      const employeeId =
        req.user.role === "Admin" ? employee : req.user.employee;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Employee ID is required",
        });
      }

      if (!leaveType || !fromDate || !toDate || !reason?.trim()) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      if (!mongoose.isValidObjectId(employeeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID",
        });
      }

      if (
        !["Casual Leave", "Sick Leave", "Earned Leave"].includes(leaveType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid leave type",
        });
      }

      const startDate = new Date(fromDate);
      const endDate = new Date(toDate);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid leave dates",
        });
      }

      if (endDate < startDate) {
        return res.status(400).json({
          success: false,
          message: "To date cannot be before from date",
        });
      }

      const employeeExists = await Employee.findById(employeeId);

      if (!employeeExists) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      const leave = await Leave.create({
        employee: employeeId,
        leaveType,
        fromDate: startDate,
        toDate: endDate,
        reason: reason.trim(),
        status: "Pending",
        reviewedBy: null,
        reviewedAt: null,
      });

      const populatedLeave = await Leave.findById(leave._id)
        .populate("employee", "name email department position")
        .populate("reviewedBy", "name email role");

      res.status(201).json({
        success: true,
        message: "Leave request submitted successfully",
        leave: populatedLeave,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// GET All Leave Requests
// Admin sees all; Employee sees only their own
router.get(
  "/",
  protect,
  authorizeRoles("Admin", "Employee"),
  async (req, res) => {
    try {
      const filter = {};

      if (req.user.role === "Employee") {
        if (!req.user.employee) {
          return res.status(403).json({
            success: false,
            message: "Employee record not linked to your account",
          });
        }

        filter.employee = req.user.employee;
      }

      if (req.query.status) {
        const allowedStatuses = ["Pending", "Approved", "Rejected"];

        if (!allowedStatuses.includes(req.query.status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid leave status",
          });
        }

        filter.status = req.query.status;
      }

      const leaves = await Leave.find(filter)
        .populate("employee", "name email department position")
        .populate("reviewedBy", "name email role")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: leaves.length,
        leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// GET Single Leave Request
router.get(
  "/:id",
  protect,
  authorizeRoles("Admin", "Employee"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid leave ID",
        });
      }

      const filter = { _id: req.params.id };

      if (req.user.role === "Employee") {
        filter.employee = req.user.employee;
      }

      const leave = await Leave.findOne(filter)
        .populate("employee", "name email department position")
        .populate("reviewedBy", "name email role");

      if (!leave) {
        return res.status(404).json({
          success: false,
          message: "Leave request not found",
        });
      }

      res.status(200).json({
        success: true,
        leave,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// APPROVE / REJECT Leave
// Only Admin can review a Pending request
router.put(
  "/:id",
  protect,
  authorizeRoles("Admin"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid leave ID",
        });
      }

      const { status } = req.body;

      if (!["Approved", "Rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be Approved or Rejected",
        });
      }

      const leave = await Leave.findOneAndUpdate(
        {
          _id: req.params.id,
          status: "Pending",
        },
        {
          $set: {
            status,
            reviewedBy: req.user.id,
            reviewedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
        .populate("employee", "name email department position")
        .populate("reviewedBy", "name email role");

      if (!leave) {
        const existingLeave = await Leave.findById(req.params.id);

        if (!existingLeave) {
          return res.status(404).json({
            success: false,
            message: "Leave request not found",
          });
        }

        return res.status(409).json({
          success: false,
          message: "This leave request has already been reviewed",
        });
      }

      res.status(200).json({
        success: true,
        message: `Leave request ${status.toLowerCase()} successfully`,
        leave,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

module.exports = router;
