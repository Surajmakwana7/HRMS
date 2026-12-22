import Loadable from "components/Loadable";
import React, { useEffect } from "react";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import ViewKanbanOutlinedIcon from "@mui/icons-material/ViewKanbanOutlined";
import { makeStyles } from "@mui/styles";
import PmsCommonTab from "components/common-component/PmsCommonTab";
import { useParams, useNavigate } from "react-router-dom";
const ProjectDetail = Loadable(
  React.lazy(() => import("pages/Project/ProjectDetail"))
);

const ProjectTaskListView = Loadable(
  React.lazy(() => import("pages/Project_tasks/ProjectTaskListView"))
);

const useStyle = makeStyles((theme) => ({
}));

const page = [<ProjectDetail />, <ProjectTaskListView />];

export default function EmployeeDetailsTab() {
  const classes = useStyle();
  const { project_id } = useParams()
  const navigate = useNavigate()
  const header = [
    {
      icon: (
        <ViewKanbanOutlinedIcon style={{ width: "20px", height: "20px" }} />
      ),
      label: "Kanban",
    },
    {
      icon: (
        <FormatListBulletedIcon style={{ width: "20px", height: "20px" }} />
      ),
      label: "List",
    },
  ];

  useEffect(() => {
    if (!project_id || project_id === "undefined") {
      navigate("/error/not-found-project", { state: { message: "You have not access for this project" } });
    }
  }, [project_id]);
  
 
  return (
    <div  className={classes.hrtab} >
    {project_id && project_id !== "undefined" && <PmsCommonTab
      header={header}
      page={page}
      id="project-tasks-view"
    />}
    </div>
  );
}
