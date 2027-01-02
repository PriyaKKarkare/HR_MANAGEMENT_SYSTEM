
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
	Box,
	Paper,
	Typography,
	TextField,
	Button,
	Alert,
	CircularProgress,
} from "@mui/material";

// const API_URL =
// 	process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const API_URL = (
	process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

export default function LoginPage() {
	const router = useRouter();

	const [formData, setFormData] = useState({
		email: "",
		password: "",
	});

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	// Handle Input Changes
	const handleChange = (e) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
	};

	// Handle Login
	const handleLogin = async (e) => {
		e.preventDefault();

		try {
			setLoading(true);
			setError("");

			const response = await fetch(`${API_URL}/auth/login`, {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					email: formData.email.trim().toLowerCase(),
					password: formData.password,
				}),
			});

			const contentType = response.headers.get("content-type") || "";

			if (!contentType.includes("application/json")) {
				throw new Error(
					"Invalid server response. Please check your backend server."
				);
			}

			const data = await response.json();

			if (!response.ok) {
				throw new Error(data.message || "Login failed");
			}

			// Store Authentication Details
			sessionStorage.setItem("token", data.token);
			sessionStorage.setItem("user", JSON.stringify(data.user));

			// Redirect based on Role
			router.replace("/");
		} catch (error) {
			setError(error.message || "Unable to login");
		} finally {
			setLoading(false);
		}
	};

	return (
		<Box
			sx={{
				minHeight: "100vh",
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				backgroundColor: "#f8fafc",
				p: 2,
			}}
		>
			<Paper
				elevation={3}
				sx={{
					width: "100%",
					maxWidth: 430,
					p: 4,
					borderRadius: 3,
				}}
			>
				{/* Login Heading */}
				<Typography
					variant="h4"
					fontWeight="bold"
					align="center"
					color="primary"
					mb={1}
				>
					HR Nexus
				</Typography>

				<Typography
					color="text.secondary"
					align="center"
					mb={4}
				>
					Welcome back! Please login to your account.
				</Typography>

				{/* Error Message */}
				{error && (
					<Alert severity="error" sx={{ mb: 2 }}>
						{error}
					</Alert>
				)}

				{/* Login Form */}
				<Box component="form" onSubmit={handleLogin}>
					<TextField
						fullWidth
						label="Email Address"
						name="email"
						type="email"
						margin="normal"
						required
						autoComplete="email"
						value={formData.email}
						onChange={handleChange}
					/>

					<TextField
						fullWidth
						label="Password"
						name="password"
						type="password"
						margin="normal"
						required
						autoComplete="current-password"
						value={formData.password}
						onChange={handleChange}
					/>

					<Button
						fullWidth
						type="submit"
						variant="contained"
						size="large"
						disabled={loading}
						sx={{
							mt: 3,
							py: 1.4,
						}}
					>
						{loading ? (
							<CircularProgress size={24} color="inherit" />
						) : (
							"Login"
						)}
					</Button>
				</Box>

				{/* Footer */}
				<Typography
					variant="body2"
					color="text.secondary"
					align="center"
					mt={3}
				>
					HR Nexus | Human Resource Management System
				</Typography>
			</Paper>
		</Box>
	);
}
