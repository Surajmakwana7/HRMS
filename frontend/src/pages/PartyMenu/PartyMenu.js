import { useEffect, useRef, useState } from "react";
import {
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import PartyOrderAddAndUpdate from "./PartyOrderAddAndUpdate";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
import { AI_addPartyOrder, AI_closeResponce, AI_getItem, AI_showEmployee } from "APIs/partyOrder";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import Loader from "components/Loader";
import CommonButton from "components/common-component/Button";
import { exportToExcel } from "utils/HelperFuncation";
import PrintIcon from "@mui/icons-material/Print";
import DownloadIcon from "@mui/icons-material/Download";
import moment from "moment";
const useStyle = makeStyles((theme) => ({
  partyContainer: {
    height: "60vh",
    display: "flex",
    margin: "auto",
  },
  partyCreateButton: {
    margin: "auto",
  },
  hrmsProjectEmployeeContainer: {
    background: "rgb(var(--color-surface))",
    minHeight: "150px",
  },
  hrmsProjectEmployeeTable: {
    background: "rgb(var(--color-surface))",
    borderRadius: "10px",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "15px 0px",
  },
  partyButtonAction: {
    gap: "10px",
    display: "flex",
    width: "100%",
    justifyContent: "end",
    marginTop: "10px",
  },
  printButton: {
    display: "flex",
    justifyContent: "end",
  },
}));

const PartMenu = () => {
  const [open, setOpen] = useState(false);
  const classes = useStyle();

  const getMenuItem = useInstance(AI_getItem);
  const close_response_id = useRef(null);
  const showEmployee = useInstance(AI_showEmployee);
  const closeResponse = useInstance(AI_closeResponce);

  // for save page name on redux
  useStorePageName({ data: "Party" });

  const handleOpen = () => {
    setOpen(true);
  };

  const handleCloseAction = () => {
    setOpen(false);
  };

  const handleCloseResponse = (id) => {
    close_response_id.current = id;
    AI_closeResponce.call({
      params: {
        id: id,
      },
    });
  };

  const handleFinshParty = (id, type) => {
    AI_closeResponce.call({
      params: {
        id: id,
        type: type,
      },
    });
  };

  useEffect(() => {
    AI_getItem.call();
    AI_showEmployee.call();
  }, []);

  useAIEventHandler(AI_addPartyOrder, {
    onSuccess: () => {
      setOpen(false);
      AI_getItem.call();
    },
  });

  useAIEventHandler(AI_getItem, {
    onSuccess: () => {
      if (getMenuItem.data.status === true) {
        AI_showEmployee.call({
          params: {
            party_id: getMenuItem?.data?.data[0]?.party_id,
          },
        });
      }
    },
  });

  useAIEventHandler(AI_closeResponce, {
    onSuccess: () => {
      AI_getItem.call();
    },
  });

  const handlePrintData = () => {
    const tempPartyEmployeeData = (showEmployee.data.data || []).map((data) => ({
      "Employee Name": data.employee_name,
      "Item Name":
        ((getMenuItem.data || {}).data || []).find(
          (item) => item.id === data.item_id
        )?.item_name || "Item not found",
      Recived: "",
    }));

    return tempPartyEmployeeData;
  };

  return (
    <>
      {!getMenuItem.loading && !showEmployee.loading ? (
        !getMenuItem?.data?.data?.length ? (
          <Grid className={classes.partyContainer}>
            <Button
              className={classes.partyCreateButton}
              onClick={() => handleOpen()}
              variant="contained"
            >
              Create party poll
            </Button>
            <PartyOrderAddAndUpdate
              openStatus={open}
              handleCloseAction={handleCloseAction}
            />
          </Grid>
        ) : (
          <Grid className={classes.hrmsProjectEmployeeContainer}>
            {getMenuItem.data.is_close && (
              <Grid className={classes.printButton}>
                <CommonButton
                  onClick={() =>
                    exportToExcel(
                      handlePrintData(),
                      `${getMenuItem.data.title}${moment()}`
                    )
                  }
                  startIcon={<DownloadIcon />}
                  variant="outlined"
                >
                  Download Data
                </CommonButton>
              </Grid>
            )}
            <Table id="Partydata" className={classes.hrmsProjectEmployeeTable}>
              <TableHead>
                <TableRow>
                  <TableCell>Item Name</TableCell>
                  <TableCell>Count</TableCell>
                  <TableCell>Employee Name</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {/* The last entry has no item; it only carries the pending employees. */}
                {getMenuItem?.data?.data.filter((item) => item.id).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell style={{ width: "200px" }}>
                      {item?.item_name}
                    </TableCell>
                    <TableCell>{item?.employees?.length}</TableCell>
                    <TableCell style={{ maxWidth: "400px" }}>
                      {(item.employees || []).map((employee, index, array) => (
                        <span key={employee.id}>
                          {employee.employee_name}
                          {index !== array.length - 1 ? ", " : ""}
                        </span>
                      ))}
                    </TableCell>
                  </TableRow>
                ))}

                {getMenuItem?.data?.data.some(
                  (item) => item.pending_Employees?.count !== 0
                ) && (
                  <TableRow>
                    <TableCell style={{ width: "200px" }}>
                      Pending Employees
                    </TableCell>
                    <TableCell>
                      {" "}
                      {getMenuItem?.data?.data.map(
                        (item) => item.pending_Employees?.count
                      )}{" "}
                    </TableCell>
                    <TableCell>
                      {getMenuItem?.data?.data
                        .filter((item) => item.pending_Employees?.count !== 0)
                        .map((item, index, array) => (
                          <span key={item.id}>
                            {item.pending_Employees?.rows.map(
                              (pendingEmployee, index) => (
                                <>
                                  {pendingEmployee.first_name}{" "}
                                  {pendingEmployee.last_name}
                                  {index !==
                                  item.pending_Employees.rows.length - 1
                                    ? ", "
                                    : ""}
                                </>
                              )
                            )}
                          </span>
                        ))}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <Grid className={classes.partyButtonAction}>
              {!getMenuItem.data.is_close ? (
                <CommonButton
                  onClick={() =>
                    handleCloseResponse(getMenuItem?.data?.data[0].party_id)
                  }
                  loading={closeResponse.loading}
                  variant="outlined"
                >
                  Close response
                </CommonButton>
              ) : (
                <CommonButton
                  onClick={() =>
                    handleFinshParty(
                      getMenuItem?.data?.data[0].party_id,
                      "finish"
                    )
                  }
                  loading={closeResponse.loading}
                  variant="contained"
                >
                  Finish Party
                </CommonButton>
              )}
            </Grid>
          </Grid>
        )
      ) : (
        <Loader />
      )}
    </>
  );
};

export default PartMenu;
