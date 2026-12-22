import React, { useState } from "react";
import {
  AI_setWorkingProject,
  AI_showProjectEmployeeList,
} from "APIs/projectEmployee";
import { useEffect } from "react";
import { useStorePageName } from "utils/CustomHook";
import { AI_getUserData } from "APIs/user";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import {
  Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import Loadable from "components/Loadable";
import { ReactComponent as WorkingProject } from "assets/images/icons/WorkingProject.svg";
import CommonToolTip from "components/common-component/Tooltip";
import { IconButton, Checkbox } from "@mui/material";
import ProjectEmployeeTreeView from "./ProjectEmployeeTreeView";
import NotesIcon from "@mui/icons-material/Notes";
import ProjectNotes from "./ProjectNotes";
import { useParams } from "react-router-dom";
import ViewKanbanOutlinedIcon from "@mui/icons-material/ViewKanbanOutlined";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import moment from "moment";
import PunchInOrOut from "pages/PunchInOrOut/PunchInOrOut.js";
import { useNavigate } from "react-router-dom";
import { AI_taskAssingAndWorkingMember } from "APIs/projectTaskAssignment";
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);

const useStyle = makeStyles((theme) => ({
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "15px 0px",
  },
  hrmsProjectEmployeeContainer: {
    background: "rgb(var(--color-surface))",
    minHeight: "150px",
  },
  hrmsProjectEmployeeTable: {
    background: "rgb(var(--color-surface))",
    borderRadius: "10px",
  },
  hrNoFound: {
    paddingBottom: "20px",
  },
  workingPgIcon:{
    "&> path":{
      fill:"white",
      stroke: "white", 
    }
  }
}));

