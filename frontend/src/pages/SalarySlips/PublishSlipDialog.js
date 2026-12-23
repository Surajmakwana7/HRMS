import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import moment from "moment";
import { MONTHS } from "APIs/salarySlips";
import { Field } from "pages/KnowledgeTransfer/RequestKnowledgeTransfer";

const AMOUNTS = [
  ["gross_pay", "Gross pay"],
  ["deductions", "Deductions"],
  ["net_pay", "Net pay"],
];

export default function PublishSlipDialog({ open, onClose, onPublish, employees = [] }) {
  const isPhone = useMediaQuery((theme) => theme.breakpoints.down("sm"));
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isPhone}>
      <DialogTitle>Share a salary slip</DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Field id="slip-employee" label="Employee" hint="required">
            <Autocomplete
              id="slip-employee"
              options={employees}
              getOptionLabel={(option) =>
                option.name || `${option.first_name || ""} ${option.last_name || ""}`.trim()
              }
              isOptionEqualToValue={(option, value) => option.id === value.id}
              value={employee}
              onChange={(_event, value) => setEmployee(value)}
              renderInput={(params) => <TextField {...params} placeholder="Choose an employee" />}
            />
          </Field>

          <Stack direction="row" spacing={2}>
            <Field id="slip-month" label="Month">
              <TextField
                id="slip-month"
                select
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
            </Field>
            <Field id="slip-year" label="Year">
              <TextField
                id="slip-year"
                select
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
            </Field>
          </Stack>

          <Box>
            <Button
              component="label"
              variant="outlined"
              startIcon={<UploadFileOutlinedIcon />}
              sx={{ maxWidth: "100%", overflowWrap: "anywhere", textTransform: "none" }}
            >
              {file ? file.name : "Attach the slip (required)"}
              <input
                hidden
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              PDF, image or office document, up to 10 MB.
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            {AMOUNTS.map(([key, label]) => (
              <Field key={key} id={`slip-${key}`} label={label} hint="optional">
                <TextField
                  id={`slip-${key}`}
                  type="number"
                  inputProps={{ min: 0, step: 0.01 }}
                  value={amounts[key]}
                  onChange={(event) =>
                    setAmounts((prev) => ({ ...prev, [key]: event.target.value }))
                  }
                  fullWidth
                />
              </Field>
            ))}
          </Stack>

          <Field id="slip-note" label="Note" hint="optional">
            <TextField
              id="slip-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Anything the employee should know about this month"
              multiline
              minRows={2}
              fullWidth
            />
          </Field>

          <Typography variant="body2" color="text.secondary">
            Sharing the same month again replaces the file, and the employee is asked to
            confirm receipt again.
          </Typography>
        </Stack>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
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
