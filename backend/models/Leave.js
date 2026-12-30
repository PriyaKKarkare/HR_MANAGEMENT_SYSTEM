
const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema(
	{
		employee: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Employee",
			required: true,
		},

		leaveType: {
			type: String,
			enum: ["Casual Leave", "Sick Leave", "Earned Leave"],
			required: true,
		},

		fromDate: {
			type: Date,
			required: true,
		},

		toDate: {
			type: Date,
			required: true,
			validate: {
				validator: function (value) {
					return value >= this.fromDate;
				},
				message: "To date cannot be before from date",
			},
		},

		reason: {
			type: String,
			required: true,
			trim: true,
		},

		status: {
			type: String,
			enum: ["Pending", "Approved", "Rejected"],
			default: "Pending",
		},

		// Admin who approved or rejected the leave
		reviewedBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},

		// Date and time of approval or rejection
		reviewedAt: {
			type: Date,
			default: null,
		},
	},
	{
		timestamps: true,
	}
);

const Leave = mongoose.model("Leave", leaveSchema);

module.exports = Leave;
