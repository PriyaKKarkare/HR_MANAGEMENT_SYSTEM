
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const emptyForm = {
  name: "",
  email: "",
  department: "",
  position: "",
};

// Parse API response safely
const parseResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid server response. Please check your backend.");
  }
};

// Get JWT Token
const getAuthHeaders = (includeContentType = false) => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Session expired. Please login again.");
  }

  return {
    ...(includeContentType && {
      "Content-Type": "application/json",
    }),
    Authorization: `Bearer ${token}`,
  };
};

export default function EmployeesPage() {
  const router = useRouter();

  const [employees, setEmployees] = useState([]);

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({ ...emptyForm });

  // Handle Authentication Errors
  const handleApiError = (message, status) => {
    if (status === 401) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      router.replace("/login");
      return;
    }

    setError(message);
  };

  // GET: Fetch Employees
  useEffect(() => {
    let ignore = false;

    const fetchEmployees = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/employees`, {
          method: "GET",
          headers: getAuthHeaders(),
          cache: "no-store",
        });

        const data = await parseResponse(response);

        if (!response.ok) {
          if (response.status === 401) {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("user");
            router.replace("/login");
            return;
          }

          throw new Error(data.message || "Failed to fetch employees");
        }

        if (!ignore) {
          setEmployees(data.employees || []);
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message || "Unable to connect to backend");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchEmployees();

    return () => {
      ignore = true;
    };
  }, [router]);

  // Open Add Dialog
  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({ ...emptyForm });
    setError("");
    setOpen(true);
  };

  // Edit Employee
  const handleEditEmployee = (employee) => {
    setEditId(employee._id);

    setFormData({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      position: employee.position,
    });

    setError("");
    setOpen(true);
  };

  // POST / PUT: Add or Update Employee
  const handleAddEmployee = async () => {
    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.department ||
      !formData.position.trim()
    ) {
      setError("Please fill all fields");
      return;
    }

    const emailExists = employees.some(
      (employee) =>
        employee.email.toLowerCase() ===
          formData.email.trim().toLowerCase() &&
        employee._id !== editId
    );

    if (emailExists) {
      setError("Email already exists");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const isEditing = editId !== null;

      const response = await fetch(
        isEditing
          ? `${API_URL}/employees/${editId}`
          : `${API_URL}/employees`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: getAuthHeaders(true),
          body: JSON.stringify({
            ...formData,
            name: formData.name.trim(),
            email: formData.email.trim().toLowerCase(),
            position: formData.position.trim(),
          }),
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        if (response.status === 401) {
          handleApiError(data.message, 401);
          return;
        }

        throw new Error(data.message || "Unable to save employee");
      }

      if (isEditing) {
        setEmployees((prev) =>
          prev.map((employee) =>
            employee._id === editId ? data.employee : employee
          )
        );
      } else {
        setEmployees((prev) => [data.employee, ...prev]);
      }

      setFormData({ ...emptyForm });
      setEditId(null);
      setOpen(false);
    } catch (error) {
      setError(error.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // DELETE: Delete Employee
  const handleDeleteEmployee = async () => {
    if (!deleteId) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `${API_URL}/employees/${deleteId}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        if (response.status === 401) {
          handleApiError(data.message, 401);
          return;
        }

        throw new Error(data.message || "Unable to delete employee");
      }

      setEmployees((prev) =>
        prev.filter((employee) => employee._id !== deleteId)
      );

      setDeleteId(null);
    } catch (error) {
      setError(error.message || "Unable to delete employee");
    } finally {
      setSaving(false);
    }
  };

  // Search Employees
  const filteredEmployees = employees.filter(
    (employee) =>
      employee.name.toLowerCase().includes(search.toLowerCase()) ||
      employee.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Box sx={{ p: 4, bgcolor: "#f8fafc", minHeight: "100vh" }}>
      {/* Page Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Employees
          </Typography>

          <Typography color="text.secondary">
            Manage your company employees
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
        >
          Add Employee
        </Button>
      </Box>

      {/* Error Message */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {/* Employee Table */}
      <Paper elevation={0} sx={{ p: 2, border: "1px solid #e5e7eb" }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by employee name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
          sx={{ mb: 3 }}
        />

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Employee Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Position</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <CircularProgress size={30} />
                    <Typography mt={1}>Loading employees...</Typography>
                  </TableCell>
                </TableRow>
              ) : filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <TableRow key={employee._id}>
                    <TableCell>{employee.name}</TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>{employee.department}</TableCell>
                    <TableCell>{employee.position}</TableCell>

                    <TableCell>
                      <Chip
                        label={employee.status}
                        color={
                          employee.status === "Active"
                            ? "success"
                            : "default"
                        }
                        size="small"
                      />
                    </TableCell>

                    <TableCell>
                      <Tooltip title="Edit Employee">
                        <IconButton
                          color="primary"
                          onClick={() => handleEditEmployee(employee)}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Delete Employee">
                        <IconButton
                          color="error"
                          onClick={() => setDeleteId(employee._id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No employees found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add / Edit Dialog */}
      <Dialog
        open={open}
        onClose={() => !saving && setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editId !== null ? "Edit Employee" : "Add New Employee"}
        </DialogTitle>

        <DialogContent>
          <TextField
            fullWidth
            label="Employee Name"
            margin="normal"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
          />

          <TextField
            fullWidth
            label="Email"
            type="email"
            margin="normal"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />

          <TextField
            select
            fullWidth
            label="Department"
            margin="normal"
            value={formData.department}
            onChange={(e) =>
              setFormData({ ...formData, department: e.target.value })
            }
          >
            {["IT", "HR", "Finance", "Marketing"].map((dept) => (
              <MenuItem key={dept} value={dept}>
                {dept}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            label="Position"
            margin="normal"
            value={formData.position}
            onChange={(e) =>
              setFormData({ ...formData, position: e.target.value })
            }
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setOpen(false)}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleAddEmployee}
            disabled={saving}
          >
            {saving
              ? "Please wait..."
              : editId !== null
                ? "Update Employee"
                : "Save Employee"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteId !== null}
        onClose={() => !saving && setDeleteId(null)}
      >
        <DialogTitle>Delete Employee</DialogTitle>

        <DialogContent>
          Are you sure you want to delete this employee?
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setDeleteId(null)}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteEmployee}
            disabled={saving}
          >
            {saving ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
