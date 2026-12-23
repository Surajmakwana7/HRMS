import React, { useState, useRef, useEffect } from "react";
import { makeStyles } from "@mui/styles";
import {
  Grid,
  Typography,
  Divider,
  Paper,
  Box,
  Button,
  LinearProgress,
  Alert,
  AlertTitle,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
} from "@mui/material";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DescriptionIcon from "@mui/icons-material/Description";
import { useNavigate } from "react-router-dom";
import { useStorePageName } from "utils/CustomHook";
import { AI_getExcelLeaveUploads } from "APIs/excelLeaveBalance";
import { useInstance } from "easy-redux-http-call";
import moment from "moment";

const useStyles = makeStyles((theme) => ({
  root: { padding: "20px", maxWidth: 900 },
  dropZone: {
    border: "2px dashed rgb(var(--color-tone-blue) / 0.5)",
    borderRadius: 8,
    padding: "40px 24px",
    textAlign: "center",
    cursor: "pointer",
    background: "rgb(var(--color-tone-blue-soft))",
    transition: "border-color 0.2s",
    "&:hover": { borderColor: theme.palette.primary.main },
  },
  dropZoneActive: {
    borderColor: theme.palette.primary.main,
    background: "rgb(var(--color-tone-blue-soft))",
  },
  fileName: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 16px",
    background: "rgb(var(--color-tone-green-soft))",
    borderRadius: 6,
    marginTop: 12,
  },
  statRow: { display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12 },
  th: {
    background: theme.palette.primary.main,
    color: "rgb(var(--color-on-primary)) !important",
    fontWeight: "600 !important",
    padding: "8px 14px !important",
  },
  td: { padding: "6px 14px !important" },
}));

const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const statusColor = (s) =>
  s === "success" ? "success" : s === "partial" ? "warning" : "error";

