import * as React from "react";
import { Typography, Dialog, DialogContent, DialogTitle } from "@mui/material";
import { makeStyles } from "@mui/styles";

import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LunchDiningIcon from "@mui/icons-material/LunchDining";
import { Tree, TreeNode } from "react-organizational-chart";
import { AI_showProjectTree } from "APIs/projectEmployee";
import { useInstance } from "easy-redux-http-call";

const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 700,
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
}));

const ProjectEmployeeTreeView = (props) => {
  const classes = useStyle();
  const {
    openStatus = { open: false, id: null, project_name: "" },
    handleCloseAction = () => {},
  } = props;
  const projectTree = useInstance(AI_showProjectTree);
  React.useEffect(() => {
    if (openStatus.open) {
      AI_showProjectTree.call({
        params: {
          project_id: openStatus.id,
        },
      });
    }
  }, [openStatus.open]);

  // const RootNode = ({ data }) => {
  //   data.map((employee_data) => {
  //     employee_data.project_employee.length &&
  //       employee_data.project_employee.map((employee) => {
  //         return (
  //           <TreeNode
  //             label={`${employee.employee.first_name} ${employee.employee.last_name}`}
  //           />
  //         );
  //       });
  //   });
  // };

  // const RootNode = ({ data }) => {
  //   return (
  //     <div>
  //       {data.map(
  //         (employee_data) =>
  //           employee_data.project_employee.length > 0 && (
  //             <React.Fragment key={employee_data.id}>
  //               {employee_data.project_employee.map((employee) => (
  //                 <TreeNode
  //                   key={employee.employee.id}
  //                   label={`${employee.employee.first_name} ${employee.employee.last_name}`}
  //                 />
  //                 {employee.role_list.length > 0 ? <RootNode data={employee} /> }
  //               ))}
  //             </React.Fragment>
  //           )
  //       )}
  //     </div>
  //   );
  // };

  // const RootNode = ({ data }) => {
  //   return (
  //     <React.Fragment>
  //       {data.map(
  //         (employee_data) =>
  //           employee_data.project_employee.length > 0 && (
  //             <React.Fragment key={employee_data.id}>
  //               {employee_data.project_employee.map((employee) => (
  //                 <React.Fragment key={employee.employee.id}>
  //                   <TreeNode
  //                     key={employee.employee.id}
  //                     label={`${employee.employee.first_name} ${employee.employee.last_name}`}
  //                   />
  //                   {employee.role_list && employee.role_list.length > 0 && (
  //                     <RootNode data={employee.role_list} />
  //                   )}
  //                 </React.Fragment>
  //               ))}
  //             </React.Fragment>
  //           )
  //       )}
  //     </React.Fragment>
  //   );
  // };

  const RootNode = ({ data }) => {
    return (
      <React.Fragment>
        {data.map((employee) => (
          <TreeNode
            key={employee?.employee?.id}
            label={`${employee?.role_name}`}
          >
            {employee?.role_list?.length > 0 && (
              <RootNode data={employee.role_list} />
            )}
          </TreeNode>
        ))}
      </React.Fragment>
    );
  };


  return (
    <Dialog
      open={openStatus.open}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <DialogTitle>
        <div className={classes.hrDialogTitle}>
          <LunchDiningIcon />
          <Typography variant="h4" className={classes.hrDialogSubTitle}>
            Project Tree-View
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
        {projectTree.loading ? (
          <h1>Fetching Data ...</h1>
        ) : (
          <Tree
            lineWidth={"2px"}
            lineColor="rgb(var(--color-tone-green))"
            lineBorderRadius={"10px"}
            label="Root"
          >
            {/* {projectTree.data.data.map((data) => {
              data.project_employee.map((employee) => (
                <TreeNode
                  label={`${employee.employee.first_name} ${employee.employee.first_name}`}
                />
              ));
            })} */}
            <RootNode data={projectTree?.data?.data} />
            {/* <TreeNode label="Child 1">
              <TreeNode label="Grand Child" />
            </TreeNode>
            <TreeNode label="Child 2">
              <TreeNode label="Grand Child 1" />
              <TreeNode label="Grand Child 2">
                <TreeNode label="Grand Child 3" />
              </TreeNode>
            </TreeNode>
            <TreeNode label="Child 3">
              <TreeNode label="Grand Child 2" />
            </TreeNode>
            <TreeNode label="Child 3">
              <TreeNode label="Grand Child 2" />
            </TreeNode> */}
          </Tree>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProjectEmployeeTreeView;
