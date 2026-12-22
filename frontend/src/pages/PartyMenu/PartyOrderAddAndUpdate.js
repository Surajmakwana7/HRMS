import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import CloseIcon from "@mui/icons-material/Close";
import CelebrationIcon from "@mui/icons-material/Celebration";
import CommonButton from "components/common-component/Button";
import { useEffect, useState } from "react";
import * as yup from "yup";
import { useFormik } from "formik";
import CommonTexField from "components/common-component/textField";
import DeleteIcon from "@mui/icons-material/Delete";
import { Grid } from "@mui/material";
import { AI_addPartyOrder } from "APIs/partyOrder";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import { useInstance } from "easy-redux-http-call";

const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrClosebtn: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  partyItem: {
    display: "flex",
  },
  partyItemDelete: {
    marginTop: "40px",
  },
  hideTextField: {
    display: "none",
  },
}));
const PartyOrderAddAndUpdate = (props) => {
  const classes = useStyle();
  const { openStatus = false, handleCloseAction = () => {} } = props;
  const initialValues = {
    title: "",
  };
  const [itemLength, setItemLength] = useState(1);
  const [partyMenu, setPartyMenu] = useState({});
  const [hideRow, setHideRow] = useState([]);
  const partyMenuValidatationSchema = yup.object().shape({
    title: yup.string().trim().required("Title is requird"),
  });
  const createPartyOrder = useInstance(AI_addPartyOrder);
  const [partyOrder, setPartyOrder] = useState(initialValues);
  const handleAddParyMenu = (values) => {
    AI_addPartyOrder.call({
      params: {
        title: values.title,
        items: partyMenu,
      },
    });
  };

  const handleAddMoreItem = () => {
    setItemLength(itemLength + 1);
  };

  const handleDeleteItem = (index) => {
    setHideRow([...hideRow, index]);
    setPartyMenu((prev) => {
      const updatedMenu = { ...prev };
      delete updatedMenu[index];
      return updatedMenu;
    });
  };
  const { handleSubmit, handleChange, errors, touched, handleBlur, values } =
    useFormik({
      initialValues: partyOrder,
      validationSchema: partyMenuValidatationSchema,
      onSubmit: handleAddParyMenu,
    });

  useAIEventHandler(AI_addPartyOrder, {
    onSuccess: () => {
      setPartyOrder(initialValues);
    },
  });
  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <CelebrationIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              Menu
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrClosebtn}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <CommonTexField
            placeholder="Title"
            name="title"
            fullWidth
            value={values.title}
            required
            onChange={(e) => {
              handleChange(e);
            }}
            label="Title"
            error={touched.title && errors?.title !== undefined ? true : false}
            helperText={touched.title && errors?.title}
            onBlur={handleBlur}
          />
          {Array.from({ length: itemLength }).map((val, index) => (
            <Grid
              className={
                hideRow.includes(index)
                  ? classes.hideTextField
                  : classes.partyItem
              }
            >
              <CommonTexField
                placeholder="Enter Item Name"
                value={partyMenu[index]}
                onChange={(e) => {
                  setPartyMenu((prev) => ({
                    ...prev,
                    [index]: e.target.value,
                  }));
                }}
                label="Item Name"
                error={
                  touched?.item_name && errors?.item_name !== undefined
                    ? true
                    : false
                }
                helperText={touched?.item_name && errors?.item_name}
                onBlur={handleBlur}
              />
              <IconButton
                onClick={() => handleDeleteItem(index)}
                className={classes.partyItemDelete}
              >
                <DeleteIcon />
              </IconButton>
            </Grid>
          ))}
          <Button onClick={() => handleAddMoreItem()}>Add Item</Button>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            variant="contained"
            loading={createPartyOrder.loading}
            type="submit"
            onBlur={handleBlur}
          >
            Submit
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default PartyOrderAddAndUpdate;
