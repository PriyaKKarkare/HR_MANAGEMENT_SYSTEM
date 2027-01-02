
"use client";

import { useRouter, usePathname } from "next/navigation";

import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Box,
  Button,
} from "@mui/material";

import NotificationsIcon from "@mui/icons-material/Notifications";
import LogoutIcon from "@mui/icons-material/Logout";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();

  const pageTitles = {
    "/": "Dashboard",
    "/employees": "Employees",
    "/attendance": "Attendance",
    "/leaves": "Leave Management",
    "/settings": "Settings",
  };

  const currentTitle = pageTitles[pathname] || "HR Management";

  // Logout Function
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    router.replace("/login");
  };

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        backgroundColor: "#fff",
        color: "#172554",
        borderBottom: "1px solid #e5e7eb",
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between" }}>
        <Typography variant="h6" fontWeight="bold">
          {currentTitle}
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          <IconButton color="inherit">
            <NotificationsIcon />
          </IconButton>

          <Avatar sx={{ bgcolor: "#2563eb" }}>
            A
          </Avatar>

          <Typography fontWeight="medium">
            Admin
          </Typography>

          <Button
            variant="outlined"
            color="error"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
