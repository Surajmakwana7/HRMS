import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import moment from "moment";
import { MONTHS } from "APIs/salarySlips";

export default function PublishSlipDialog({ open, onClose, onPublish, employees = [] }) {
  const now = moment();
  const [employee, setEmployee] = useState(null);
  const [month, setMonth] = useState(now.month() + 1);
  const [year, setYear] = useState(now.year());
  const [amounts, setAmounts] = useState({ gross_pay: "", deductions: "", net_pay: "" });
  const [note, setNote] = useState("");
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) return;
    setEmployee(null);
    setFile(null);
    setAmounts({ gross_pay: "", deductions: "", net_pay: "" });
    setNote("");
  }, [open]);

  const years = [now.year(), now.year() - 1, now.year() - 2];
  const valid = Boolean(employee && file);

  const publish = async () => {
    setSaving(true);
    try {
      await onPublish({
        employee_id: employee.id,
        month,
        year,
        ...amounts,
        note,
        file,
      });
      onClose();
    } catch {
      // Already toasted by the API helper.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Share a salary slip</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Autocomplete
            options={employees}
            getOptionLabel={(option) =>
              option.name ||
              `${option.first_name || ""} ${option.last_name || ""}`.trim()
            }
            value={employee}
            onChange={(_event, value) => setEmployee(value)}
            renderInput={(params) => (
              <TextField {...params} label="Employee" required />
            )}
          />

          <Stack direction="row" spacing={2}>
            <TextField
              select
              label="Month"
              value={month}
              onChange={(event) => setMonth(Number(event.target.value))}
              fullWidth
            >
              {MONTHS.map((name, index) => (
                <MenuItem key={name} value={index + 1}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Year"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              fullWidth
            >
              {years.map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Button
            component="label"
            variant="outlined"
            startIcon={<UploadFileOutlinedIcon />}
          >
            {file ? file.name : "Attach the slip (PDF)"}
            <input
              hidden
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </Button>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            {["gross_pay", "deductions", "net_pay"].map((key) => (
              <TextField
                key={key}
                label={key.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}
                type="number"
                value={amounts[key]}
                onChange={(event) =>
                  setAmounts((prev) => ({ ...prev, [key]: event.target.value }))
                }
                fullWidth
              />
            ))}
          </Stack>

          <TextField
            label="Note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Anything the employee should know about this month."
            multiline
            rows={2}
            fullWidth
          />

          <Typography variant="caption" color="text.secondary">
            Sharing the same employee’s same month again replaces the file, and
            they are asked to confirm receipt again.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" onClick={publish} disabled={!valid || saving}>
          {saving ? "Sharing…" : "Share slip"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
