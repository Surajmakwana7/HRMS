import { ConfirmIcon } from "components/common-component/ConfirmLayout";
import React, { useEffect, useState } from "react";
import {
  TextField,
  Button,
  FormControl,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Box,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
} from "@mui/material";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import {
  AI_addAssets,
  AI_deleteAssets,
  AI_getAssetsList,
  AI_updateAssets,
} from "APIs/assets";
import { useInstance } from "easy-redux-http-call";
import { AI_getEmployeeList } from "APIs/employee";
import {
  Checkbox,
  FormControlLabel,
  Tooltip,
} from "../../../node_modules/@mui/material/index";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { useAIEventHandler } from "../../../node_modules/easy-redux-http-call/dist/index";
import { makeStyles } from "../../../node_modules/@mui/styles/index";
import AssetsAddandEditPopup from "pages/Assets/AssetsAddandEditPopup";
import { AI_getItemList } from "APIs/item";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";

const useStyle = makeStyles((theme) => ({
  headContainer: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  assetsListItems: {
    height: "max-content !important",
  },
  ChildAssets: {
    "&> div":{
        height:"max-content"
    },
    "&> div":{
      "&> div":{
        height:"max-content"
      }
  }
  },
  headLeft: {
    display: "flex",
    flexDirection: "row",
    columnGap: "10px",
    justifyContent: "space-between",
    width: "50%",
  },
  headRight: {
    width: "50%",
  },
  dialogContainer: {
    "&> div": {
      "&> div": {
        width: "30vw",
      },
    },
  },
  accrodianMain:{
    "& .MuiCollapse-wrapper": {
      height: "max-content !important",
      overflow: "auto !important",
    },
  }
}));

