import * as React from "react";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { AI_addAssets, AI_getAssetsList } from "APIs/assets";
import { AI_deleteAssets } from "APIs/assets";
import { Autocomplete, TextField } from "@mui/material";
import { AI_getModelsList } from "APIs/assets_model";
import { AI_getBrandList } from "APIs/brand";
import * as XLSX from "xlsx";
import { AI_getItemList } from "APIs/item";
import { AI_getSupplierList } from "APIs/supplier";
import Tooltip from "@mui/material/Tooltip";

import CloseIcon from "@mui/icons-material/Close";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  TableContainer,
  DialogActions,
  TableHead,
} from "@mui/material";
import { makeStyles } from "../../../node_modules/@mui/styles/index";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const AssetsAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Assets/AssetsAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  tdContainer: {
    width: "max-content",
    minWidth: "max-content",
    maxWidth: "max-content",
  },
  selectedContainer: {
    width: "100%",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    [theme.breakpoints.down("sm")]: {
      "& > *": { flex: "1 1 100%", marginRight: "0 !important", maxWidth: "none !important" },
    },
  },
  leftBar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    rowGap: "8px",
  },
  actionsContainer: {
    width: "100%",
    display: "flex",
    justifyContent: "space-between",
  },
}));
export default function Supplier() {
  const classes = useStyle();

  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
  });
  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  const [open, setOpen] = React.useState(false);

  const handleOpen = () => setOpen(true);
  // Handle dialog open and close
  const handleClose = () => setOpen(false);
  const [importedData, setImportedData] = React.useState([]);
  const fileInputRef = React.useRef(null);
  const [selectedFile, setSelectedFile] = React.useState(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [hiddenColumns, setHiddenColumns] = React.useState(() => {
    const storedHiddenColumns = localStorage.getItem("hiddenColumns");
    return storedHiddenColumns ? JSON.parse(storedHiddenColumns) : [];
  });
  const [selectModel, setSelectedModel] = React.useState();
  const [selectBrand, setSelectedBrand] = React.useState();
  const [selectUser, setSelectedUser] = React.useState({
    first_name: null,
    last_name: null,
  });

  const [checkedIds, setCheckedIds] = React.useState([]);
  const [parentCount, setParentCount] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [search, setSearch] = React.useState("");
  const [formData, setFormData] = React.useState({
    id: null,
    title: null,
  });
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  // assets data from api
  const assetsReduxState = useInstance(AI_getAssetsList);
  const modelsReduxState = useInstance(AI_getModelsList);
  const brandReduxState = useInstance(AI_getBrandList);
  const itemReduxState = useInstance(AI_getItemList);
  const supplierReduxState = useInstance(AI_getSupplierList);
  const exportToExcel = (data, fileName) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}.xlsx`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // for save page name on redux
  useStorePageName({ data: "Asset Management" });
  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };
  const handleSelectAllClick = (event) => {
    const parentCountVal = assetsReduxState?.data?.rows?.map((n) => {
      if (n.is_parent === true) {
        setParentCount([...parentCount, n.id]);
      }
    });

    // here send only if it is child assets!
    if (event.target.checked) {
      const newSelected = assetsReduxState?.data?.rows?.map((n) => {
        if (n.is_parent === false) {
          return n.id;
        }
      });
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete assets pop up
  const confirmDeleteAssetsAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteAssets.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteAssets.call({
          params: {
            id: [deleteRecordData.deleteId],
          },
        });
      }
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
      setCheckedIds([]);
    } else {
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
    }
  };

  // delete assets
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit assets
  const editAssetsAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // clone assets
  const handleClone = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "clone",
      popupStatus: true,
    });
  };

  // add assets
  const addAssetsAction = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: true,
    });
  };

  // close popup
  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const debounceGetSpplierList = React.useCallback(
    debounce(
      (search) => {
        AI_getAssetsList.call({
          params: {
            q: search,
            order_by: ordering.order_by,
            sort_by: ordering.sort_by,
            page: page,
          },
        });
      },
      [500]
    ),
    []
  );

  const handleAssetClosure = (assets) => {
    const handleSetModel = () => {
      modelsReduxState &&
        modelsReduxState?.data?.rows?.map((model) => {
          setFormData({
            id: model?.id,
            title: model?.title,
          });
        });
    };
    const handleSetBrand = () => {
      modelsReduxState &&
        modelsReduxState?.data?.rows?.map((brand) => {
          setFormData({
            id: brand?.id,
            title: brand?.name,
          });
        });
    };
    const handleSetUser = () => {
      assetsReduxState &&
        assetsReduxState?.data?.rows?.map((user) => {
          setFormData({
            id: user?.id,
            title: `${user?.employee?.first_name} ${user?.employee?.last_name}`,
          });
        });
    };
    if (assets === "model") {
      handleSetModel();
    }
    if (assets === "brand") {
      handleSetBrand();
    }
    if (assets === "user") {
      handleSetUser();
    }
  };

  React.useEffect(() => {
    const fetchAssets = () => {
      const params = {
        q: search,
        order_by: ordering.order_by,
        sort_by: ordering.sort_by,
        page: page,
      };

      if (selectModel) {
        params.model = selectModel?.title;
      }

      if (selectBrand) {
        params.brand = selectBrand?.name;
      }

      if (selectUser?.employee?.first_name && selectUser?.employee?.last_name) {
        params.employee =
          `${selectUser?.employee?.first_name} ${selectUser?.employee?.last_name}`
            .toLowerCase()
            .trim();
      }

      AI_getAssetsList.call({ params });
    };

    const fetchModelsAndBrands = () => {
      if (!selectModel) {
        AI_getModelsList.call({
          params: {
            q: "",
            order_by: ordering.order_by,
            sort_by: ordering.sort_by,
            page: 10,
          },
        });
      }

      if (!selectBrand) {
        AI_getBrandList.call({
          params: {
            q: "",
          },
        });
      }
    };

    fetchAssets();
    fetchModelsAndBrands();

    handleAssetClosure(
      selectModel
        ? "model"
        : selectBrand
        ? "brand"
        : selectUser.first_name
        ? "user"
        : null
    );
  }, [selectModel, selectBrand, selectUser, search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  const handleDialog = () => {
    setOpen(false);
    setImportedData([]);
    setSelectedFile(null);
  };
  // table title
  const [headCells, setHeadCells] = React.useState([
    { sr: 1, id: "title", label: "Title", isVisible: true, isSortable: true },
    { sr: 2, id: "status", label: "Status", isVisible: true, isSortable: true },
    {
      sr: 3,
      id: "employee",
      label: "User Name",
      type: "child",
      child_name: "first_name",
      child_last: "last_name",
      isSortable: true,
      isVisible: true,
    },
    {
      sr: 4,
      id: "assets_brand",
      label: "Brand Name",
      type: "child",
      child_name: "name",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 5,
      id: "assets_item",
      label: "Item",
      type: "child",
      child_name: "title",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 6,
      id: "assets_model",
      label: "Model",
      type: "child",
      child_name: "title",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 7,
      id: "serial_number",
      label: "Serial Number",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 8,
      id: "purchase_date",
      label: "Purchase Date",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 9,
      id: "purchase_price",
      label: "Purchase Price",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 10,
      id: "warranty_date",
      label: "Warranty Date",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 11,
      id: "tax",
      label: "Tax Amount",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 12,
      id: "cgst_per",
      label: "CGST Per",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 13,
      id: "sgst_per",
      label: "SGST Per",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 14,
      id: "igst_per",
      label: "IGST Per",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 15,
      id: "final_price",
      label: "Final Price",
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 16,
      id: "location",
      label: "Location",
      style: { textTransform: "capitalize" },
      isVisible: true,
      isSortable: true,
    },
    {
      sr: 17,
      id: "assets_supplier",
      label: "Supplier Name",
      type: "child",
      child_name: "title",
      style: { textTransform: "capitalize" },
      isVisible: true,
      isSortable: true,
    },
    { sr: 18, id: "notes", label: "Notes", isVisible: true, isSortable: true },
  ]);

  const handleImportAndSubmit = async (
    event,
    modelsReduxState,
    brandsReduxState,
    suppliersReduxState,
    assetsReduxState
  ) => {
    const file = event.target.files[0];
    if (!file) {
      alert("Please select a file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const importedData = XLSX.utils.sheet_to_json(worksheet, {
          defval: "",
        });

        const modelsData = modelsReduxState?.data?.rows || [];
        const brandsData = brandsReduxState?.data?.rows || [];
        const itemData = itemReduxState?.data?.rows || [];
        const suppliersData = suppliersReduxState?.data?.rows || [];
        const assetsData = assetsReduxState?.data?.rows || [];

        const formattedData = importedData.map((row) => {
          const model = modelsData.find(
            (model) => model.name === row.ModelName
          );
          const brand = brandsData.find(
            (brand) => brand.name === row.BrandName
          );
          const item = itemData.find((item) => item.title === row.Item);
          const assets = assetsData.find((item) => {
            if (item.title === row.Item) {
              return item?.parent_id;
            }
          });
          const supplier = suppliersData.find(
            (supplier) => supplier.title === row.SupplierName
          );

          return {
            parent_id: row?.parent_id,
            employee_id: row?.employee_id,
            title: row.Title || "",
            item_id: item ? item.id : null,
            item: row?.Item || "",
            brand_id: brand ? brand.id : null,
            model_id: model ? model.id : null,
            invoice_number: row.InvoiceNumber || "",
            supplier_id: supplier ? supplier.id : null,
            serial_number: row.SerialNumber || "",
            purchase_date: row.PurchaseDate || "",
            purchase_price: row.PurchasePrice || "",
            tax: row.Tax || null,
            cgst_per: row.CGST_Per || "",
            sgst_per: row.SGST_Per || "",
            igst_per: row.IGST_Per || "",
            final_price: row.FinalPrice || "",
            warranty_date: row.WarrantyDate || "",
            notes: row.Notes || "",
            status: row.Status || "",
            location: row.Location || "",
            is_parent: row.is_parent || false,
            model_name: model.title,
            brand_name: brand.name,
            item_name: item.title,
            supplier_name: supplier.title,
          };
        });

        setImportedData(formattedData);
        setDialogOpen(true);
      } catch (error) {
        alert(
          `Error reading the file! , Please fill all require fields: ${error.message}`
        );
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleSubmit = async () => {
    const hasEmptyFields = importedData.some(
      (data) =>
        !data?.title.trim("") ||
        !data?.item_name.trim() ||
        !data?.brand_name.trim("") ||
        !data?.model_name.trim() ||
        !data?.supplier_name.trim() ||
        !data?.purchase_date ||
        !data?.purchase_price ||
        !data?.final_price ||
        !data?.status.trim() ||
        !data?.serial_number
    );

    if (hasEmptyFields) {
      alert("Please fill in all required fields before submitting.");
      return;
    }

    const responses = await Promise.all(
      importedData.map(async (data) => {
        const formData = new FormData();

        Object.keys(data).forEach((key) => {
          const value = data[key];

          if (
            [
              "sgst_per",
              "cgst_per",
              "igst_per",
              "final_price",
              "purchase_price",
              "tax",
            ].includes(key)
          ) {
            const numericValue =
              value && !isNaN(Number(value)) ? Number(value) : 0;
            formData.append(key, numericValue);
          } else if (["warranty_date", "purchase_date"].includes(key)) {
            if (value && !isNaN(new Date(value).getTime())) {
              const date = new Date(value);
              const dateValue = `${date.getFullYear()}-${
                date.getMonth() + 1
              }-${date.getDate()}`;
              formData.append(key, dateValue);
            } else {
              formData.append(key, "");
            }
          } else {
            formData.append(key, value || "");
          }
        });

        try {
          const response = await AI_addAssets.call({
            headers: { "Content-Type": "multipart/form-data" },
            params: formData,
          });
          return response;
        } catch (error) {
          console.error("API Error for data:", data, "Error:", error);
          return null;
        }
      })
    );

    alert("Data imported and submitted successfully!");
    setOpen(false);
    setImportedData([]);
    setSelectedFile(null);
  };

  // const handleRowEdit = (index, field, value) => {
  //   const newData = [...importedData];
  //   newData[index][field] = value;
  //   setImportedData(newData);
  // };
  const handleRowEdit = (index, field, value, type) => {
    const newData = [...importedData];
    if (type === "brand") {
      newData[index].brand_id = value?.id || null;
      newData[index].brand_name = value?.name || "";
    } else if (type === "item") {
      newData[index].item_id = value?.id || null;
      newData[index].item_name = value?.title || "";
    } else if (type === "model") {
      newData[index].model_id = value?.id || null;
      newData[index].model_name = value?.title || "";
    } else {
      newData[index][field] = value;
    }
    setImportedData(newData);
  };

  const handleRowDelete = (index) => {
    const newData = importedData.filter((_, i) => i !== index);
    setImportedData(newData);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    const d = new Date(date);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, "0");
    const day = d.getDate().toString().padStart(2, "0");
    return `${year}/${month}/${day}`;
  };

  const handleExport = () => {
    const tableData = assetsReduxState?.data?.rows || [];
    const parentData = tableData.filter((data) => data.is_parent === true);
    const childData = tableData.filter((data) => data.is_parent === false);

    const parentMap = new Map(
      parentData.map((parent) => [
        parent.id,
        {
          title: parent.title,
          mac_address: parent.mac_address || "N/A",
          ip_address: parent.ip_address || "N/A",
        },
      ])
    );

    const modifiedChildData = childData.map((data, index) => {
      const parentDetails = parentMap.get(data.parent_id) || {
        title: "N/A",
        mac_address: "N/A",
        ip_address: "N/A",
      };
      return {
        "Sr. No.": index + 1,
        Title: data.title || "N/A",
        Item: data.Item || "N/A",
        Parent_Assets: parentDetails.title,
        Parent_MacAddress: parentDetails.mac_address,
        Parent_IPAddress: parentDetails.ip_address,
        UserName:
          `${data.employee?.first_name || ""} ${
            data.employee?.last_name || ""
          }`.trim() || "N/A",
        Location: data.location || "N/A",
        SupplierName: data.assets_supplier?.title || "N/A",
        BrandName: data.assets_brand?.name || "N/A",
        Item: data.assets_item?.title || "N/A",
        Model: data.assets_model?.title || "N/A",
        SerialNumber: data.serial_number || "N/A",
        PurchaseDate: formatDate(data.purchase_date),
        PurchasePrice: data.purchase_price || "N/A",
        Tax: data.tax || "N/A",
        CGST_Per: data.cgst_per || "N/A",
        SGST_Per: data.sgst_per || "N/A",
        IGST_Per: data.igst_per || "N/A",
        InvoiceNumber: data.invoice_number || "N/A",
        FinalPrice: data.final_price || "N/A",
        WarrantyDate: formatDate(data.warranty_date),
        Notes: data.notes || "N/A",
        Status: data.status || "N/A",
        parent_id: data.parent_id,
        employee_id: data.employee_id,
      };
    });

    const modifiedParentData = parentData.map((data, index) => ({
      "Sr. No.": index + 1,
      Title: data.title || "N/A",
      "Mac Address": data.mac_address || "N/A",
      "IP Address": data.ip_address || "N/A",
      CreatedAt: formatDate(data.createdAt),
      "Assign Date": formatDate(data.updatedAt),
      Notes: data.notes || "N/A",
      Status: data.status || "N/A",
    }));

    exportToExcel(modifiedChildData, "ChildAssetsData");
    exportToExcel(modifiedParentData, "ParentAssetsData");
  };
  const handleExportTemplate = () => {
    const templateHeaders = [
      { "Sr. No.": "N/A" },
      { Title: "N/A" },
      { Item: "N/A" },
      { Location: "N/A" },
      { SupplierName: "N/A" },
      { BrandName: "N/A" },
      { Model: "N/A" },
      { SerialNumber: "N/A" },
      { PurchaseDate: "N/A" },
      { PurchasePrice: "N/A" },
      { Tax: "N/A" },
      { CGST_Per: "N/A" },
      { SGST_Per: "N/A" },
      { IGST_Per: "N/A" },
      { InvoiceNumber: "N/A" },
      { FinalPrice: "N/A" },
      { WarrantyDate: "N/A" },
      { Notes: "N/A" },
      { Status: "N/A" },
    ];

    const formattedTemplate = [
      templateHeaders.reduce((acc, header) => {
        const key = Object.keys(header)[0];
        acc[key] = header[key];
        return acc;
      }, {}),
    ];

    // Export to Excel
    exportToExcel(formattedTemplate, "Template");
  };

  React.useEffect(() => {
    localStorage.setItem("hiddenColumns", JSON.stringify(hiddenColumns));
  }, [hiddenColumns]);

  React.useEffect(() => {
    const updatedHeadCells = headCells.map((cell) => {
      const hideColumn = hiddenColumns.find(
        (hiddenColumn) => hiddenColumn.sr === cell.sr
      );
      return { ...cell, isVisible: !hideColumn };
    });
    setHeadCells(updatedHeadCells);
  }, [hiddenColumns, headCells]);

  React.useEffect(() => {
    AI_getItemList.call({
      params: {
        q: "",
      },
    });
    AI_getSupplierList.call({
      params: {
        q: "",
      },
    });
  }, []);
  return (
    <div>
      <div className={classes.selectedContainer}>
        <Autocomplete
          style={{ marginRight: "15px", maxWidth: "70vw", overflowX: "scroll" }}
          sx={{
            "& .MuiOutlinedInput-root": {
              padding: "3px",
              paddingRight: "200px !important",
            },
          }}
          multiple
          options={headCells.filter((cell) => cell.isVisible)}
          getOptionLabel={(option) => option.label}
          value={hiddenColumns}
          onChange={(event, newValue, reason) => {
            if (reason === "clear") {
              setHiddenColumns([]);
            } else {
              setHiddenColumns(newValue);
            }
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              margin="dense"
              fullWidth
              label="Select Columns to Hide"
              sx={{
                "& .MuiInputBase-root": {
                  paddingTop: "4px", 
                },
                "& .MuiInputLabel-root": {
                  paddingTop: "1px !important", 
                },
              }}
              InputLabelProps={{
                style: { paddingTop: "2px" }, 
              }}
            />
          )}
        />

        <Autocomplete
          style={{ marginRight: "15px" }}
          value={selectUser}
          onChange={(event, newValue) =>
            setSelectedUser(newValue || { first_name: null, last_name: null })
          }
          options={Array.from(
            new Map(
              (assetsReduxState?.data?.rows || [])
                .filter((row) => row.employee)
                .map((row) => [
                  `${row.employee.first_name} ${row.employee.last_name}`,
                  row,
                ])
            ).values()
          )}
          getOptionLabel={(option) =>
            option.employee
              ? `${option.employee.first_name} ${option.employee.last_name}`
              : ""
          }
          renderInput={(params) => (
            <TextField
              InputLabelProps={{
                style: { paddingTop: "2px !important" },
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  padding: "3px",
                  paddingRight: "100px !important",
                },
                "& .MuiInputLabel-root": {
                  paddingTop: "1px !important",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                  marginRight: "10px",
                },
              }}
              {...params}
              label="Select User"
            />
          )}
        />

        <Autocomplete
          style={{ marginRight: "15px" }}
          value={selectBrand?.title} // Controlled value
          onChange={(event, newValue) => setSelectedBrand(newValue)}
          options={brandReduxState?.data?.rows}
          getOptionLabel={(option) => option.name}
          renderInput={(params) => (
            <TextField
              sx={{
                "& .MuiOutlinedInput-root": {
                  padding: "3px",
                  paddingRight: "100px !important",
                },
                "& .MuiInputLabel-root": {
                  paddingTop: "1px !important",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                  marginRight: "10px",
                },
              }}
              {...params}
              label="Select Brand"
            />
          )}
        />
        <Autocomplete
          style={{ marginRight: "15px" }}
          value={selectModel?.title}
          onChange={(event, newValue) => setSelectedModel(newValue)}
          options={modelsReduxState?.data?.rows}
          getOptionLabel={(option) => option.title}
          renderInput={(params) => (
            <TextField
              sx={{
                "& .MuiOutlinedInput-root": {
                  padding: "3px",
                  paddingRight: "100px !important",
                },
                "& .MuiInputLabel-root": {
                  paddingTop: "1px !important",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                },
                "& .MuiAutocomplete-clearIndicator": {
                  position: "absolute",
                  right: "10px",
                  top: "25px",
                  transform: "translateY(-50%)",
                  marginRight: "10px",
                },
              }}
              {...params}
              label="Select Model"
            />
          )}
        />
      </div>

      <div className={classes.actionsContainer}>
        <div className={classes.leftBar}>
          {checkedIds.length ? (
            <Button variant="outlined" onClick={deleteDeleteAction}>
              Delete ({checkedIds.length - Number(parentCount.length + 1) + 1})
            </Button>
          ) : (
            <Tooltip title="Add New Asset" arrow>
              <Button
                variant="outlined"
                onClick={addAssetsAction}
                startIcon={<AddIcon />}
              >
                Add
              </Button>
            </Tooltip>
          )}
          <SearchTextField
            style={{
              marginLeft: "10px",
              position: "relative",
              bottom: "1.5px",
            }}
            search={search}
            handleSearch={handleSearch}
          />
          <Button
            variant="contained"
            onClick={handleOpen}
            style={{
              backgroundColor: "rgb(var(--color-tone-green))",
              color: "rgb(var(--color-surface))",
              textTransform: "none",
            }}
          >
            Import
          </Button>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          marginLeft: "10px",
          top: "7px",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div style={{ position: "relative", display: "inline-block" }}>
          <Dialog open={open} onClose={handleClose} maxWidth="lg">
            <DialogContent>
    

              <DialogTitle
                sx={{

                  borderBottom: "2px solid rgb(var(--color-border))", 
                  color: "rgb(var(--color-muted))", 
                  fontWeight: "bold",
                  paddingBottom: "10px",
                  marginBottom: "20px",
                  fontSize: "1.5rem",
                }}
              >
                      Please select a file to import. Ensure the format is correct.
              </DialogTitle>
              <div className={classes.rightBar} style={{marginLeft:"12px"}}>
                <Tooltip title="Export Template" arrow>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleExportTemplate}
                    style={{
                      marginRight: "15px",
                      height: "40.5px",
                      position: "relative",
                      bottom: "2px",
                    }}
                  >
                    Export Template
                  </Button>
                </Tooltip>
                <Tooltip title="Export data to excel" arrow>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleExport}
                    style={{
                      marginRight: "15px",
                      height: "40.5px",
                      position: "relative",
                      bottom: "2px",
                    }}
                  >
                    Export data to excel
                  </Button>
                </Tooltip>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    setSelectedFile(file || null);
                    if (file) {
                      handleImportAndSubmit(
                        e,
                        modelsReduxState,
                        brandReduxState,
                        supplierReduxState,
                        assetsReduxState
                      );
                    }
                  }}
                  style={{
                    padding: "8px 16px",
                    fontSize: "16px",
                    borderRadius: "4px",
                    backgroundColor: "rgb(var(--color-tone-green))",
                    color: "rgb(var(--color-surface))",
                    border: "1px solid rgb(var(--color-tone-green))",
                    cursor: "pointer",
                    marginBottom: "8px",
                    display: "inline-block",
                    width: "max-content",
                    height: "max-content",
                  }}
                />

                {selectedFile && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "8px",
                    }}
                  >
                    <span style={{ fontSize: "14px" }}>
                      <Tooltip title="Remove File" arrow>
                        <CloseIcon
                          style={{
                            position: "relative",
                            top: "3px",
                            color: "rgb(var(--color-tone-red))",
                            cursor: "pointer",
                            fontSize: "18px",
                          }}
                          onClick={() => {
                            setSelectedFile(null);
                            if (fileInputRef.current) {
                              fileInputRef.current.value = "";
                            }
                          }}
                        />
                      </Tooltip>
                    </span>
                  </div>
                )}
              </div>
              <DialogContent>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Title</TableCell>
                        <TableCell>Item</TableCell>
                        <TableCell>Brand</TableCell>
                        <TableCell>Model</TableCell>
                        <TableCell>Serial Number</TableCell>
                        <TableCell>Invoice Number</TableCell>
                        <TableCell>Location</TableCell>
                        <TableCell>Final Price</TableCell>
                        <TableCell>Purchase Price</TableCell>
                        <TableCell>Tax</TableCell>
                        <TableCell>CGST</TableCell>
                        <TableCell>SGST</TableCell>
                        <TableCell>IGST</TableCell>
                        <TableCell>Warranty Date</TableCell>
                        <TableCell>Purchase Date</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Supplier</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {importedData.map((row, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <TextField
                              error={!row?.title}
                              required
                              helperText={
                                !row?.title ? "This field is required" : ""
                              }
                              className={classes.tdContainer}
                              value={row?.title || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "title", e.target.value)
                              }
                            />
                          </TableCell>

                          <TableCell>
                            <Autocomplete
                              style={{ width: "150px" }}
                              value={
                                itemReduxState?.data?.rows.find(
                                  (item) => item?.title === row?.item_name
                                ) || null
                              }
                              onChange={(e, newValue) =>
                                handleRowEdit(
                                  index,
                                  "item",
                                  newValue ? newValue : "",
                                  "item"
                                )
                              }
                              options={itemReduxState?.data?.rows || []}
                              getOptionLabel={(option) => option?.title || ""}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Item"
                                  error={!row?.item_name}
                                  required
                                  helperText={
                                    !row?.item_name
                                      ? "This field is required"
                                      : ""
                                  }
                                  fullWidth
                                />
                              )}
                            />
                          </TableCell>

                          <TableCell>
                            <Autocomplete
                              style={{ width: "150px" }}
                              value={
                                brandReduxState?.data?.rows.find(
                                  (brand) => brand.name === row?.brand_name
                                ) || null
                              }
                              onChange={(e, newValue) =>
                                handleRowEdit(
                                  index,
                                  "brand_name",
                                  newValue ? newValue : "",
                                  "brand"
                                )
                              }
                              options={brandReduxState?.data?.rows || []}
                              getOptionLabel={(option) => option?.name || ""}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Brand"
                                  error={!row?.brand_name}
                                  required
                                  helperText={
                                    !row?.brand_name
                                      ? "This field is required"
                                      : ""
                                  }
                                  fullWidth
                                />
                              )}
                            />
                          </TableCell>

                          <TableCell>
                            <Autocomplete
                              style={{ width: "150px" }}
                              value={
                                modelsReduxState?.data?.rows.find(
                                  (model) => model.title === row?.model_name
                                ) || null
                              }
                              onChange={(e, newValue) =>
                                handleRowEdit(
                                  index,
                                  "model_name",
                                  newValue ? newValue : "",
                                  "model"
                                )
                              }
                              options={modelsReduxState?.data?.rows || []}
                              getOptionLabel={(option) => option?.title || ""}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Model"
                                  error={!row?.model_name}
                                  required
                                  helperText={
                                    !row?.model_name
                                      ? "This field is required"
                                      : ""
                                  }
                                  fullWidth
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.serial_number}
                              required
                              helperText={
                                !row?.serial_number
                                  ? "This field is required"
                                  : ""
                              }
                              className={classes.tdContainer}
                              value={row?.serial_number || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "serial_number",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.invoice_number || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "invoice_number",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.location || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "location", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.final_price}
                              required
                              helperText={
                                !row?.final_price
                                  ? "This field is required"
                                  : ""
                              }
                              className={classes.tdContainer}
                              value={row?.final_price || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "final_price",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.purchase_price}
                              required
                              helperText={
                                !row?.purchase_price
                                  ? "This field is required"
                                  : ""
                              }
                              className={classes.tdContainer}
                              value={row?.purchase_price || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "purchase_price",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.tax || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "tax", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.cgst_per || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "cgst_per", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.sgst_per || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "sgst_per", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.igst_per || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "igst_per", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              className={classes.tdContainer}
                              value={row?.warranty_date || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "warranty_date",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.purchase_date}
                              required
                              helperText={
                                !row?.purchase_date
                                  ? "This field is required"
                                  : ""
                              }
                              className={classes.tdContainer}
                              value={row?.purchase_date || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "purchase_date",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.status}
                              required
                              helperText={
                                !row?.status ? "This field is required" : ""
                              }
                              className={classes.tdContainer}
                              value={row?.status || ""}
                              onChange={(e) =>
                                handleRowEdit(index, "status", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              error={!row?.supplier_name}
                              required
                              helperText={
                                !row?.supplier_name
                                  ? "This field is required"
                                  : ""
                              }
                              className={classes.tdContainer}
                              value={row?.supplier_name || ""}
                              onChange={(e) =>
                                handleRowEdit(
                                  index,
                                  "supplier_name",
                                  e.target.value
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <Button onClick={() => handleRowDelete(index)}>
                              Delete
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => handleDialog()} color="primary">
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  color="primary"
                  style={{ backgroundColor: "rgb(var(--color-primary))", color: "rgb(var(--color-on-primary))" }}
                >
                  Upload
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <CommonTable
        headCells={headCells.filter((cell) => cell?.isVisible === true)}
        // dont remove this comments !
        // rows={assetsReduxState?.data?.rows} commented!
        // for only child assests in (Assests Tab). !
        rows={assetsReduxState?.data?.rows?.filter(
          (row) => row.is_parent !== true
        )}
        handleEdit={editAssetsAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        handleClone={handleClone}
        checked={checkedIds}
        loading={assetsReduxState.loading}
        page={page}
        setPage={setPage}
        pagination={true}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={assetsReduxState?.data?.count}
        setOrdering={setOrdering}
        parentCount={parentCount}
      />
      {editRecordData.popupStatus && (
        <AssetsAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteAssetsAction}
        confirmText={`Are you sure you want to delete the Assets ?`}
      />
    </div>
  );
}
