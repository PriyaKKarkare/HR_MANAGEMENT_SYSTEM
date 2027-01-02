
"use client";

import { Box, Grid, Typography } from "@mui/material";

import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import DashboardCard from "@/components/DashboardCard";

import PeopleIcon from "@mui/icons-material/People";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import EventNoteIcon from "@mui/icons-material/EventNote";
import RecentEmployees from "@/components/RecentEmployees";

export default function Home() {
  const dashboardData = [
    {
      title: "Total Employees",
      value: "250",
      icon: <PeopleIcon />,
      color: "#2563eb",
    },
    {
      title: "Active Employees",
      value: "220",
      icon: <PersonAddIcon />,
      color: "#16a34a",
    },
    {
      title: "Present Today",
      value: "195",
      icon: <EventAvailableIcon />,
      color: "#9333ea",
    },
    {
      title: "Pending Leaves",
      value: "15",
      icon: <EventNoteIcon />,
      color: "#ea580c",
    },
  ];

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#f8fafc" }}>
      <Sidebar />

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Header />

        <Box sx={{ p: 4 }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            Dashboard Overview
          </Typography>

          <Typography color="text.secondary" sx={{ mb: 4 }}>
            Welcome back, Admin! Here is your HR overview.
          </Typography>

          <Grid container spacing={3}>
            {dashboardData.map((item) => (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={item.title}>
                <DashboardCard
                  title={item.title}
                  value={item.value}
                  icon={item.icon}
                  color={item.color}
                />
              </Grid>
            ))}
          </Grid>
          <RecentEmployees />
        </Box>
      </Box>
    </Box>
  );
}
