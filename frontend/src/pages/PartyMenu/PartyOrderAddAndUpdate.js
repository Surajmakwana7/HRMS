import { Button, Dialog, DialogActions, DialogContent, IconButton, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CelebrationIcon from "@mui/icons-material/Celebration";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useFormik } from "formik";
import { useInstance } from "easy-redux-http-call";
import CommonButton from "components/common-component/Button";
import { AI_addPartyOrder, AI_showEmployee } from "APIs/partyOrder";

const MIN_OPTIONS = 2;

const validate = ({ title, options }) => {
  const errors = {};
  if (!title.trim()) errors.title = "Enter a title.";

  const names = options.map((option) => option.trim().toLowerCase());
  const optionErrors = names.map((name, index) => {
    if (!name) return index < MIN_OPTIONS ? "Enter an option." : undefined;
    return names.indexOf(name) !== index ? "This option is already in the list." : undefined;
  });
  if (optionErrors.some(Boolean)) errors.options = optionErrors;
  return errors;
};

/** Starts a party poll: a title and the options employees choose from. */
const PartyOrderAddAndUpdate = ({ openStatus = false, handleCloseAction = () => {} }) => {
  const createParty = useInstance(AI_addPartyOrder);
  const employees = useInstance(AI_showEmployee)?.data?.rows || [];

  const { values, errors, submitCount, handleChange, handleSubmit, setFieldValue } = useFormik({
    initialValues: { title: "", options: Array(MIN_OPTIONS).fill("") },
    validate,
    onSubmit: ({ title, options }) =>
      AI_addPartyOrder.call({
        params: { title: title.trim(), items: options.map((option) => option.trim()).filter(Boolean) },
      }),
  });
  const tried = submitCount > 0;
  const { options } = values;

  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      aria-labelledby="create-party-title"
      PaperProps={{ sx: { width: 500, maxWidth: "calc(100% - 32px)", m: 2 } }}
    >
      <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-col">
        <header className="flex items-center gap-3 px-6 pb-2 pt-5 text-text">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-link">
            <CelebrationIcon />
          </span>
          <div className="min-w-0 flex-1">
            <Typography id="create-party-title" variant="h4">Create party poll</Typography>
            <p className="m-0 text-sm text-muted">Employees pick one of your options on their dashboard.</p>
          </div>
          <IconButton aria-label="close" onClick={() => handleCloseAction()}>
            <CloseIcon />
          </IconButton>
        </header>

        <DialogContent sx={{ px: 3, py: 1 }}>
          <label htmlFor="party-title" className="mb-1 block text-sm font-semibold text-text">Title</label>
          <TextField
            id="party-title"
            name="title"
            fullWidth
            size="small"
            autoFocus
            placeholder="Friday lunch"
            value={values.title}
            onChange={handleChange}
            inputProps={{ maxLength: 200 }}
            error={tried && !!errors.title}
            helperText={tried && errors.title}
          />

          <h5 className="m-0 mb-1 mt-4 text-sm font-semibold text-text">Options</h5>
          <div className="space-y-2">
            {options.map((option, index) => {
              const error = tried && errors.options?.[index];
              return (
                <div key={index} className="flex items-start gap-1">
                  <TextField
                    name={`options[${index}]`}
                    fullWidth
                    size="small"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={handleChange}
                    inputProps={{ maxLength: 160, "aria-label": `Option ${index + 1}` }}
                    error={!!error}
                    helperText={error}
                  />
                  {options.length > MIN_OPTIONS && (
                    <IconButton
                      aria-label={`Remove option ${index + 1}`}
                      onClick={() => setFieldValue("options", options.filter((_, other) => other !== index))}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  )}
                </div>
              );
            })}
          </div>
          <Button startIcon={<AddIcon />} onClick={() => setFieldValue("options", [...options, ""])} sx={{ mt: 1 }}>
            Add option
          </Button>

          <h5 className="m-0 mb-2 mt-4 text-sm font-semibold text-text">Who can vote ({employees.length})</h5>
          {employees.length ? (
            <ul className="m-0 flex max-h-32 list-none flex-wrap gap-2 overflow-y-auto p-0">
              {employees.map((employee) => (
                <li
                  key={employee.id}
                  className="rounded-full border border-solid border-border bg-page px-3 py-1 text-sm text-text"
                >
                  {employee.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-sm text-muted">No active employees.</p>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 2 }}>
          <Button variant="outlined" onClick={() => handleCloseAction()}>Cancel</Button>
          <CommonButton loading={createParty.loading} type="submit">Create poll</CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default PartyOrderAddAndUpdate;
