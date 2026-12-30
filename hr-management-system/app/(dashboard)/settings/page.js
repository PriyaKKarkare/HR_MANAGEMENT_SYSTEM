
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Divider,
  Avatar,
  InputAdornment,
  Alert,
  CircularProgress,
} from "@mui/material";

import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import SaveIcon from "@mui/icons-material/Save";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const emptySettings = {
  name: "",
  email: "",
  company: "HR Nexus",
  phone: "",
  address: "",
};

const parseResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid server response");
  }
};

export default function SettingsPage() {
  const router = useRouter();

  const [settings, setSettings] = useState(emptySettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Handle expired authentication
  const handleUnauthorized = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  // GET: Load Settings from MongoDB
  useEffect(() => {
    let ignore = false;

    const fetchSettings = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/settings`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await parseResponse(response);

        if (response.status === 401) {
          handleUnauthorized();
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to fetch settings"
          );
        }

        if (!ignore) {
          setSettings({
            name: data.admin?.name || "",
            email: data.admin?.email || "",
            company: data.settings?.company || "HR Nexus",
            phone: data.settings?.phone || "",
            address: data.settings?.address || "",
          });
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchSettings();

    return () => {
      ignore = true;
    };
  }, [router]);

  // Handle Input Changes
  const handleChange = (e) => {
    setSettings({
      ...settings,
      [e.target.name]: e.target.value,
    });

    setError("");
    setSuccess("");
  };

  // PUT: Save Settings to MongoDB
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        handleUnauthorized();
        return;
      }

      const response = await fetch(`${API_URL}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      const data = await parseResponse(response);

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save settings"
        );
      }

      // Update form with saved database values
      setSettings({
        name: data.admin.name,
        email: data.admin.email,
        company: data.settings.company,
        phone: data.settings.phone || "",
        address: data.settings.address || "",
      });

      // Keep current session user details in sync
      sessionStorage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(sessionStorage.getItem("user") || "{}"),
          ...data.admin,
        })
      );

      setSuccess("Settings saved successfully!");
    } catch (error) {
      setError(error.message || "Unable to save settings");
    } finally {
      setSaving(false);
    }
  };

  const fieldStyles = {
    "& .MuiOutlinedInput-root": {
      borderRadius: 2,
      backgroundColor: "#fff",
      "&:hover fieldset": {
        borderColor: "#2563eb",
      },
    },
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f8fafc",
        p: { xs: 2, sm: 3, md: 4 },
      }}
    >
      {/* Page Header */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          fontWeight="bold"
          color="#172554"
          gutterBottom
        >
          Settings
        </Typography>

        <Typography color="text.secondary">
          Manage your account and company information.
        </Typography>
      </Box>

      {/* Settings Card */}
      <Paper
        elevation={0}
        sx={{
          maxWidth: 900,
          mx: "auto",
          border: "1px solid #e2e8f0",
          borderRadius: 3,
          overflow: "hidden",
          boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
        }}
      >
        {/* Card Header */}
        <Box
          sx={{
            p: 3,
            display: "flex",
            alignItems: "center",
            gap: 2,
            bgcolor: "#eff6ff",
            borderBottom: "1px solid #dbeafe",
          }}
        >
          <Avatar
            sx={{
              width: 55,
              height: 55,
              bgcolor: "#2563eb",
            }}
          >
            <PersonIcon fontSize="large" />
          </Avatar>

          <Box>
            <Typography
              variant="h6"
              fontWeight="bold"
              color="#172554"
            >
              Account Settings
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Update your profile and company details.
            </Typography>
          </Box>
        </Box>

        {/* Settings Form */}
        <Box
          component="form"
          onSubmit={handleSave}
          sx={{ p: { xs: 2.5, sm: 4 } }}
        >
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {success}
            </Alert>
          )}

          {loading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                py: 6,
              }}
            >
              <CircularProgress />
            </Box>
          ) : (
            <>
              {/* Admin Profile */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  mb: 3,
                }}
              >
                <PersonIcon color="primary" />

                <Typography variant="h6" fontWeight="bold">
                  Admin Profile
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, 1fr)",
                  },
                  gap: 2.5,
                }}
              >
                <TextField
                  label="Admin Name"
                  name="name"
                  value={settings.name}
                  onChange={handleChange}
                  fullWidth
                  required
                  sx={fieldStyles}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <TextField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={settings.email}
                  onChange={handleChange}
                  fullWidth
                  required
                  sx={fieldStyles}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <EmailIcon color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Divider sx={{ my: 4 }} />

              {/* Company Information */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  mb: 3,
                }}
              >
                <BusinessIcon color="primary" />

                <Typography variant="h6" fontWeight="bold">
                  Company Information
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, 1fr)",
                  },
                  gap: 2.5,
                }}
              >
                <TextField
                  label="Company Name"
                  name="company"
                  value={settings.company}
                  onChange={handleChange}
                  fullWidth
                  required
                  sx={fieldStyles}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <BusinessIcon color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <TextField
                  label="Phone Number"
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  fullWidth
                  sx={fieldStyles}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PhoneIcon color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Box sx={{ gridColumn: { sm: "span 2" } }}>
                  <TextField
                    label="Company Address"
                    name="address"
                    value={settings.address}
                    onChange={handleChange}
                    fullWidth
                    multiline
                    rows={3}
                    sx={fieldStyles}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <LocationOnIcon color="action" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>
              </Box>

              <Divider sx={{ my: 4 }} />

              {/* Save Button */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={
                    saving ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      <SaveIcon />
                    )
                  }
                  disabled={saving}
                  sx={{
                    px: 4,
                    py: 1.3,
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: "bold",
                    bgcolor: "#2563eb",
                    "&:hover": {
                      bgcolor: "#1d4ed8",
                    },
                  }}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
