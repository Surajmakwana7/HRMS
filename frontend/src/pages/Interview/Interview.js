import React from "react";
import { Grid, Button } from "@mui/material";
import { toast } from "react-toastify";
import { Chip } from "@mui/material";
import "react-toastify/dist/ReactToastify.css";
import { useSelector } from "react-redux";
import { makeStyles } from "@mui/styles";
import { AI_getAllUserList, AI_getUserData } from "APIs/user";
import { debounce } from "lodash";
import {
  AI_interviewList,
  AI_deleteInterview,
  AI_pastinterviewList,
  AI_createInterView,
} from "APIs/interview";
import { useStorePageName } from "utils/CustomHook";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import { useEffect, useState } from "react";
import InterviewAddAndUpdate from "./InterviewAddAndUpdate";
import CommonTable from "components/common-component/Table";
import { AI_updateInterView } from "APIs/interview";
import * as XLSX from "xlsx";
import CloseIcon from "@mui/icons-material/Close";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  TableCell,
  TableBody,
  Table,
  Tooltip,
  Autocomplete
} from "@mui/material";
import DatePickerComponent from "components/common-component/DatePickerComponent";
import { AI_addProjectEmployee } from "APIs/projectEmployee";
import { AI_employeeWithName } from "APIs/employee";
import CommonTexField from "components/common-component/textField";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "10px",
    textAlign: "right",
    padding: "10px 0px",
    justifyContent: "flex-end",
    "&>div, &>button": {
      margin:"0px !important"
    }
  },
  chip: {
    marginLeft: "5px",
  },
  AutoComplete: {
    maxWidth: "250px",
    minWidth: "250px",
    marginLeft: "1%",
    "&>div": {
      "&>div": {
        width: "100%",
        display: "block",
        marginTop: "0px !important",
      },
    },
  },
}));