const AssetManagement = () => {
  const classes = useStyle();
  const [assetList, setAssetList] = useState([
    {
      name: "A1",
      serialNumber: "SN001",
      status: "in use",
      children: [],
      users: ["User1", "User2"],
    },
    {
      name: "A2",
      serialNumber: "SN002",
      status: "repairing",
      children: [],
      users: ["User3"],
    },
    {
      name: "A3",
      serialNumber: "SN003",
      status: "in use",
      children: [],
      users: ["User4", "User5"],
    },
  ]);

  const [openDialog, setOpenDialog] = useState(false);
  const [parentDialougOpenStatus, setOpenStatus] = useState(false);
  const [childAssetsOpenStatus, setChildAssetsOpenStatus] = useState(false);
  const [addAssets, setAddAssets] = useState(false);
  const [employeeId, setEmployeeId] = useState(null);
  const [status, setStauts] = useState("inuse");
  const [editingAsset, setEditingAsset] = useState(null);
  const [selectedAction, setSelectedAction] = useState("");
  const [newAssetName, setNewAssetName] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [macAddress, setMacAddress] = useState("");
  const [newSerialNumber, setNewSerialNumber] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [parentStatus, setParentStatus] = useState('inuse');
  const [openAddChildDialog, setOpenAddChildDialog] = useState(false);
  const [selectedChildAsset, setSelectedChildAsset] = useState(null);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [childAssetOptions, setChildStockOptions] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState({});
  const [editingAssetForm, setEditingAssetForm] = useState({});
  const [error, setError] = useState(false); 
  const [assetSearchTerm, setAssetSearchTerm] = useState("");
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [parentId, setParentId] = useState(null);
  const [parentName, setParentName] = useState(null);
  const [employeeName, setEmployeeName] = useState(null);
  const [parentAsset, setAssetParent] = useState(null);
  const [child, setChildAssets] = useState(null);
  const [childAssetData, setChildAssetsData] = useState(null);
  const [index, setIndex] = useState(null);

  const assetsReduxState = useInstance(AI_getAssetsList);
  const employeesReduxState = useInstance(AI_getEmployeeList);

  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "add",
    popupStatus: false,
  });
  const [form, setForm] = React.useState({
    value: parentName,
    selectedEmployee: null,
    id: null,
    selectedStatus: status ? status : "inuse",
    ip_address: "",
    mac_address: "",
  });
  const [childStatus, setChildStatus] = useState('');
  const handleStatusChange = (status) => {
    setChildStatus(status);
  };

  const handleOpenAddDialog = () => {
    setForm({});
    setIpAddress("");
    setMacAddress("");
    setOpenAddDialog(true);
  };

  const handleCloseAddDialog = () => {
    setOpenAddDialog(false);
    setNewAssetName("");
    setIpAddress("");
    setNewSerialNumber("");
  };

  const handleAddAsset = (
    selectedEmp,
    newAssetName,
    mac_address,
    ip_address
  ) => {
    if(newAssetName?.trim() !== ""){
      setError(false);
      AI_addAssets.call({
        params: {
          title: newAssetName,
          status: "inuse",
          employee_id: selectedEmp?.id,
          is_parent: "true",
          mac_address: mac_address,
          ip_address: ip_address,
        },
      });
    }else{
      setError(true); 
    }
    setOpenDialog(false);

    if (newAssetName && newSerialNumber) {
      const newAsset = {
        name: newAssetName,
        serialNumber: newSerialNumber,
        status: "in use",
        children: [],
        users: [],
      };
      setAssetList((prev) => [...prev, newAsset]);
      setAlertMessage("New asset added!");
      handleCloseAddDialog();
    }
  };
  const handleChildStatusUpdate = (parent,child)=>{
    if(parent){
      parent?.child?.map((child)=>{
          if(child){
            AI_updateAssets.call({
              urlParams: {
                id: child?.id,
              },
              params: {
                parent_id:parentId,
                status:status,
              }
            });
          }
      })
    }
  }
  const handleEditClick = (index, e, asset) => {
    setChildAssetsData(asset?.child)
    setParentStatus(asset);
    setForm((prevData) => {
      return {
        ...prevData,
        id: asset?.employee_id,
        selectedEmployee: asset?.employee,
        selectedStatus: asset?.status || "inuse",
      };
    });
    setEmployeeName(asset?.employee);
    setEmployeeId(asset?.employee_id);
    setParentName(asset?.title);
    setMacAddress(asset?.mac_address);
    setIpAddress(asset?.ip_address);
    setEditingAsset(index);
    setStauts(asset?.status);
    setOpenDialog(true);
  };

  const handleDeleteAssetClick = async (index, asset, openStatus) => {
    setAssetParent(asset);
    setIndex(index);
    setDeleteTarget({ type: "parent", index });
    setOpenStatus(true);
  };

  const handleDeleteConfirmAssetClick = async (asset, openStatus) => {
    if (openStatus) {
      await AI_deleteAssets.call({
        params: {
          id: [asset?.id],
        },
      });
      setAssetParent(null);
      setIndex(null);
      setOpenStatus(false);
      setDeleteTarget({});
    } else {
      setOpenStatus(false);
    }
  };

  const handleDeleteChildClick = (parentIndex, childIndex, child) => {
    setChildAssetsOpenStatus(true);
    setChildAssets(child);
    setDeleteTarget({ type: "child", parentIndex, childIndex });
  };

  const handleConfirmDeleteChildClick = (status, child) => {
    if (status) {
      AI_updateAssets.call({
        headers: {
          "Content-Type": "multipart/form-data",
        },
        urlParams: {
          id: child?.id,
        },
        params: createFormData({
          is_parent: false,
          serial_number: child?.serial_number,
          status:childStatus.toLowerCase() || "instock"
        }),
      });
      setChildAssets({});
      setDeleteTarget({});
    } 
    else {
      setChildAssetsOpenStatus(false);
    }
  };

  const handleConfirmDelete = () => {
    if (deleteTarget.type === "parent") {
      const updatedList = assetList.filter((_, i) => i !== deleteTarget.index);
      setAssetList(updatedList);
    } else if (deleteTarget.type === "child") {
      const updatedList = [...assetList];
      updatedList[deleteTarget.parentIndex].children.splice(
        deleteTarget.childIndex,
        1
      );
      setAssetList(updatedList);
    }
    setOpenDeleteDialog(false);
  };

  const handleCloseDeleteDialog = () => {
    setOpenDeleteDialog(false);
    setDeleteTarget({});
  };

  const handleSaveAction = (selectedEmp, parentId, mac_address, ip_address) => {
    if (parentName || selectedEmp || parentId || employeeId) {
      AI_updateAssets.call({
        headers: {
          "Content-Type": "multipart/form-data",
        },
        urlParams: {
          id: parentId,
        },
        params: createFormData({
          title: parentName,
          status: status || "inuse",
          employee_id: form?.id,
          is_parent: true,
          mac_address: mac_address,
          ip_address: ip_address,
        }),
      });
      handleChildStatusUpdate(parentStatus,childAssetData)
      setOpenDialog(false);
    }
  };

  const handleClose = () => {
    setOpenDialog(false);
    setSelectedAction("");
  };

  const handleOpenAddChildDialog = (index,parentStatus) => {
    setParentStatus(parentStatus?.status)
    setSelectedChildAsset(index);
    setShowStockSelection(true);
    setOpenAddChildDialog(true);
  };

  const handleCloseAddChildDialog = () => {
    setOpenAddChildDialog(false);
    setShowStockSelection(false);
    setNewAssetName("");
    setIpAddress("");
    setNewSerialNumber("");
  };

  const handleEditChildClick = (
    parentIndex,
    childIndex,
    child,
    type,
    parent_title
  ) => {
    if (type === "edit") {
      assetsReduxState?.data?.rows?.map((assets) => {
        if (assets?.id === child?.id) {
          setEditRecordData({
            editRecord: {
              ...assets,
              parent: { id: parentId, title: parent_title },
            },
            actionType: "edit",
            popupStatus: true,
          });

          handleEditChild(assets);
          setEditingAssetForm(assets);
        }
      });
    } else {
      setEditRecordData({
        actionType: editRecordData.actionType,
        popupStatus: true,
      });
    }
    setOpenAddChildDialog(true);
    setShowStockSelection(false);
  };

  const handleStockSlection = (e) => {
    setEditRecordData({
      editRecord: {},
      actionType: "add",
      popupStatus: true,
    });
    setShowStockSelection(e.target.checked);
  };
  const formatDate = (date) => {
    if (!date) return "Not available";
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  };

  const stautsBar = ["inuse", "instock"];

  const getStatusBackgroundColor = (status) => {
    switch (status) {
      case "inuse":
        return "rgb(var(--color-tone-green-soft))";
      case "instock":
        return "rgb(var(--color-tone-orange-soft))";
      case "archived":
        return "rgb(var(--color-tone-orange-soft))";
      case "destroyed":
        return "rgb(var(--color-border))";
      default:
        return "rgb(var(--color-surface))";
    }
  };
  const [showStockSelection, setShowStockSelection] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [formData, setFormData] = useState({
    newAssetName: "",
    newSerialNumber: "",
    itemId: "",
    brandId: "",
    modelId: "",
    invoiceNumber: "",
    supplierId: "",
    purchaseDate: "",
    purchasePrice: "",
    cgstPer: "",
    sgstPer: "",
    igstPer: "",
    finalPrice: "",
    warrantyDate: "",
    notes: "",
    status: "",
    parentId: "",
    employeeId: "",
    location: "",
  });

  const handleEditChild = (childData) => {
    setFormData({
      newAssetName: childData.title || "",
      newSerialNumber: childData.serial_number || "",
      itemId: childData.itemId || "",
      brandId: childData.brand_id || "",
      modelId: childData.modelId || "",
      invoiceNumber: childData.invoice_number || "",
      supplierId: childData.supplier_id || "",
      purchaseDate: childData.purchaseDate || "",
      purchasePrice: childData.purchase_price || "",
      cgstPer: childData.cgst_per || "",
      sgstPer: childData.sgst_per || "",
      igstPer: childData.igst_per || "",
      finalPrice: childData.final_price || "",
      warrantyDate: childData.warranty_date || "",
      notes: childData.notes || "",
      status: childData.status || "",
      parentId: childData.parent_id || "",
      employeeId: childData.employee_id || "",
      location: childData.location || "",
    });
  };

  const handleAddChildAsset = () => {
    const {
      newAssetName,
      newSerialNumber,
      itemId,
      brandId,
      modelId,
      invoiceNumber,
      supplierId,
      purchaseDate,
      purchasePrice,
      cgstPer,
      sgstPer,
      igstPer,
      finalPrice,
      warrantyDate,
      notes,
      status,
      parentId,
      employeeId,
      location,
    } = formData;

    if (newAssetName && newSerialNumber) {
      const newChildAsset = {
        name: newAssetName,
        serialNumber: newSerialNumber,
        itemId,
        brandId,
        modelId,
        invoiceNumber,
        supplierId,
        purchaseDate,
        purchasePrice,
        cgstPer,
        sgstPer,
        igstPer,
        finalPrice,
        warrantyDate,
        notes,
        status: status || "in use",
        parentId,
        employeeId,
        location,
      };

      const updatedList = [...assetList];
      updatedList[selectedChildAsset].children.push(newChildAsset);
      setAssetList(updatedList);
      setAlertMessage("New child asset added!");
      handleCloseAddChildDialog();
      setFormData({
        newAssetName: "",
        newSerialNumber: "",
        itemId: "",
        brandId: "",
        modelId: "",
        invoiceNumber: "",
        supplierId: "",
        purchaseDate: "",
        purchasePrice: "",
        cgstPer: "",
        sgstPer: "",
        igstPer: "",
        finalPrice: "",
        warrantyDate: "",
        notes: "",
        status: "",
        parentId: "",
        employeeId: "",
        location: "",
      });
    } else {
      if (selectedAsset === null) {
        toast.error("Please select asset!", {
          position: toast.POSITION.TOP_RIGHT,
        });
      } else {
        setAddAssets(true);
        setShowStockSelection(false);
        setOpenAddChildDialog(false);
      }
    }
  };

  const createFormData = (data) => {
    const formData = new FormData();
    for (const key in data) {
      formData.append(key, data[key]);
    }
    return formData;
  };

  useAIEventHandler(AI_updateAssets, {
    onSuccess: (res) => {
      AI_getAssetsList.call({
        params: {
          q: assetSearchTerm,
          order_by: "createdAt",
          sort_by: "desc",
          page: "0",
        },
      });
      AI_getItemList.call({
        params: {
          q: "",
        },
      });
      setChildAssetsOpenStatus(false);
      setOpenAddChildDialog(false);
      setSelectedAsset(null);
    },
  });

  useAIEventHandler(AI_addAssets, {
    onSuccess: (res) => {
      setOpenAddDialog(false);
      setNewAssetName(null);
      setMacAddress(null);
      setIpAddress(null);
      setForm({});
    },
  });
  useAIEventHandler(AI_deleteAssets, {
    onSuccess: (res) => {
      setOpenStatus(false);
    },
  });

  const handleEmployeeChange = (event, newValue) => {
    setForm((prevData) => ({
      ...prevData,
      selectedEmployee: newValue,
      id: newValue ? newValue.id : null,
      value: newValue
        ? `${newValue.first_name} ${newValue.last_name}`
        : parentName,
    }));
  };
  const handleParentAssets = (asset) => {
    setParentId(asset?.id);
    setEmployeeId(asset?.employee_id);
  };

  const handleChangeParentName = (e)=>{
    setNewAssetName(e.target.value)
    if (e.target.value.trim() !== "") {
      setError(false); 
    }
  }
  useEffect(() => {
    if (selectedAsset !== null && addAssets) {
      const childAssets = assetsReduxState?.data.rows;
      childAssets?.filter((childAsset) => {
        if (childAsset?.id === selectedAsset?.id) {
          AI_updateAssets.call({
            headers: {
              "Content-Type": "multipart/form-data",
            },
            urlParams: {
              id: childAsset?.id,
            },
            params: createFormData({
              parent_id: parentId || "null",
              is_parent: false,
              status: parentStatus || "inuse",
              ...(selectedAsset?.serial_number !== null && {
                serial_number: selectedAsset?.serial_number,
              }),
              ...(employeeId !== null && {
                employee_id: employeeId,
              }),
              // employeeId || null,
            }),
          });
        }
      });
      setAddAssets(false);
    }
  }, [selectedAsset, addAssets]);

  useEffect(() => {
    if (showStockSelection || addAssets) {
      const childAssets = assetsReduxState?.data.rows;
      childAssets?.filter((childAsset) => {
        // retyurn childAsset?.parent_id !== null
        const condt =
          (childAsset?.is_parent === false && childAsset?.parent_id === null) ||
          addAssets;
        if (condt) {
          setChildStockOptions((prevOptions) => [
            ...prevOptions,
            {
              id: childAsset.id ?? null,
              title: childAsset.title ?? null,
              brand: childAsset?.assets_brand?.name ?? null,
              serial_number: childAsset?.serial_number ?? null,
              // parent_id:
              status:childAsset?.status
            },
          ]);
        }
      });
    } else {
      setChildStockOptions([]);
    }
  }, [showStockSelection, assetsReduxState, openAddChildDialog, addAssets]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      AI_getAssetsList.call({
        params: {
          q: assetSearchTerm,
          ...(userSearchTerm && { user: userSearchTerm }),
          order_by: "createdAt",
          sort_by: "desc",
          page: "0",
        },
      });
    }, 500); // 1-second debounce

    return () => clearTimeout(delayDebounceFn);
  }, [assetSearchTerm, showStockSelection, userSearchTerm]);

  useEffect(() => {
    if (form.selectedEmployee === null && employeeName) {
      setForm((prevData) => {
        return {
          ...prevData,
          selectedEmployee: employeeName,
        };
      });
    }
  }, [
    formData.selectedEmployee,
    employeeName,
    form,
    setForm,
    form.selectedEmployee,
  ]);

  useEffect(() => {
    AI_getEmployeeList.call();
  }, []);

  return (
    <Box sx={{ width: "100%", p: 2 }}>
      <Box className={classes.headContainer}>
        <Box className={classes.headLeft}>
          <TextField
            placeholder="Search parent assets"
            variant="outlined"
            fullWidth
            onChange={(e) => setAssetSearchTerm(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            placeholder="Search users name"
            variant="outlined"
            fullWidth
            onChange={(e) => setUserSearchTerm(e.target.value)}
            sx={{ mb: 2 }}
          />
        </Box>
        <Button
          variant="contained"
          onClick={handleOpenAddDialog}
          sx={{ mb: 2 }}
        >
          Add Parent Assets
        </Button>
      </Box>

      {assetsReduxState?.data?.rows
        ?.filter((asset) => asset.is_parent)
        ?.map((asset, index) => (
          <Accordion key={index} onClick={() => handleParentAssets(asset)} className={classes.accrodianMain}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel1a-content"
              id="panel1a-header"
            >
              <Typography sx={{ flexGrow: 1 }}>
                <span style={{ fontWeight: "bold" }}>Parent Name:</span>{" "}
                {asset?.title || "Not available"}
                <span style={{ marginLeft: "10px", fontWeight: "bold" ,marginRight:"4px" }}>
                  Employee Name: 
                </span>
                <span style={{ fontStyle: "italic", color: "rgb(var(--color-muted))" }}>
                  {asset?.employee?.first_name || "Not available"}{" "}
                  {asset?.employee?.last_name}
                </span>
                <span style={{ marginLeft: "10px", fontWeight: "bold" ,marginRight:"4px" }}>
                  Mac address:
                </span>
                <span style={{ fontStyle: "italic", color: "rgb(var(--color-muted))" }}>
                  {asset?.mac_address || "Not available"}
                </span>
                <span style={{ marginLeft: "10px", fontWeight: "bold" ,marginRight:"4px"}}>
                  I.P. address:
                </span>
                <span style={{ fontStyle: "italic", color: "rgb(var(--color-muted))" }}>
                  {asset?.ip_address || "Not available"}
                </span>
                <span style={{ fontWeight: "bold", marginLeft: "10px" }}>
                  {" "}
                  Status:
                </span>{" "}
                <span
                  style={{
                    color: "rgb(var(--color-text))",
                    backgroundColor: getStatusBackgroundColor(asset?.status),
                    borderRadius: "4px",
                    fontWeight: "bold",
                    paddingLeft:"5px",
                    paddingRight:"5px",
                    paddingTop: "3px",
                    paddingBottom: "3px",
                  }}
                >
                  {asset?.status || (
                    <span
                      style={{
                        paddingLeft:"5px",
                        paddingRight:"5px",
                        color: "rgb(var(--color-text))",
                        backgroundColor: getStatusBackgroundColor("inuse"),
                        paddingTop: "3px",
                        paddingBottom: "3px",
                        borderRadius: "4px",
                        fontWeight: "bold",
                      }}
                    >
                      inuse
                    </span>
                  )}
                </span>
                <span style={{ marginLeft: "10px", fontWeight: "bold" ,marginRight:"4px"}}>
                  Created date:
                </span>
                <span style={{ fontStyle: "italic", color: "rgb(var(--color-muted))" }}>
                  {formatDate(asset?.createdAt) || "Not available"}
                </span>
                <span style={{ marginLeft: "10px", fontWeight: "bold" ,marginRight:"4px"}}>
                  Assigned date:
                </span>
                <span style={{ fontStyle: "italic", color: "rgb(var(--color-muted))" }}>
                  {formatDate(asset?.assign_date_to_emp) || "Not available"}
                </span>
              </Typography>
              <Tooltip title="Edit Parent Asset" arrow>
              <IconButton onClick={(e) => handleEditClick(index, e, asset)}>
                <EditIcon />
              </IconButton>

              </Tooltip>

              <Tooltip title="Delete Parent Asset" arrow>
                <IconButton
                onClick={() => handleDeleteAssetClick(index, asset)}>
                  <DeleteIcon 
                  style={{color:"rgb(var(--color-danger))"}}
                  />
                </IconButton>
              </Tooltip>

            </AccordionSummary>

            <AccordionDetails 
            className={classes.ChildAssets}>
              <List className={classes.assetsListItems}>
                {asset?.child?.length > 0 &&
                  asset?.child?.map((child, childIndex) => (
                    <ListItem key={childIndex}>
                      <ListItemText
                        primary={`Asset: ${child?.title}  (Serial number: ${
                          child?.serial_number && child.serial_number !== "null"
                            ? child.serial_number
                            : "Not available"
                        }) Brand : ${
                          child?.assets_brand?.name || "Not available"
                        }`}
                      />
                       <Tooltip title="Child Status" arrow>

                      <span
                        style={{
                          color: "rgb(var(--color-text))",
                          backgroundColor: getStatusBackgroundColor(
                            asset?.status || "inuse"
                          ),
                          position:"relative",
                          top:"2px",
                          right:"10px",
                          padding: "0 4px",
                          borderRadius: "4px",
                          fontWeight: "bold",
                        }}
                      >
                        {asset?.status || "inuse"}
                      </span>

                       </Tooltip>
                      <Tooltip title="Edit Child" arrow>

                      <IconButton
                        onClick={() =>
                          handleEditChildClick(
                            index,
                            childIndex,
                            child,
                            (editRecordData.actionType = "edit"),
                            asset?.title
                          )
                        }
                      >
                        <EditIcon />
                      </IconButton>
                      </Tooltip>

                      <Tooltip title="Remove Child" arrow>
                          <IconButton
                          style={{
                          position:"relative",
                          top:"2px"
                          }}
                            onClick={() =>
                              handleDeleteChildClick(index, childIndex, child)
                            }
                          >
                            <RemoveCircleIcon style={{ color: "rgb(var(--color-tone-red))" }} />
                          </IconButton>
                        </Tooltip>
                    </ListItem>
                  ))}
                <Button onClick={() => handleOpenAddChildDialog(index,asset)}>
                  Add Child Asset
                </Button>
              </List>
            </AccordionDetails>
          </Accordion>
        ))}

      {/* Add Asset Dialog */}
      <Dialog open={openAddDialog} onClose={handleCloseAddDialog}>
        <DialogTitle>Add Asset</DialogTitle>
        <DialogContent>
          <TextField
           error={error}
           InputLabelProps={{
            style: { paddingTop: "2px" }, 
          }}
          sx={{
            "& .MuiInputBase-root": {
              paddingTop: "4px", 
            },
          }}
           helperText={error ? "This field is required" : ""} 
            autoFocus
            margin="dense"
            label="Parent asset name"
            fullWidth
            variant="outlined"
            value={newAssetName}
            onChange={(e) =>
              handleChangeParentName(e)
              
            }
          />
          <TextField
            autoFocus
            margin="dense"
            label="Mac address"
            fullWidth
            variant="outlined"
            value={macAddress}
            onChange={(e) => setMacAddress(e.target.value)}
          />
          <TextField
            autoFocus
            margin="dense"
            label="I.P. address"
            fullWidth
            variant="outlined"
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
            sx={{
              "& .MuiInputBase-root": {
                paddingTop: "4px", 
              },
            }}
            InputLabelProps={{
              style: { paddingTop: "2px" }, 
            }}
          />
          <CommonAutocomplete
            options={employeesReduxState?.data?.rows || []}
            getOptionLabel={(option) =>
              `${option?.first_name || ""} ${option?.last_name || ""}`
            }
            value={form.selectedEmployee}
            onChange={handleEmployeeChange}
            name="stockItems"
            inputPlaceholder="Users"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddDialog}>Cancel</Button>
          <Button
            onClick={() =>
              handleAddAsset(
                form.selectedEmployee,
                newAssetName,
                macAddress,
                ipAddress
              )
            }
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Asset Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleClose}
        className={classes.dialogContainer}
      >
        <DialogTitle>Edit Asset</DialogTitle>
        <DialogContent>
          <FormControl fullWidth>
            <TextField
              autoFocus
              margin="dense"
              label="Parent asset name"
              fullWidth
              variant="outlined"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
            />
            <TextField
              autoFocus
              margin="dense"
              label="Mac address"
              fullWidth
              variant="outlined"
              value={macAddress}
              onChange={(e) => setMacAddress(e.target.value)}
            />
            <TextField
              autoFocus
              margin="dense"
              label="I.P. address"
              fullWidth
              variant="outlined"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
            />
            <CommonAutocomplete
              options={employeesReduxState?.data?.rows || []}
              getOptionLabel={(option) =>
                `${option?.first_name || ""} ${option?.last_name || ""}`
              }
              value={form.selectedEmployee}
              onChange={handleEmployeeChange}
              name="userName"
              inputPlaceholder="Select Employee"
            />
            <CommonAutocomplete
              options={stautsBar}
              getOptionLabel={(option) => option}
              value={status || form?.selectedStatus}
              onChange={(event, newValue) => setStauts(newValue)}
              name="status"
              inputPlaceholder="status"
            />
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button
            onClick={() =>
              handleSaveAction(form, parentId, macAddress, ipAddress)
            }
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Child Asset Dialog */}
      <Dialog
        style={{ display: `${showStockSelection ? "block" : "none"}` }}
        open={openAddChildDialog}
        onClose={handleCloseAddChildDialog}
        className={classes.dialogContainer}
      >
        <DialogTitle>Add Child Asset</DialogTitle>
        <DialogContent>
          {alertMessage && (
            <div style={{ color: "rgb(var(--color-tone-green))", marginBottom: "10px" }}>
              {alertMessage}
            </div>
          )}
          <FormControlLabel
            control={
              <Checkbox
                checked={showStockSelection}
                onChange={(e) => handleStockSlection(e)}
              />
            }
            label="Select from existing assets"
          />

          {showStockSelection ? (
            <CommonAutocomplete
              options={Array.from(
                new Map(
                  childAssetOptions.filter((item) => !(item.status === "destroyed" || item.status === "archived"))
                  ?.map((item) =>  [item.id, item])
                ).values()
              )}
              getOptionLabel={(option) => option.title} 
              renderOption={(props, option) => (
                <li {...props}>
                  <span>
                    <strong>Asset name:</strong>{" "}
                    <span style={{ color: "rgb(var(--color-muted))" }}>{option?.title}</span>,{" "}
                    <strong>Brand:</strong>{" "}
                    <span style={{ color: "rgb(var(--color-muted))" }}>
                      {option?.brand || "Not available!"}
                    </span>
                    , <strong>S.N.:</strong>{" "}
                    <span style={{ color: "rgb(var(--color-muted))" }}>
                      {option.serial_number && option.serial_number === "null"
                        ? "Not available!"
                        : option?.serial_number}
                    </span>
                  </span>
                </li>
              )}
              value={selectedAsset}
              onChange={(event, newValue) => setSelectedAsset(newValue)}
              name="stockItems"
              inputPlaceholder="Stock Assets"
            />
          ) : (
            <>
              <AssetsAddandEditPopup
                openStatus={openAddChildDialog}
                handleCloseAction={handleCloseAddChildDialog}
                actionType={editRecordData.actionType}
                editData={editRecordData.editRecord}
                assetSearchTerm={assetSearchTerm}
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddChildDialog} color="primary">
            Cancel
          </Button>
          <Button onClick={handleAddChildAsset} color="primary">
            Add Child Asset
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        openStatus={openDeleteDialog}
        confirmAction={(status) => (status ? handleConfirmDelete() : handleCloseDeleteDialog())}
        confirmText={`Are you sure you want to delete this ${deleteTarget.type === "parent" ? "asset" : "child asset"}?`}
      />
      <ConfirmDeleteDialog
        openStatus={parentDialougOpenStatus}
        confirmAction={(status) => {
          handleDeleteConfirmAssetClick(parentAsset, status);
        }}
        confirmText="Are you sure you want to delete this parent asset ? "
        headingText="Delete Parent Asset"
      />
      <ConfirmDeleteDialog
      icon={<ConfirmIcon icon={RemoveCircleIcon} tone="red" />}
        childStatus={true}
        btnLable={"Remove"}
        onStatusChange={handleStatusChange}
        openStatus={childAssetsOpenStatus}
        confirmAction={(status) => {
          handleConfirmDeleteChildClick(status, child);
        }}
        confirmText="Are you sure you want to remove this child asset ? "
        headingText="Remove Child Asset"
      />
      <ToastContainer autoClose={2000} />
    </Box>
  );
};

export default AssetManagement;
