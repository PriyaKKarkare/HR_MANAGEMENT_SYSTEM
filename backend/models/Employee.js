
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, "Employee name is required"],
			trim: true,
		},

		email: {
			type: String,
			required: [true, "Email is required"],
			unique: true,
			lowercase: true,
			trim: true,
		},

		department: {
			type: String,
			required: [true, "Department is required"],
			trim: true,
		},

		position: {
			type: String,
			required: [true, "Position is required"],
			trim: true,
		},

		status: {
			type: String,
			enum: ["Active", "Inactive"],
			default: "Active",
		},
	},
	{
		timestamps: true,
	}
);

const Employee = mongoose.model("Employee", employeeSchema);

module.exports = Employee;
