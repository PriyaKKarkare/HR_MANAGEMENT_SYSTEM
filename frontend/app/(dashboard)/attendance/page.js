
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
  Select,
  MenuItem,
  FormControl,
  TextField,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@mui/material";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const parseResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid server response");
  }
};

const getTodayDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const emptyLeaveForm = {
  leaveType: "Casual Leave",
  fromDate: "",
  toDate: "",
  reason: "",
};

export default function AttendancePage() {
  const router = useRouter();

  const [attendance, setAttendance] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Leave Request Dialog
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [leaveForm, setLeaveForm] = useState(emptyLeaveForm);

  // Authentication
  const handleUnauthorized = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  // Today's Date
  useEffect(() => {
    setSelectedDate(getTodayDate());
  }, []);

  // GET Employees, Attendance and Leave Requests
  useEffect(() => {
    if (!selectedDate) return;

    let ignore = false;

    const fetchAttendance = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const authHeaders = {
          Authorization: `Bearer ${token}`,
        };

        const [employeeResponse, attendanceResponse, leaveResponse] =
          await Promise.all([
            fetch(`${API_URL}/employees`, {
              headers: authHeaders,
            }),

            fetch(`${API_URL}/attendance?date=${selectedDate}`, {
              headers: authHeaders,
            }),

            fetch(`${API_URL}/leaves`, {
              headers: authHeaders,
            }),
          ]);

        if (
          employeeResponse.status === 401 ||
          attendanceResponse.status === 401 ||
          leaveResponse.status === 401
        ) {
          handleUnauthorized();
          return;
        }

        const [employeeData, attendanceData, leaveData] =
          await Promise.all([
            parseResponse(employeeResponse),
            parseResponse(attendanceResponse),
            parseResponse(leaveResponse),
          ]);

        if (!employeeResponse.ok) {
          throw new Error(employeeData.message || "Unable to fetch employees");
        }

        if (!attendanceResponse.ok) {
          throw new Error(attendanceData.message || "Unable to fetch attendance");
        }

        if (!leaveResponse.ok) {
          throw new Error(leaveData.message || "Unable to fetch leave requests");
        }

        // Attendance Map
        const attendanceMap = new Map();

        (attendanceData.attendance || []).forEach((record) => {
          if (record.employee?._id) {
            attendanceMap.set(record.employee._id, record);
          }
        });

        // Leave Map for Selected Date
        const leaveMap = new Map();

        (leaveData.leaves || []).forEach((leave) => {
          const employeeId = leave.employee?._id;

          if (!employeeId || leave.status === "Rejected") {
            return;
          }

          const fromDate = String(leave.fromDate).slice(0, 10);
          const toDate = String(leave.toDate).slice(0, 10);

          const coversSelectedDate =
            selectedDate >= fromDate && selectedDate <= toDate;

          if (coversSelectedDate && !leaveMap.has(employeeId)) {
            leaveMap.set(employeeId, leave);
          }
        });

        // Merge Employee + Attendance + Leave
        const employeeList = (employeeData.employees || []).map(
          (employee) => {
            const attendanceRecord = attendanceMap.get(employee._id);
            const leaveRecord = leaveMap.get(employee._id);

            let status = attendanceRecord?.status || "";

            // Pending Leave appears as Pending
            if (leaveRecord?.status === "Pending") {
              status = "Pending";
            }

            // Approved Leave appears as Leave
            if (leaveRecord?.status === "Approved") {
              status = "Leave";
            }

            return {
              _id: employee._id,
              name: employee.name,
              department: employee.department,
              attendanceId: attendanceRecord?._id || null,
              leaveId: leaveRecord?._id || null,
              status,
            };
          }
        );

        if (!ignore) {
          setAttendance(employeeList);
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message);
          setAttendance([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchAttendance();

    return () => {
      ignore = true;
    };
  }, [selectedDate, router]);

  // Open Leave Request Form
  const openLeaveForm = (employee) => {
    setSelectedEmployee(employee);

    setLeaveForm({
      ...emptyLeaveForm,
      fromDate: selectedDate,
      toDate: selectedDate,
    });

    setError("");
    setSuccess("");
    setLeaveDialogOpen(true);
  };

  // Submit Leave Request
  const handleLeaveSubmit = async () => {
    if (
      !leaveForm.leaveType ||
      !leaveForm.fromDate ||
      !leaveForm.toDate ||
      !leaveForm.reason.trim()
    ) {
      setError("Please fill all leave request fields");
      return;
    }

    if (leaveForm.toDate < leaveForm.fromDate) {
      setError("To date cannot be before from date");
      return;
    }

    try {
      setUpdatingId(selectedEmployee._id);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        handleUnauthorized();
        return;
      }

      const response = await fetch(`${API_URL}/leaves`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          employee: selectedEmployee._id,
          leaveType: leaveForm.leaveType,
          fromDate: leaveForm.fromDate,
          toDate: leaveForm.toDate,
          reason: leaveForm.reason.trim(),
        }),
      });

      const data = await parseResponse(response);

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit leave request");
      }

      // Show Pending in Attendance
      setAttendance((prev) =>
        prev.map((employee) =>
          employee._id === selectedEmployee._id
            ? {
                ...employee,
                status: "Pending",
                leaveId: data.leave._id,
              }
            : employee
        )
      );

      setLeaveDialogOpen(false);
      setSelectedEmployee(null);
      setLeaveForm(emptyLeaveForm);

      setSuccess("Leave request submitted successfully!");
    } catch (error) {
      setError(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Handle Attendance Status
  const handleStatusChange = async (employeeId, newStatus) => {
    const employee = attendance.find(
      (item) => item._id === employeeId
    );

    if (!employee) return;

    // Pending means create a Leave Request
    if (newStatus === "Pending") {
      openLeaveForm(employee);
      return;
    }

    try {
      setUpdatingId(employeeId);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        handleUnauthorized();
        return;
      }

      const isExistingAttendance = Boolean(employee.attendanceId);

      const url = isExistingAttendance
        ? `${API_URL}/attendance/${employee.attendanceId}`
        : `${API_URL}/attendance`;

      const response = await fetch(url, {
        method: isExistingAttendance ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          isExistingAttendance
            ? { status: newStatus }
            : {
                employee: employeeId,
                date: selectedDate,
                status: newStatus,
              }
        ),
      });

      const data = await parseResponse(response);

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update attendance");
      }

      setAttendance((prev) =>
        prev.map((item) =>
          item._id === employeeId
            ? {
                ...item,
                status: data.attendance.status,
                attendanceId: data.attendance._id,
              }
            : item
        )
      );

      setSuccess("Attendance updated successfully!");
    } catch (error) {
      setError(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Attendance Counts
  const presentCount = attendance.filter(
    (employee) => employee.status === "Present"
  ).length;

  const absentCount = attendance.filter(
    (employee) => employee.status === "Absent"
  ).length;

  const leaveCount = attendance.filter(
    (employee) => employee.status === "Leave"
  ).length;

  const pendingCount = attendance.filter(
    (employee) => employee.status === "Pending"
  ).length;

  const notMarkedCount = attendance.filter(
    (employee) => !employee.status
  ).length;

  // Status Colors
  const getStatusColor = (status) => {
    switch (status) {
      case "Present":
        return "success";
      case "Absent":
        return "error";
      case "Leave":
        return "info";
      case "Pending":
        return "warning";
      default:
        return "default";
    }
  };

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" fontWeight="bold" mb={1}>
        Attendance Management
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Manage employee daily attendance and leave requests.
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

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccess("")}
        >
          {success}
        </Alert>
      )}

      {/* Date Selection */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <TextField
          label="Attendance Date"
          type="date"
          size="small"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          slotProps={{
            inputLabel: {
              shrink: true,
            },
          }}
        />
      </Paper>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr 1fr",
            sm: "repeat(3, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Total Employees</Typography>
          <Typography variant="h4" fontWeight="bold">
            {attendance.length}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography color="success.main">Present</Typography>
          <Typography variant="h4" fontWeight="bold">
            {presentCount}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography color="error.main">Absent</Typography>
          <Typography variant="h4" fontWeight="bold">
            {absentCount}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography color="info.main">On Leave</Typography>
          <Typography variant="h4" fontWeight="bold">
            {leaveCount}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography color="warning.main">Pending Leave</Typography>
          <Typography variant="h4" fontWeight="bold">
            {pendingCount}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Not Marked</Typography>
          <Typography variant="h4" fontWeight="bold">
            {notMarkedCount}
          </Typography>
        </Paper>
      </Box>

      {/* Attendance Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Employee ID</TableCell>
              <TableCell>Employee Name</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Update Attendance</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                  <CircularProgress size={30} />
                  <Typography mt={1}>
                    Loading attendance...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : attendance.length > 0 ? (
              attendance.map((employee) => (
                <TableRow key={employee._id}>
                  <TableCell>
                    {employee._id.slice(-6).toUpperCase()}
                  </TableCell>

                  <TableCell>{employee.name}</TableCell>

                  <TableCell>{employee.department}</TableCell>

                  <TableCell>
                    <Chip
                      label={employee.status || "Not Marked"}
                      color={getStatusColor(employee.status)}
                    />
                  </TableCell>

                  <TableCell>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                      <Select
                        value={employee.status}
                        disabled={
                          updatingId === employee._id ||
                          employee.status === "Pending"
                        }
                        onChange={(e) =>
                          handleStatusChange(
                            employee._id,
                            e.target.value
                          )
                        }
                      >
                        <MenuItem value="" disabled>
                          Not Marked
                        </MenuItem>

                        <MenuItem value="Pending">
                          Pending - Apply Leave
                        </MenuItem>

                        <MenuItem value="Present">Present</MenuItem>
                        <MenuItem value="Absent">Absent</MenuItem>
                        <MenuItem value="Leave">Leave</MenuItem>
                      </Select>
                    </FormControl>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  No employees found. Please add employees first.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Leave Request Dialog */}
      <Dialog
        open={leaveDialogOpen}
        onClose={() =>
          !updatingId && setLeaveDialogOpen(false)
        }
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Apply Employee Leave</DialogTitle>

        <DialogContent>
          {selectedEmployee && (
            <Alert severity="info" sx={{ mt: 1, mb: 2 }}>
              Leave request for <strong>{selectedEmployee.name}</strong>
            </Alert>
          )}

          <TextField
            select
            fullWidth
            label="Leave Type"
            margin="normal"
            value={leaveForm.leaveType}
            onChange={(e) =>
              setLeaveForm({
                ...leaveForm,
                leaveType: e.target.value,
              })
            }
          >
            <MenuItem value="Casual Leave">Casual Leave</MenuItem>
            <MenuItem value="Sick Leave">Sick Leave</MenuItem>
            <MenuItem value="Earned Leave">Earned Leave</MenuItem>
          </TextField>

          <TextField
            fullWidth
            type="date"
            label="From Date"
            margin="normal"
            value={leaveForm.fromDate}
            onChange={(e) =>
              setLeaveForm({
                ...leaveForm,
                fromDate: e.target.value,
              })
            }
            slotProps={{
              inputLabel: { shrink: true },
            }}
          />

          <TextField
            fullWidth
            type="date"
            label="To Date"
            margin="normal"
            value={leaveForm.toDate}
            onChange={(e) =>
              setLeaveForm({
                ...leaveForm,
                toDate: e.target.value,
              })
            }
            slotProps={{
              inputLabel: { shrink: true },
            }}
          />

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Reason"
            margin="normal"
            placeholder="Enter reason for leave..."
            value={leaveForm.reason}
            onChange={(e) =>
              setLeaveForm({
                ...leaveForm,
                reason: e.target.value,
              })
            }
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setLeaveDialogOpen(false)}
            disabled={Boolean(updatingId)}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleLeaveSubmit}
            disabled={Boolean(updatingId)}
          >
            {updatingId ? "Submitting..." : "Submit Leave Request"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