const ShowProjectEmployee = () => {
  // for save page name on redux
  useStorePageName({ data: "My Projects" });
  const navigate = useNavigate();
  const [isWorking, setIsWorking] = useState(null);
  const classes = useStyle();
  let { employeeid } = useParams();

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const projectDetails = useInstance(AI_showProjectEmployeeList);
  const setWorkingProject = useInstance(AI_setWorkingProject);

  const [openTreeView, setOpenTreeView] = useState({
    open: false,
    id: null,
    project_name: "",
  });
  const [openNotes, setOpenNotes] = useState({
    open: false,
    id: null,
    notes: null,
    title: null,
  });
  const [lastClickedId, setLastClickedId] = useState(null);
  const [lastClickedNotes, setLastClickedNotes] = useState(null);
  const [lastProjectTitle, setLastProjectTitle] = useState("");
  const [openPunchInModule, setOpenPunchInModule] = useState(false);
  const [firstPunchIn, setFirstPunchIn] = React.useState(false);
  const [readOnlyNotes, setReadOnlyNotes] = useState(false);
  const currentTime = moment();
  const [selectedTime, setSelectedTime] = React.useState(currentTime);
  const [confirmMessage, setConfirmMessage] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [openWorkingProject, setOpenWorkingProject] = useState(null);
    const [summary, setSummary] = useState(null); // default null

  // useEffect(() => {
  //   if (getUserData?.data?.user?.employee_id !== undefined || employeeid) {
  //     AI_showProjectEmployeeList.call({
  //       urlParams: {
  //         id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
  //       },
  //       params:{
  //         test:6
  //       }
  //     });
  //   }
  // }, [getUserData, employeeid]);

  useEffect(() => {
    // Check conditions and update readOnlyNotes
    if (getUserData?.data?.user?.employee_id !== undefined || employeeid) {
      setReadOnlyNotes(true);
    } else {
      setReadOnlyNotes(false);
    }
  }, [getUserData?.data?.user?.employee_id, employeeid]);

useEffect(()=>{
  const array = [];
  if(typeof projectId === 'object')
    projectDetails?.data?.rows?.map((pId)=>{
  console.log("pId===>>>>",pId)
  array.push(pId)
  
});
if(array){
  array.map((data)=>{
      localStorage.setItem('projectId',array?.project_id);
    })
  }
},[projectDetails])
  const [selectedFieldTime, setSelectedFieldTime] = React.useState("");
  // This prop is for dropdownProjectChange
  const [endTime, SetEndTime] = React.useState("");

  const handleChangeInDropDown = (e) => {
    const selectedValue = e.target.value;
    setSelectedFieldTime(selectedValue);
  };
  // for selection of field
  const formattedTime =
    selectedFieldTime &&
    (selectedFieldTime < "01:00"
      ? moment(selectedFieldTime, "mm a").format("HH:mm:ss")
      : moment(selectedFieldTime, "hh:mm a").format("HH:mm:ss"));

  const currentTimeForDropwDown = moment();

  const formattedTimeMilliseconds = formattedTime
    ? moment.duration(formattedTime).asMilliseconds()
    : 0;

  const newSelectedFieldTime = moment(currentTimeForDropwDown).subtract(
    formattedTimeMilliseconds,
    "milliseconds"
  );

  function padZero(num) {
    return num < 10 ? "0" + num : num;
  }

  const timeAfterFormat = `${padZero(newSelectedFieldTime.hours())}:${padZero(
    newSelectedFieldTime.minutes()
  )}:${padZero(newSelectedFieldTime.seconds())}`;

  const submitWorkingProject = (status) => {
    if (status === true) {
      const currTaskId = localStorage.getItem("currentTaskId");
      const storedTime = localStorage.getItem("stopwatch-time");
      const projectId = localStorage.getItem("pId");

      AI_setWorkingProject.call({
        params: {
          project_id: isWorking,
          employee_id: employeeid
            ? employeeid
            : getUserData?.data?.user?.employee_id,
          punchInOut: !getUserData?.data?.user?.is_login,
          // projectStartTime: selectedTime.format('HH:mm:ss') //for clock
          projectStartTime: timeAfterFormat, // for dropdown
          work_summary:summary
        },
      });
          AI_taskAssingAndWorkingMember.call({
              params: {
                employee_id: employeeid
            ? employeeid
            : getUserData?.data?.user?.employee_id,
            project_id:projectId,
                task_id: Number(currTaskId),
                task_time:storedTime,
                is_working:false
              },
            });
      SetEndTime(formattedTime);
    } else {
      (projectDetails?.data?.rows || []).map((project_data) => {
        if (project_data.is_working) {
          setIsWorking(project_data.project_id);
        }
      });
      setConfirmMessage(false);
    }
  };

  // DONT DELETE BELOW COMMENT ----  current comment
  //  useEffect(() => {
  //   console.log('---- i was called ----- ');
  //   // console.log('isWorking --- > ', isWorking);
  //     if (projectDetails?.data?.rows) {
  //       const temp = projectDetails?.data?.rows?.find(proj => proj.is_working)?.id
  //       console.log('temp-- > ', temp);
  //       setIsWorking(projectDetails?.data?.rows?.find(proj => proj.is_working)?.id ?? null);
  //     }
  // }, [projectDetails]);

  useAIEventHandler(AI_setWorkingProject, {
    onSuccess: () => {
      setConfirmMessage(false);
      AI_getUserData.call();
      setSummary(null)
    },
  });

  // const ProjectChangeTime = format(new Date(), 'HH:mm');
  const handleTimeChange = (newTime) => {
    setSelectedTime(newTime);
  };
  useEffect(() => {
    if (!confirmMessage) {
      // setSelectedTime(currentTime);
      setSelectedFieldTime("");
    }
  }, [confirmMessage]);

  const handleOpenNotes = (id, notes, projectTitle) => {
    setOpenNotes({
      open: true,
      id: id,
      notes: notes,
      title: projectTitle,
    });
    setLastClickedId(id);
    setLastClickedNotes(notes);
    setLastProjectTitle(projectTitle);
    setReadOnlyNotes(true);
    if (notes !== null) {
      setReadOnlyNotes(true);
    } else {
      setReadOnlyNotes(false);
    }
  };

  const handleCloseActionForNotes = () => {
    setOpenNotes({
      open: false,
      id: lastClickedId,
      notes: lastClickedNotes,
      title: lastProjectTitle,
    });
  };

  const handleDisableComplete = (employee) => {
    return (
      employee?.project?.status === "completed & live" ||
      employee?.project?.status === "completed"
    );
  };

  const defaultSummary = {
    blocks: [
      {
        key: "eh9l8",
        text: " ",
        type: "unstyled",
        depth: 0,
        inlineStyleRanges: [],
        entityRanges: [],
        data: {},
      },
    ],
    entityMap: {},
  };

    const handleSummary = (inputVal) => {
    if (inputVal && inputVal.trim() !== "") {
      let newSummary = { ...defaultSummary, blocks: [{ ...defaultSummary.blocks[0], text: inputVal }] };
      setSummary(newSummary);
    } else {
      setSummary(null);
    }
  };

  React.useEffect(() => {
    const checkFirstPunchIn = getUserData?.data?.user?.employee?.first_punch_In;
    setFirstPunchIn(checkFirstPunchIn);
  }, [getUserData]);

  const handlePunchInClose = () => {
    setOpenPunchInModule(false);
  };

  // When user Navigate to my projects after punch-In from dashboard
  React.useEffect(() => {
    AI_getUserData.call();
  }, []);

useEffect(()=>{
  projectDetails?.data?.rows?.map((data)=>{
    if(data.is_working){
      localStorage.setItem('pId',data.project_id)
    }
  })
},[projectDetails])
  return (
    <Grid className={classes.hrmsProjectEmployeeContainer}>
      <Grid
        style={{
          justifyContent: "end",
          display: "flex",
          margin: "25px 50px",
        }}
      >
        {/* {projectDetails?.data?.rows?.length > 0 && (
          <CommonButton
            onClick={() => submitWorkingProject()}
            variant="outlined"
          >
            Submit
          </CommonButton>
        )} */}
      </Grid>
      <Table className={classes.hrmsProjectEmployeeTable}>
        <TableHead>
          <TableRow>
            <TableCell>Working project</TableCell>
            <TableCell>Title</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Action</TableCell>
            {/* <TableCell>View</TableCell> */}
          </TableRow>
        </TableHead>
        <TableBody>
          {projectDetails.loading && (
            <Typography variant="h6" className={classes.loading}>
              Fetching data...
            </Typography>
          )}
        </TableBody>
        {!projectDetails.loading &&
          projectDetails?.data?.rows?.map((employee) => (
            <TableBody key={employee.id}>
              {/* {projectDetails.loading && (
              <Typography variant="h6" className={classes.loading}>
                Fetching data...
              </Typography>
            )} */}
              <TableRow key={employee.id}>
                <CommonToolTip
                  title={
                    handleDisableComplete(employee) &&
                    "Kindly request the Project Manager to designate this project as In Progress"
                  }
                >
                  <TableCell>
                    <Checkbox
                      color="primary"
                      // checked={isWorking && isWorking === employee.id}
                      checked={employee.is_working}
                      onChange={(event) => {
                        if (firstPunchIn) {
                          setOpenWorkingProject(true)
                          setOpenPunchInModule(true);
                          setSelectedProject(employee.id);
                        } else {
                          setOpenWorkingProject(true)
                          setSelectedProject(null);
                          if (employee.is_working) {
                            setOpenWorkingProject(true)
                            setIsWorking(null);
                            setConfirmMessage(true);
                          } else {
                            setOpenWorkingProject(true)
                            setIsWorking(employee.id);
                            setConfirmMessage(true);
                            localStorage.setItem('projectId',employee.project_id)
                          }
                        }
                      }}
                      disabled={handleDisableComplete(employee)}
                    />
                  </TableCell>
                </CommonToolTip>
                <TableCell>{employee?.project?.title}</TableCell>
                <TableCell>{employee?.role}</TableCell>
                <TableCell>{employee?.project?.status}</TableCell>
                <TableCell>
                  <CommonToolTip title="Notes">
                    <IconButton
                      // onClick={() =>
                      //   setOpenNotes({
                      //     open: true,
                      //     id: employee.id,
                      //     notes: employee?.employee_notes,
                      //   })
                      // }
                      onClick={() =>
                        handleOpenNotes(
                          employee.id,
                          employee?.employee_notes,
                          employee?.project?.title
                        )
                      }
                      variant="outlined"
                    >
                      <NotesIcon width={20} height={20} />
                    </IconButton>
                  </CommonToolTip>
                  <CommonToolTip title="Tasks">
                    <IconButton
                      onClick={
                        () => {
                          localStorage.setItem("projectId",employee?.project_id)
                          navigate(`/projects/${employee?.project_id}/detail`)
                        }
                        // handleOpenNotes(
                        //   employee.id,
                        //   employee?.employee_notes,
                        //   employee?.project?.title
                        // )
                      }
                      variant="outlined"
                    >
                      <ViewKanbanOutlinedIcon width={20} height={20} />
                    </IconButton>
                  </CommonToolTip>
                </TableCell>
                {/* TODO VIEW ICON FOR TREE VIEW */}
                {/* <TableCell>
                <CommonToolTip title="View">
                  <IconButton
                    onClick={() =>
                      setOpenTreeView({
                        open: true,
                        id: employee.project_id,
                        project_name: employee.project.title,
                      })
                    }
                    variant="outlined"
                    color="info"
                  >
                    <ViewIcon width={20} height={20} />
                  </IconButton>
                </CommonToolTip>
              </TableCell> */}
              </TableRow>
            </TableBody>
          ))}
      </Table>
      <PunchInOrOut
        openStatus={openPunchInModule}
        handleCloseAction={handlePunchInClose}
        selectedProject={selectedProject}
      />
      {!projectDetails.loading && projectDetails?.data?.rows?.length === 0 && (
        <Grid className={classes.hrNoFound}>
          <NoDataFound />
        </Grid>
      )}
      {/* TODO FOR PROJECT EMPLOYEE TREE VIEW */}
      {openTreeView.open && (
        <ProjectEmployeeTreeView
          openStatus={openTreeView}
          handleCloseAction={() =>
            setOpenTreeView({
              open: false,
              id: null,
              project_name: "",
            })
          }
        />
      )}
      {openNotes && (
        <ProjectNotes
          readOnly={readOnlyNotes}
          openStatus={openNotes}
          // handleCloseAction={() =>
          //   setOpenNotes({
          //     open: false,
          //     id: null,
          //     notes: null,
          //   })
          // }
          setIsreadOnly={(e) => setReadOnlyNotes(e)}
          handleCloseAction={handleCloseActionForNotes}
        />
      )}
      {confirmMessage && (
        <ConfirmDeleteDialog
          component={'showProjectEmp'}
          openStatus={confirmMessage}
          confirmAction={submitWorkingProject}
          confirmText={`Are you sure you want to change your current working project?`}
          showPunchInDropdown={true} // set time using dropdown
          showClockIcon={false} // set time using Clock
          // setProjectTime={ProjectChangeTime}
          icon={<WorkingProject
            className={classes.workingPgIcon}
            style={{
            
            height:"100px",width:"100px",color:"white",border:"5px solid white",borderRadius:"50%",backgroundColor:"rgb(var(--color-primary))",padding:"5px"}} />}
          btnLable="Submit"
          loading={setWorkingProject.loading}
          // onTimeChange={handleTimeChange}
          // selectedTime={selectedTime}
          //for the icon and text in the corner
          // setProjectTime={selectedTime.$H + ":" + selectedTime.$m}
          onSelectTimeField={handleChangeInDropDown}
          logout={true}
          openWorkingProject={openWorkingProject}
          selectedFieldValue={selectedFieldTime}
          projectStartTime={getUserData?.data?.user?.employee?.punch_in_time}
          endTime={endTime}
          onInputChange={(input)=>handleSummary(input)}
          inputPlaceHolder={`Please summarize your work before checking out.`}
        />
      )}
    </Grid>
  );
};

export default ShowProjectEmployee;
