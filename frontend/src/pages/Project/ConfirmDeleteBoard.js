import React from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  IconButton,
  Radio,
  RadioGroup,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CommonButton from "components/common-component/Button";

const deleteIcon = (
  <span className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[rgb(var(--color-tone-red-soft))] text-[rgb(var(--color-tone-red))]">
    <DeleteOutlineIcon fontSize="large" />
  </span>
);

const optionClass = "m-0 rounded-lg border border-solid border-border py-0.5 pr-3 text-left";

/**
 * Asks before deleting a board. A board with tasks also asks what happens to
 * them. Other screens reuse it with their own `icon`, `contentJSX` and text.
 */
export default function ConfirmDeleteBoard({
  openStatus,
  confirmAction,
  confirmText = "",
  btnLable = "Delete board",
  icon = deleteIcon,
  loading = false,
  contentJSX,
  BoardTitles,
  board_id,
  selectedBoardId,
  setSelectedBoardId,
  taskCount,
}) {
  const hasTasks = taskCount > 0;
  const boards = Array.isArray(BoardTitles)
    ? BoardTitles.filter((board) => board.id !== board_id)
    : [];
  const chosen =
    selectedBoardId === "archive" || boards.some((board) => board.id === selectedBoardId)
      ? selectedBoardId
      : null;

  return (
    <Dialog
      open={openStatus}
      onClose={() => confirmAction(false)}
      aria-labelledby="confirm-board-text"
      PaperProps={{ sx: { width: 440, maxWidth: "calc(100% - 32px)", m: 2 } }}
    >
      <IconButton
        aria-label="close"
        onClick={() => confirmAction(false)}
        sx={{ position: "absolute", right: 8, top: 8, color: "rgb(var(--color-muted))" }}
      >
        <CloseIcon />
      </IconButton>
      <DialogContent sx={{ pt: 6, px: 3, pb: 1, textAlign: "center" }}>
        {icon}
        {contentJSX}
        <Typography id="confirm-board-text" variant={contentJSX ? "h6" : "h4"} sx={{ mt: 2 }}>
          {confirmText}
        </Typography>

        {hasTasks && (
          <>
            <Typography id="board-tasks-label" sx={{ mt: 1, mb: 2, color: "rgb(var(--color-muted))" }}>
              It has {taskCount} {taskCount === 1 ? "task" : "tasks"}. Where should{" "}
              {taskCount === 1 ? "it" : "they"} go?
            </Typography>
            <RadioGroup
              aria-labelledby="board-tasks-label"
              value={chosen ?? ""}
              onChange={(event) =>
                setSelectedBoardId(
                  event.target.value === "archive" ? "archive" : Number(event.target.value)
                )
              }
              sx={{ gap: 1, flexWrap: "nowrap", maxHeight: 260, overflowY: "auto" }}
            >
              {boards.map((board) => (
                <FormControlLabel
                  key={board.id}
                  className={optionClass}
                  value={board.id}
                  control={<Radio />}
                  label={`Move to ${board.title}`}
                />
              ))}
              <FormControlLabel
                className={optionClass}
                value="archive"
                control={<Radio />}
                label="Archive (can be restored later)"
              />
            </RadioGroup>
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", gap: 1, px: 3, pt: 2, pb: 3 }}>
        <Button variant="outlined" onClick={() => confirmAction(false)}>
          Cancel
        </Button>
        <CommonButton
          loading={loading}
          disabled={hasTasks && !chosen}
          variant="contained"
          onClick={() => confirmAction(true, hasTasks ? "" : "no_tasks")}
        >
          {btnLable}
        </CommonButton>
      </DialogActions>
    </Dialog>
  );
}
