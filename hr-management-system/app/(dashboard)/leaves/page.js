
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
  Button,
  Stack,
  Alert,
  CircularProgress,
} from "@mui/material";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Safely parse API response
const parseResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      "Server returned an invalid response. Please check your API URL."
    );
  }
};

// Format date
const formatDate = (date) => {
  return date ? String(date).slice(0, 10) : "-";
};

// Format approval date and time
const formatDateTime = (date) => {
  if (!date) return "Not recorded";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not recorded";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Convert MongoDB Leave Record into UI Format
const mapLeave = (leave) => ({
  id: leave._id,
  name: leave.employee?.name || "Unknown Employee",
  department: leave.employee?.department || "-",
  leaveType: leave.leaveType,
  from: formatDate(leave.fromDate),
  to: formatDate(leave.toDate),
  reason: leave.reason,
  status: leave.status,
  reviewedBy: leave.reviewedBy?.name || null,
  reviewerEmail: leave.reviewedBy?.email || null,
  reviewedAt: leave.reviewedAt || null,
});

export default function LeavePage() {
  const router = useRouter();

  const [leaves, setLeaves] = useState([]);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  // Handle Unauthorized User
  const handleUnauthorized = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  // GET: Fetch Leave Requests from MongoDB
  useEffect(() => {
    let ignore = false;

    const fetchLeaves = async () => {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/leaves`, {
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
            data.message || "Unable to fetch leave requests"
          );
        }

        const formattedLeaves = (data.leaves || []).map(mapLeave);

        if (!ignore) {
          setLeaves(formattedLeaves);
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message);
          setLeaves([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchLeaves();

    return () => {
      ignore = true;
    };
  }, [router]);

  // PUT: Approve or Reject Leave Request
  const handleStatusChange = async (id, newStatus) => {
    try {
      setUpdatingId(id);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        handleUnauthorized();
        return;
      }

      const response = await fetch(`${API_URL}/leaves/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await parseResponse(response);

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update leave status"
        );
      }

      // Update UI with Admin and review date from MongoDB
      const updatedLeave = mapLeave(data.leave);

      setLeaves((prev) =>
        prev.map((leave) =>
          leave.id === id ? updatedLeave : leave
        )
      );
    } catch (error) {
      setError(error.message || "Something went wrong");
    } finally {
      setUpdatingId(null);
    }
  };

  // Automatic Leave Counts
  const pending = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approved = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  const rejected = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  // Status Colors
  const getStatusColor = (status) => {
    switch (status) {
      case "Approved":
        return "success";
      case "Rejected":
        return "error";
      case "Pending":
        return "warning";
      default:
        return "default";
    }
  };

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" fontWeight="bold" mb={1}>
        Leave Management
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Manage employee leave requests and approvals.
      </Typography>

      {/* Error Message */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {/* Leave Summary Cards */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        mb={3}
      >
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography color="text.secondary">
            Total Requests
          </Typography>

          <Typography variant="h4" fontWeight="bold">
            {leaves.length}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography color="warning.main">
            Pending
          </Typography>

          <Typography variant="h4" fontWeight="bold">
            {pending}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography color="success.main">
            Approved
          </Typography>

          <Typography variant="h4" fontWeight="bold">
            {approved}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography color="error.main">
            Rejected
          </Typography>

          <Typography variant="h4" fontWeight="bold">
            {rejected}
          </Typography>
        </Paper>
      </Stack>

      {/* Leave Requests Table */}
      <TableContainer
        component={Paper}
        sx={{ overflowX: "auto" }}
      >
        <Table sx={{ minWidth: 1200 }}>
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Leave Type</TableCell>
              <TableCell>From</TableCell>
              <TableCell>To</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reviewed By</TableCell>
              <TableCell>Reviewed At</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 5 }}>
                  <CircularProgress size={30} />

                  <Typography mt={1}>
                    Loading leave requests...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : leaves.length > 0 ? (
              leaves.map((leave) => (
                <TableRow key={leave.id}>
                  <TableCell>
                    {leave.name}
                  </TableCell>

                  <TableCell>
                    {leave.department}
                  </TableCell>

                  <TableCell>
                    {leave.leaveType}
                  </TableCell>

                  <TableCell>
                    {leave.from}
                  </TableCell>

                  <TableCell>
                    {leave.to}
                  </TableCell>

                  <TableCell>
                    {leave.reason}
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <Chip
                      label={leave.status}
                      color={getStatusColor(leave.status)}
                      size="small"
                    />
                  </TableCell>

                  {/* Admin Name */}
                  <TableCell>
                    {leave.reviewedBy ? (
                      <Box>
                        <Typography fontWeight="medium">
                          {leave.reviewedBy}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          {leave.reviewerEmail}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        {leave.status === "Pending"
                          ? "Not reviewed"
                          : "Not recorded"}
                      </Typography>
                    )}
                  </TableCell>

                  {/* Approval / Rejection Date */}
                  <TableCell>
                    <Typography variant="body2">
                      {formatDateTime(leave.reviewedAt)}
                    </Typography>
                  </TableCell>

                  {/* Actions */}
                  <TableCell>
                    {leave.status === "Pending" ? (
                      <Stack
                        direction="row"
                        spacing={1}
                      >
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          disabled={updatingId === leave.id}
                          onClick={() =>
                            handleStatusChange(
                              leave.id,
                              "Approved"
                            )
                          }
                        >
                          {updatingId === leave.id
                            ? "Please wait..."
                            : "Approve"}
                        </Button>

                        <Button
                          size="small"
                          variant="contained"
                          color="error"
                          disabled={updatingId === leave.id}
                          onClick={() =>
                            handleStatusChange(
                              leave.id,
                              "Rejected"
                            )
                          }
                        >
                          Reject
                        </Button>
                      </Stack>
                    ) : (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        Completed
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={10} align="center">
                  No leave requests found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
