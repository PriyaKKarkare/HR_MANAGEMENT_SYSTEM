
import { Box } from "@mui/material";

import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import AuthGuard from "@/components/AuthGuard";

export default function DashboardLayout({ children }) {
	return (
		<AuthGuard>
			<Box
				sx={{
					display: "flex",
					minHeight: "100vh",
					backgroundColor: "#f8fafc",
				}}
			>
				<Sidebar />

				<Box
					sx={{
						flexGrow: 1,
						minWidth: 0,
						display: "flex",
						flexDirection: "column",
					}}
				>
					<Header />

					<Box sx={{ flexGrow: 1 }}>
						{children}
					</Box>
				</Box>
			</Box>
		</AuthGuard>
	);
}