export default function UploadExcelLeave() {
  const classes = useStyles();
  const navigate = useNavigate();
  useStorePageName({ data: "Upload Leave Excel" });

  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [uploads, setUploads] = useState([]);

  const uploadsState = useInstance(AI_getExcelLeaveUploads);

  useEffect(() => {
    AI_getExcelLeaveUploads.call({});
  }, []);

  useEffect(() => {
    const d = uploadsState?.data;
    if (Array.isArray(d)) setUploads(d);
    else if (Array.isArray(d?.data)) setUploads(d.data);
    else setUploads([]);
  }, [uploadsState?.data]);

  const selectFile = (f) => {
    if (!f) return;
    if (!ALLOWED_TYPES.includes(f.type) && !f.name.endsWith(".xlsx")) {
      setUploadError("Only .xlsx files are accepted.");
      return;
    }
    setFile(f);
    setResult(null);
    setUploadError(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    selectFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    setResult(null);

    const token = localStorage.getItem("token") || "";
    const formData = new FormData();
    formData.append("file", file);

    try {
      const baseUrl = (process.env.REACT_APP_API || "").replace(/\/api$/, "");
      const res = await fetch(`${baseUrl}/api/excel-leave/upload`, {
        method: "POST",
        headers: { Authorization: token },
        body: formData,
      });
      const json = await res.json();
      if (json.status) {
        setResult(json);
        setFile(null);
        AI_getExcelLeaveUploads.call({});
      } else {
        setUploadError(json.message || "Upload failed.");
      }
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Grid className={classes.root}>
      <Grid container alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <Grid item>
          <Button
            startIcon={<ArrowBackIcon />}
            size="small"
            onClick={() => navigate("/excel-leave-balance")}
          >
            Back
          </Button>
        </Grid>
        <Grid item>
          <Typography variant="h3">Upload Leave Excel</Typography>
        </Grid>
      </Grid>
      <Divider sx={{ mb: 3 }} />

      {/* Drop zone */}
      <Paper elevation={1} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" gutterBottom>Select File</Typography>
        <Box
          className={`${classes.dropZone} ${dragging ? classes.dropZoneActive : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <FileUploadIcon sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
          <Typography variant="body1" fontWeight={600}>
            Drag & drop your .xlsx file here
          </Typography>
          <Typography variant="body2" color="text.secondary">
            or click to browse
          </Typography>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx"
            style={{ display: "none" }}
            onChange={(e) => selectFile(e.target.files[0])}
          />
        </Box>

        {file && (
          <Box className={classes.fileName}>
            <DescriptionIcon color="primary" />
            <Typography variant="body2" fontWeight={600}>{file.name}</Typography>
            <Typography variant="caption" color="text.secondary">
              ({(file.size / 1024).toFixed(1)} KB)
            </Typography>
          </Box>
        )}

        {uploadError && <Alert severity="error" sx={{ mt: 2 }}>{uploadError}</Alert>}
        {uploading && <LinearProgress sx={{ mt: 2 }} />}

        <Button
          variant="contained"
          startIcon={<FileUploadIcon />}
          disabled={!file || uploading}
          onClick={handleUpload}
          sx={{ mt: 2 }}
        >
          {uploading ? "Processing..." : "Upload & Process"}
        </Button>
      </Paper>

      {/* Result summary */}
      {result && (
        <Paper elevation={1} sx={{ p: 3, mb: 3 }}>
          <Alert
            icon={<CheckCircleOutlineIcon />}
            severity={result.summary.status === "success" ? "success" : result.summary.status === "partial" ? "warning" : "error"}
            sx={{ mb: 2 }}
          >
            <AlertTitle>
              Upload {result.summary.status === "success" ? "Successful" : result.summary.status === "partial" ? "Partially Successful" : "Failed"}
            </AlertTitle>
            Financial Year: <strong>{result.summary.financialYear}</strong>
          </Alert>

          <Box className={classes.statRow}>
            {[
              { label: "Months Imported", value: result.summary.monthsImported, bg: "rgb(var(--color-tone-green-soft))" },
              { label: "Skipped (already exist)", value: result.summary.skippedCount ?? 0, bg: "rgb(var(--color-page))" },
              { label: "Discrepancies", value: result.summary.discrepancyCount, bg: "rgb(var(--color-tone-yellow-soft))" },
              { label: "Errors", value: result.summary.errorCount, bg: "rgb(var(--color-tone-red-soft))" },
            ].map((s) => (
              <Box key={s.label} sx={{ textAlign: "center", p: "12px 20px", borderRadius: 2, background: s.bg, minWidth: 100 }}>
                <Typography variant="h4">{s.value}</Typography>
                <Typography variant="caption">{s.label}</Typography>
              </Box>
            ))}
          </Box>

          {result.errors?.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h5" gutterBottom>Errors</Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell className={classes.th}>HRMS ID</TableCell>
                      <TableCell className={classes.th}>Name</TableCell>
                      <TableCell className={classes.th}>Month</TableCell>
                      <TableCell className={classes.th}>Year</TableCell>
                      <TableCell className={classes.th}>Reason</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {result.errors.map((e, i) => (
                      <TableRow key={i}>
                        <TableCell className={classes.td}>{e.empId || "—"}</TableCell>
                        <TableCell className={classes.td}>{e.name || "—"}</TableCell>
                        <TableCell className={classes.td}>{e.month || "—"}</TableCell>
                        <TableCell className={classes.td}>{e.year || "—"}</TableCell>
                        <TableCell className={classes.td}>{e.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Paper>
      )}

      {/* Upload history */}
      {uploads.length > 0 && (
        <Paper elevation={1} sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>Upload History</Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell className={classes.th}>File</TableCell>
                  <TableCell className={classes.th}>Financial Year</TableCell>
                  <TableCell className={classes.th}>Imported</TableCell>
                  <TableCell className={classes.th}>Discrepancies</TableCell>
                  <TableCell className={classes.th}>Errors</TableCell>
                  <TableCell className={classes.th}>Status</TableCell>
                  <TableCell className={classes.th}>Uploaded At</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {uploads.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className={classes.td}>{u.filename}</TableCell>
                    <TableCell className={classes.td}>{u.financial_year}</TableCell>
                    <TableCell className={classes.td}>{u.months_imported}</TableCell>
                    <TableCell className={classes.td}>{u.discrepancy_count}</TableCell>
                    <TableCell className={classes.td}>{u.error_count}</TableCell>
                    <TableCell className={classes.td}>
                      <Chip label={u.status} size="small" color={statusColor(u.status)} />
                    </TableCell>
                    <TableCell className={classes.td}>
                      {moment(u.createdAt).format("DD MMM YYYY, h:mm a")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Grid>
  );
}
