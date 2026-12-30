
const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
	{
		key: {
			type: String,
			default: "company",
			unique: true,
		},

		company: {
			type: String,
			required: true,
			default: "HR Nexus",
			trim: true,
		},

		phone: {
			type: String,
			default: "",
			trim: true,
		},

		address: {
			type: String,
			default: "",
			trim: true,
		},

		updatedBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
	},
	{
		timestamps: true,
	}
);

const Settings = mongoose.model("Settings", settingsSchema);

module.exports = Settings;
