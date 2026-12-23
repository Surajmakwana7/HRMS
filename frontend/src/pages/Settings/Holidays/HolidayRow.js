import React from "react";
import { IconButton, TableCell, TableRow, TextField } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import moment from "moment";

const HolidayRow = ({
  data,
  index,
  editMode,
  errorData,
  selectedYear,
  handleUpdate,
  handleDeleteRow,
  removeErrorOnFocus,
}) => {
  const date = moment(data.date);

  return (
    <TableRow hover>
      <TableCell sx={{ width: 64, color: "text.secondary" }}>{index + 1}</TableCell>
      <TableCell sx={{ width: 200, whiteSpace: "nowrap" }}>
        {editMode ? (
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <DatePicker
              value={date}
              onChange={(value) => handleUpdate({ ...data, date: moment(value) })}
              minDate={moment(`${selectedYear.year()}-01-01`)}
              maxDate={moment(`${selectedYear.year()}-12-31`)}
              openTo="day"
              views={["day", "month"]}
              slotProps={{
                textField: { size: "small", inputProps: { "aria-label": "Holiday date" } },
              }}
              sx={{ width: 170 }}
            />
          </LocalizationProvider>
        ) : (
          date.format("DD MMM YYYY")
        )}
      </TableCell>
      <TableCell
        sx={{
          width: 140,
          color: "text.secondary",
          display: { xs: editMode ? "none" : "table-cell", sm: "table-cell" },
        }}
      >
        {date.format("dddd")}
      </TableCell>
      <TableCell sx={{ minWidth: 200, fontWeight: editMode ? 400 : 600 }}>
        {editMode ? (
          <TextField
            fullWidth
            size="small"
            name="description"
            placeholder="Enter holiday"
            inputProps={{ "aria-label": "Holiday name" }}
            value={data.description}
            onChange={(e) => handleUpdate({ ...data, description: e.target.value })}
            error={Boolean(errorData)}
            helperText={errorData?.error}
            onFocus={() => removeErrorOnFocus(data.id)}
          />
        ) : (
          data.description
        )}
      </TableCell>
      {editMode && (
        <TableCell align="right" sx={{ width: 80 }}>
          <IconButton
            color="error"
            aria-label={`Delete ${data.description || "holiday"}`}
            onClick={() => handleDeleteRow(data.id)}
          >
            <DeleteOutlineIcon />
          </IconButton>
        </TableCell>
      )}
    </TableRow>
  );
};

export default HolidayRow;
