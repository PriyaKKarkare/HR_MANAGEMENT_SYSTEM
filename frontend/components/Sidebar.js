
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import SettingsIcon from "@mui/icons-material/Settings";

const drawerWidth = 240;

const menuItems = [
  { title: "Dashboard", path: "/", icon: <DashboardIcon /> },
  { title: "Employees", path: "/employees", icon: <PeopleIcon /> },
  { title: "Attendance", path: "/attendance", icon: <EventAvailableIcon /> },
  { title: "Leave Management", path: "/leaves", icon: <BeachAccessIcon /> },
  { title: "Settings", path: "/settings", icon: <SettingsIcon /> },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
          backgroundColor: "#172554",
          color: "#fff",
        },
      }}
    >
      <Toolbar>
        <h2>HR Nexus</h2>
      </Toolbar>

      <List>
        {menuItems.map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              component={Link}
              href={item.path}
              selected={pathname === item.path}
              sx={{
                py: 1.5,
                "&.Mui-selected": {
                  backgroundColor: "#2563eb",
                  color: "#fff",
                },
                "&.Mui-selected:hover": {
                  backgroundColor: "#1d4ed8",
                },
              }}
            >
              <ListItemIcon sx={{ color: "inherit" }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.title} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Drawer>
  );
}
