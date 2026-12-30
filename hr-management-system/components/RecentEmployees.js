
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Button,
} from "@mui/material";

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

// Safely parse API response
const parseResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid server response");
  }
};

export default function RecentEmployees() {
  const router = useRouter();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [editEmployee, setEditEmployee] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [formData, setFormData] = useState({ ...emptyForm });

  // Authentication Headers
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

  // Handle Unauthorized Access
  const handleUnauthorized = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  // GET Employees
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

        if (response.status === 401) {
          handleUnauthorized();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch employees");
        }

        if (!ignore) {
          setEmployees(data.employees || []);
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

    fetchEmployees();

    return () => {
      ignore = true;
    };
  }, []);

  // EDIT Employee
  const handleEdit = (employee) => {
    setEditEmployee(employee);

    setFormData({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      position: employee.position,
    });

    setError("");
  };

  // UPDATE Employee
  const handleUpdate = async () => {
    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.department ||
      !formData.position.trim()
    ) {
      setError("Please fill all fields");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `${API_URL}/employees/${editEmployee._id}`,
        {
          method: "PUT",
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

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update employee");
      }

      setEmployees((prev) =>
        prev.map((employee) =>
          employee._id === editEmployee._id
            ? data.employee
            : employee
        )
      );

      setEditEmployee(null);
      setFormData({ ...emptyForm });
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE Employee
  const handleDelete = async () => {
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

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete employee");
      }

      setEmployees((prev) =>
        prev.filter((employee) => employee._id !== deleteId)
      );

      setDeleteId(null);
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        mt: 4,
        p: 3,
        border: "1px solid #e5e7eb",
        borderRadius: 3,
      }}
    >
      <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
        Recent Employees
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Employee Name</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Position</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <CircularProgress size={28} />
                  <Typography mt={1}>
                    Loading employees...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : employees.length > 0 ? (
              employees.slice(0, 5).map((employee) => (
                <TableRow key={employee._id}>
                  <TableCell>{employee.name}</TableCell>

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
                        onClick={() => handleEdit(employee)}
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
                <TableCell colSpan={5} align="center">
                  No employees found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Edit Employee Dialog */}
      <Dialog
        open={Boolean(editEmployee)}
        onClose={() => !saving && setEditEmployee(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Edit Employee</DialogTitle>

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
            onClick={() => setEditEmployee(null)}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={saving}
          >
            {saving ? "Updating..." : "Update Employee"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteId)}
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
            onClick={handleDelete}
            disabled={saving}
          >
            {saving ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
