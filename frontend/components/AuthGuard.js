
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
	Box,
	CircularProgress,
	Typography,
} from "@mui/material";

const API_URL =
	process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function AuthGuard({ children }) {
	const router = useRouter();
	const [checking, setChecking] = useState(true);
	const [authorized, setAuthorized] = useState(false);

	useEffect(() => {
		let ignore = false;

		const verifyUser = async () => {
			try {
				const token = sessionStorage.getItem("token");

				if (!token) {
					router.replace("/login");
					return;
				}

				const response = await fetch(`${API_URL}/auth/me`, {
					method: "GET",
					headers: {
						Authorization: `Bearer ${token}`,
					},
					cache: "no-store",
				});

				const data = await response.json();

				if (!response.ok || data.user?.role !== "Admin") {
					sessionStorage.removeItem("token");
					sessionStorage.removeItem("user");
					router.replace("/login");
					return;
				}

				if (!ignore) {
					setAuthorized(true);
				}
			} catch (error) {
				sessionStorage.removeItem("token");
				sessionStorage.removeItem("user");

				if (!ignore) {
					router.replace("/login");
				}
			} finally {
				if (!ignore) {
					setChecking(false);
				}
			}
		};

		verifyUser();

		return () => {
			ignore = true;
		};
	}, [router]);

	if (checking) {
		return (
			<Box
				sx={{
					minHeight: "100vh",
					display: "flex",
					justifyContent: "center",
					alignItems: "center",
					flexDirection: "column",
					gap: 2,
				}}
			>
				<CircularProgress />
				<Typography color="text.secondary">
					Verifying authentication...
				</Typography>
			</Box>
		);
	}

	if (!authorized) {
		return null;
	}

	return children;
}