const Interview = (props) => {
  // IMPORT STYLE
  const [isAccessToInterview, setIsAccessToInterview] = useState(false);
  const [open, setOpen] = useState(false);
  const { tab } = props;
  const classes = useStyle();
  const interviewStoreData = useSelector(
    (state) => state.menu.openInterviewModule
  );
  const [page, setPage] = useState(0);
  // const [openisNotCreat, setOpenisNotCreat] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const employeeReduxState = useInstance(
    tab === "interview" ? AI_interviewList : AI_pastinterviewList
  );
  const [checkedIds, setCheckedIds] = React.useState([]);
  const getUserData = useInstance(AI_getUserData);
  const getUserList = useInstance(AI_getAllUserList);
  const [ordering, setOrdering] = useState({
    sort_by: "asc",
    order_by: "createdAt",
  });
  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "add",
    popupStatus: false,
  });
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
  });
  // LOCAL STATE
  const [searchInterview, setInterviewData] = useState("");
  const createData = useInstance(AI_createInterView);
  const [selectedDate, setSelectedDate] = React.useState({
    startDate: "",
    endDate: "",
  });
  const employeeData = useInstance(AI_employeeWithName);
  const [employee, setEmployee] = React.useState([]);
  const [employeeList, setEmployeeList] = React.useState([]);

  useStorePageName({ data: "Interviews" });

  useEffect(() => {
    if (interviewStoreData?.open) {
      editItemAction(interviewStoreData?.data);
    }
  }, [interviewStoreData]);

  const handleInterview = () => {
    setEditRecordData({
      editRecord: {},
      actionType: "add",
      popupStatus: true,
    });
  };

  const headCells = isAccessToInterview
    ? [
        {
          id: "name",
          label: "Name",
          clickEvent: true,
          tag: (
            <Chip
              label="Today"
              color="success"
              size="small"
              className={classes.chip}
            />
          ),
          style: { minWidth: "180px", maxWidth: "200px", cursor: "pointer" },
        },
        // {
        //   id: "email",
        //   label: "Email",
        // },
        {
          id: "main_technology",
          label: "Technology",
        },
        {
          id: "contact_number",
          label: "Contact Number",
        },
        // {
        //   id: "mode_of_interview",
        //   label: "Interview mode",
        // },
        {
          id: "status",
          label: "Status",
        },
        {
          id: "employee",
          label: "Interviewer",
          type: "child",
          child_name: "first_name",
          child_last: "last_name",
        },
        {
          id: "interview_date",
          label: "Interview Date",
        },
        {
          id: "candidate_email_sent_at",
          label: "Email",
          type: "interview_email",
          canSend: true,
          isSortable: false,
        },
        {
          id: "experience",
          label: "Experience",
        },
        {
          id: "review",
          label: "Rating",
        },
      ]
    : [
        {
          id: "name",
          label: "Name",
          clickEvent: true,
          tag: (
            <Chip
              label="Today"
              color="success"
              size="small"
              className={classes.chip}
            />
          ),
          style: { minWidth: "180px", maxWidth: "200px", cursor: "pointer" },
        },
        // {
        //   id: "email",
        //   label: "Email",
        // },
        {
          id: "main_technology",
          label: "Technology",
        },
        {
          id: "contact_number",
          label: "Contact Number",
        },
        // {
        //   id: "mode_of_interview",
        //   label: "Interview mode",
        // },
        {
          id: "interview_date",
          label: "Interview Date",
        },
        {
          id: "experience",
          label: "Experience",
        },
        {
          id: "review",
          label: "Rating",
        },  
      ];
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit item
  const editItemAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };
  const handlecloseAddandUpdate = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: false,
    });
    //  if (editRecordData?.actionType === "add" && e === "close") {
    //    setOpenisNotCreat(true);
    //  }
  };
  function convertUtcToIst(utcTimestamp) {
    const utcDate = new Date(utcTimestamp);
    const options = {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    };
    const istTime = utcDate.toLocaleString("en-IN", options);
    return `${istTime} IST`;
  }
  const confirmDeleteInterviewAction = (status) => {
    if (status === true && isAccessToInterview) {
      if (checkedIds.length > 0) {
        AI_deleteInterview.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteInterview.call({
          params: {
            id: deleteRecordData?.deleteId,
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
      toast.error("Only admin can delete", {
        position: toast.POSITION.TOP_RIGHT,
      });
    }
  };

  const debounceGetInterviewList = React.useCallback(
    debounce((search, currentSelectedDate, currentEmployee) => {
      getInterviewList(search, currentSelectedDate, currentEmployee);
    }, []),
    []
  );
  const getInterviewList = (search, currentSelectedDate, currentEmployee) => {
    if (
      getUserData?.data?.user?.employee_id &&
      getUserData?.data?.user?.employee_id !== undefined
    ) {
      if (tab === "interview") {
        AI_interviewList.call({
          params: {
            ...(!getUserData?.data?.user?.is_admin && {
              id: getUserData?.data?.user?.employee_id,
            }),
            q: search || "",
            page: page,
            limit: rowsPerPage,
            ...ordering,
            ...((selectedDate.startDate || currentSelectedDate?.startDate) && {
              startDate:
                selectedDate.startDate || currentSelectedDate?.startDate,
            }),
            ...((selectedDate.endDate || currentSelectedDate?.endDate) && {
              endDate: selectedDate.endDate || currentSelectedDate?.endDate,
            }),
            ...(((employee && employee[0]?.id) ||
              (currentEmployee && currentEmployee[0]?.id)) && {
              employee_id:
                employee[0]?.id || currentEmployee[0]?.id,
            }),
          },
        });
      } else if (tab === "past") {
        AI_pastinterviewList.call({
          params: {
            ...(!getUserData?.data?.user?.is_admin && {
              id: getUserData?.data?.user?.employee_id,
            }),
            q: search || "",
            page: page,
            limit: rowsPerPage,
            is_past: true,
            ...ordering,
            ...((selectedDate.startDate || currentSelectedDate?.startDate) && {
              startDate:
                selectedDate.startDate || currentSelectedDate?.startDate,
            }),
            ...((selectedDate.endDate || currentSelectedDate?.endDate) && {
              endDate: selectedDate.endDate || currentSelectedDate?.endDate,
            }),
            ...(((employee && employee[0]?.id) ||
              (currentEmployee && currentEmployee[0]?.id)) && {
              employee_id:
                employee[0]?.id || currentEmployee[0]?.id,
            }),
          },
        });
      }
    }
  };

  useEffect(() => {
    if (
      getUserData?.data?.user?.employee_id &&
      getUserData?.data?.user?.employee_id !== undefined
    ) {
      if (searchInterview && searchInterview !== "") {
        debounceGetInterviewList(
          searchInterview.trim(),
          selectedDate,
          employee
        );
      } else {
        getInterviewList();
      }
    }
  }, [
    searchInterview,
    page,
    rowsPerPage,
    ordering.order_by,
    ordering.sort_by,
    getUserData,
    tab,
    isAccessToInterview,
    open,
    selectedDate,
    employee,
  ]);

  useEffect(() => {
    AI_getAllUserList.call();
  }, []);

  const handleisEditChange = (newValue, id) => {
    AI_updateInterView.call({
      urlParams: {
        id: id,
      },
      params: {
        is_edit: newValue,
        type: "isEdit",
      },
    });
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = employeeReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };
  // const confirmCreateInterviewAction = (status) => {
  //   if (status === true) {
  //     setOpenisNotCreat(false);
  //   } else {
  //     handleInterview();
  //     setOpenisNotCreat(false);
  //   }
  // };

  const fileInputRef = React.useRef(null);
  const [selectedFile, setSelectedFile] = React.useState(null);
  const [importedData, setImportedData] = useState([]);

  const handleExportTemplate = () => {
    const headers = [
      "candidate_name",
      "contact_number",
      "company",
      "current_ctc",
      "email",
      "expected_ctc",
      "expected_date_of_joining",
      "experience",
      "interview_date",
      "interview_time",
      "last_ctc_revision_date",
      "main_technology",
      "mode_of_interview",
      "interviewer_name",
      "interview_details",
      "notice_period",
      "reason_for_leaving",
      "review",
      "status",
    ];

    const data = [new Array(headers.length).fill("")];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);

    XLSX.utils.book_append_sheet(wb, ws, "Candidate Data");

    XLSX.writeFile(wb, "Candidate_Data_Template.xlsx");
  };
  const handleImportAndSubmit = async (event) => {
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

        const employeeList = getUserList?.data?.user_list;

        const formattedData = importedData.map((row) => {
          const [firstName, ...lastNameParts] = row.interviewer_name.split(" ");
          const lastName = lastNameParts.join(" ");

          const matchingEmployee = employeeList?.find(
            (emp) =>
              emp?.employee?.first_name?.toLowerCase() ===
                firstName?.toLowerCase() &&
              emp?.employee?.last_name?.toLowerCase() ===
                lastName?.toLowerCase()
          );

          const convertExcelTimeToISO = (timeValue, date) => {
            if (
              timeValue === undefined ||
              timeValue === null ||
              timeValue === ""
            )
              return null;
            const timeInMs = timeValue * 24 * 60 * 60 * 1000;
            const timeDate = new Date(date);
            timeDate.setMilliseconds(timeDate.getMilliseconds() + timeInMs);
            return timeDate.toISOString();
          };

          const interviewTimeISO = convertExcelTimeToISO(
            row?.interview_time,
            row?.interview_date
          );

          return {
            candidate_name: String(row?.candidate_name) || null,
            contact_number: String(row?.contact_number) || null,
            company: row?.company || null,
            current_ctc: Number(row?.current_ctc) || null,
            email: row?.email || null,
            employee_id: matchingEmployee?.id || row?.employee_id || null,
            expected_ctc: row?.expected_ctc || 0,
            expected_date_of_joining: row?.expected_date_of_joining || null,
            experience: row?.experience || "0",
            interview_date: row?.interview_date || null,
            interview_time: interviewTimeISO,
            last_ctc_revision_date: row?.last_ctc_revision_date || null,
            main_technology: row?.main_technology || "",
            interview_details: row?.interview_details || "",
            interviewer_name: String(row?.interviewer_name) || null,
            mode_of_interview: row?.mode_of_interview || null,
            mode_of_interview_details: row?.mode_of_interview_details || null,
            name: row?.name || null,
            notice_period: row?.notice_period || null,
            reason_for_leaving: row?.reason_for_leaving || null,
            review: row?.review || null,
            status: row?.status || null,
          };
        });

        setImportedData(formattedData);
      } catch (error) {
        alert(
          `Error reading the file! Please fill all required fields: ${error.message}`
        );
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleInputChange = (index, field, value) => {
    const updatedData = [...importedData];
    updatedData[index][field] = value;
    setImportedData(updatedData);
  };

  const handleSubmit = () => {
    const hasEmptyFields = importedData.some(
      (data) =>
        !data?.candidate_name.trim() ||
        !data?.email.trim("") ||
        !data?.interview_date.trim("") ||
        !data?.main_technology.trim("") ||
        !data?.expected_date_of_joining.trim("") ||
        !data?.contact_number.trim("") ||
        !data?.mode_of_interview.trim("") ||
        !data?.interviewer_name.trim("") ||
        !data?.status.trim("")
    );

    if (hasEmptyFields) {
      alert("Please fill in all required fields before submitting.");
      return;
    }
    importedData.forEach(async (candidate) => {
      const {
        candidate_name,
        email,
        interview_date,
        interview_time,
        contact_number,
        main_technology,
        mode_of_interview,
        interview_details,
        employee_id,
        notice_period,
        company,
        current_ctc,
        expected_ctc,
        experience,
        reason_for_leaving,
        last_ctc_revision_date,
        expected_date_of_joining,
        review,
        status,
      } = candidate;

      await AI_createInterView.call({
        params: {
          name: candidate_name,
          email,
          cv: null,
          interview_date,
          interview_time: String(interview_time),
          contact_number,
          main_technology,
          mode_of_interview,
          mode_of_interview_details:
            interview_details?.length > 0
              ? interview_details
              : interview_details,
          employee_id,
          notice_period: notice_period?.length > 0 ? notice_period : null,
          current_company: company?.length > 0 ? company : null,
          current_ctc: Number(current_ctc),
          expected_ctc,
          experience: String(experience),
          reason_for_leaving:
            reason_for_leaving?.length > 0 ? reason_for_leaving : null,
          last_ctc_revision_date:
            last_ctc_revision_date?.length > 0 ? last_ctc_revision_date : null,
          expected_date_of_joining,
          review: review || null,
          status,
        },
      });
    });

    setOpen(false);
    setImportedData([]);
    setSelectedFile(null);
  };

  useEffect(() => {
    setIsAccessToInterview(
      getUserData?.data?.user?.is_admin ||
        getUserData?.data?.user?.is_access_to_interview
    );
  }, [getUserData]);

  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setImportedData([]);
    setOpen(false);
    setSelectedFile(null);
  };
  
  useAIEventHandler(AI_addProjectEmployee, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      setEmployee([]);
    },
  });

  React.useEffect(() => {
    if (isAccessToInterview) {
      AI_employeeWithName.call();
    }
  }, [isAccessToInterview]);

  React.useEffect(() => {
    if (isAccessToInterview) {
      if (employeeData && employeeData.data) {
        const tempdata = employeeData.data.map((employee) => ({
          id: employee?.id,
          label: `${employee?.first_name} ${employee?.last_name}`,
        }));
        setEmployeeList(tempdata);
      }
    }
  }, [employeeData, isAccessToInterview]);
  return (
    <>
      <Grid className={classes.hrDeleteBtn}>
        {isAccessToInterview && <div className={classes.AutoComplete}>
          <Autocomplete
            fullWidth
            size="small"
            name="employee_name"
            id="employee_id"
            value={employee.label}
            options={employeeList}
            onChange={(event, newValue, reason) => {
              setEmployee([newValue]);
              if (reason === "clear") {
                setEmployee([]);
              }
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                className={classes.AutoInput}
                placeholder="Select Employee"
              />
            )}
          />
        </div>}
        <DatePickerComponent
          onChange={(startDate, endDate) =>
            setSelectedDate({ startDate: startDate, endDate: endDate })
          }
        />
        <SearchTextField
          search={searchInterview}
          handleSearch={(event) => setInterviewData(event.target.value)}
        />
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteDeleteAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <>
            {isAccessToInterview && tab === "interview" && (
              <Button variant="outlined" onClick={handleInterview}>
                Create Interview
              </Button>
            )}
          </>
        )}
        {isAccessToInterview && (
          <Button
            variant="contained"
            style={{
              backgroundColor: "rgb(var(--color-tone-green))",
              color: "rgb(var(--color-surface))",
              marginLeft: "15px",
            }}
            onClick={handleOpen}
          >
            Import
          </Button>
        )}
      </Grid>
      <CommonTable
        headCells={headCells}
        rows={employeeReduxState?.data?.rows}
        handleEdit={editItemAction}
        handleDelete={isAccessToInterview && deleteDeleteAction}
        handleisEditChange={handleisEditChange}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={employeeReduxState?.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={employeeReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData?.deletePopupStatus}
        confirmAction={confirmDeleteInterviewAction}
        confirmText={"Are you sure you want to delete this interview"}
      />

      {editRecordData.popupStatus && (
        <InterviewAddAndUpdate
          predata={editRecordData?.editRecord}
          openState={editRecordData.popupStatus}
          type={editRecordData?.actionType}
          handleClose={handlecloseAddandUpdate}
          tab={tab}
          isAccessToInterview={isAccessToInterview}
        />
      )}
      <div></div>
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="lg">
        <DialogTitle>Interview Data</DialogTitle>
        <DialogContent>
          {/* File Import Section */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-start",
            }}
          >
            <Button
              variant="contained"
              color="primary"
              onClick={handleExportTemplate}
              style={{
                height: "40px",
                marginRight: "10px",
              }}
            >
              Download Template
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls"
              onChange={(e) => {
                const file = e.target.files[0];
                setSelectedFile(file || null);
                if (file) {
                  handleImportAndSubmit(e);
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
                        bottom: "4px",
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
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Candidate Name</TableCell>
                  <TableCell>Contact Number</TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell>Current CTC</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Expected CTC</TableCell>
                  <TableCell>Expected Date of Joining</TableCell>
                  <TableCell>Experience</TableCell>
                  <TableCell>Interview Date</TableCell>
                  <TableCell>Interview Time</TableCell>
                  <TableCell>Last CTC Revision Date</TableCell>
                  <TableCell>Main Technology</TableCell>
                  <TableCell>Mode of Interview</TableCell>
                  <TableCell>Interview Details</TableCell>
                  <TableCell>Interviewer Name</TableCell>
                  <TableCell>Notice Period</TableCell>
                  <TableCell>Reason for Leaving</TableCell>
                  <TableCell>Review</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {importedData.map((candidate, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <TextField
                        error={!candidate?.candidate_name}
                        required
                        helperText={
                          !candidate?.candidate_name
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.candidate_name}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "candidate_name",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.contact_number}
                        required
                        helperText={
                          !candidate?.contact_number
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.contact_number}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "contact_number",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.company}
                        onChange={(e) =>
                          handleInputChange(index, "company", e.target.value)
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.current_ctc}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "current_ctc",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.email}
                        required
                        helperText={
                          !candidate?.email ? "This field is required" : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.email}
                        onChange={(e) =>
                          handleInputChange(index, "email", e.target.value)
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.expected_ctc}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "expected_ctc",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.expected_date_of_joining}
                        required
                        helperText={
                          !candidate?.expected_date_of_joining
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.expected_date_of_joining}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "expected_date_of_joining",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.experience}
                        onChange={(e) =>
                          handleInputChange(index, "experience", e.target.value)
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.interview_date}
                        required
                        helperText={
                          !candidate?.interview_date
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.interview_date}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "interview_date",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        disabled
                        style={{ width: "120px" }}
                        value={convertUtcToIst(candidate.interview_time)}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "interview_time",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.last_ctc_revision_date}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "last_ctc_revision_date",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.main_technology}
                        required
                        helperText={
                          !candidate?.main_technology
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.main_technology}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "main_technology",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.mode_of_interview}
                        required
                        helperText={
                          !candidate?.mode_of_interview
                            ? "This field is required"
                            : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.mode_of_interview}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "mode_of_interview",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.interview_details}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "interview_details",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.interviewer_name}
                        required
                        helperText={
                          !candidate?.interviewer_name
                            ? "This field is required"
                            : ""
                        }
                        disabled
                        style={{ width: "120px" }}
                        value={candidate.interviewer_name}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "interviewer_name",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.notice_period}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "notice_period",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.reason_for_leaving}
                        onChange={(e) =>
                          handleInputChange(
                            index,
                            "reason_for_leaving",
                            e.target.value
                          )
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        style={{ width: "120px" }}
                        value={candidate.review}
                        onChange={(e) =>
                          handleInputChange(index, "review", e.target.value)
                        }
                        fullWidth
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        error={!candidate?.status}
                        required
                        helperText={
                          !candidate?.status ? "This field is required" : ""
                        }
                        style={{ width: "120px" }}
                        value={candidate.status}
                        onChange={(e) =>
                          handleInputChange(index, "status", e.target.value)
                        }
                        fullWidth
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="primary">
            Close
          </Button>
          <Button
            disabled={createData?.loading}
            style={{ backgroundColor: "rgb(var(--color-primary))", color: "rgb(var(--color-on-primary))" }}
            onClick={handleSubmit}
            color="primary"
          >
            Submit
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default Interview;
