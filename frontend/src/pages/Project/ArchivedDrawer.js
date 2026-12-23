import React, { useEffect, useState, useCallback, useRef } from "react";
import { styled } from "@mui/material/styles";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import Drawer from "@mui/material/Drawer";
import { CircularProgress } from '@mui/material';
import SimpleCard from "../../components/Kanban/Card/SimpleCard";
import { Typography } from "@mui/material/index";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import TextField from "@mui/material/TextField";
import makeStyles from "@mui/styles/makeStyles";
import { AI_getArchived } from "APIs/board";
import { AI_undoArchivedTask } from "APIs/projectTask";
import { debounce } from "lodash";

const drawerWidth = 340;

const DrawerHeader = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: theme.spacing(0, 1),
  ...theme.mixins.toolbar,
}));

const Title = styled(Typography)(({ theme }) => ({
  flexGrow: 1,
  textAlign: "center",
}));

const useStyle = makeStyles((theme) => ({
  archivedMain: {
    padding: "10px",
    overflow: "auto",
    textAlign: "center"
  },
  textField: {
    width: "100%",
  },
  card: {
    margin: "10px auto",
    maxWidth: "290px",
  },
  cardAction: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    "& > p": {
      cursor: "pointer",
      fontSize: "13px",
      margin: "3px",
      color: "rgb(var(--color-muted))",
      fontWeight: "600",
      "&:hover": {
        textDecoration: "underline",
        color: "rgb(var(--color-tone-blue))",
      },
    },
  },
  headerDiv: {
    display: "flex",
    alignItems: "start",
    gap: "8px",
  },
  details_btn: {
    height: "max-content",
    background: "rgb(var(--color-muted) / 0.15)",
    color:"rgb(var(--color-text))",
    fontWeight: "500",
    "&:hover": {
      background: "rgb(var(--color-muted) / 0.25)",
    },
  },
  noArchived:{
    margin: "10px auto",
    maxWidth: "290px",
    textAlign: "center",
    background: "rgb(var(--color-muted) / 0.15)",
    color: "rgb(var(--color-muted))",
    borderRadius: "6px",
    padding: "24px 12px"
  },
  root: {
    '& .css-1f6ziuf-MuiToolbar-root-MuiTablePagination-toolbar': {
      padding: '0px',
    },
  },
  noMore:{
    margin:"0px",
    textAlign:"center",
    fontSize: "13px",
    color: "rgb(var(--color-muted))",
    fontWeight: "600",
  },
  loaderDiv:{
   display:"flex",
   alignItems:"center",
   justifyContent:"center",
   height:"100px"
  },
  muiDrawer:{
    position:"absolute"
  }
}));

export default function ArchivedDrawer({
  open,
  setOpen,
  project_id,
  getUserData,
  me_mode,
  removeCard,
  openArchiveCard
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [cardview, setCardView] = useState(false);
  const [archived, setArchived] = useState([]);
  const allArchivedReduxData = useInstance(AI_getArchived);
  const classes = useStyle();
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const observerTarget = useRef(null);

  const handleIntersection = async (entries) => {
    const entry = entries[0];
    if (entry.isIntersecting && !loading && !listLoading && (allArchivedReduxData?.data?.board.length !== allArchivedReduxData?.data?.total)) {
      setLoading(true);
      setRowsPerPage(prev => prev + 10 )
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, {
      root: null,
      rootMargin: '20px',
      threshold: 0.1,
    });

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [archived]);

  const handleDrawerClose = () => {
    setOpen(false);
    setSearch("");
  };

  const getArchived = useCallback(() => {
    if (!loading) {
      setListLoading(true)
    }
    let parsed_me_mode = JSON.parse(me_mode);
    let pro;
    if (parsed_me_mode !== null) {
      if (parsed_me_mode && parsed_me_mode.length > 0) {
        pro = parsed_me_mode.find((project) => {
          return project.id === Number(project_id);
        });
      }
    }
    if (pro?.user_only !== null && pro?.user_only === true) {
      AI_getArchived.call({
        params: {
          q: search,
          limit: rowsPerPage,
          page: page,
          is_archive: 1,
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
          user_only: true,
        },
      });
    } else {
      AI_getArchived.call({
        params: {
          q: search,
          limit: rowsPerPage,
          page: page,
          is_archive: 1,
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    }
  }, [me_mode, search, page, rowsPerPage, getUserData]);

  const debouncedGetArchived = useCallback(debounce(getArchived, 700), [
    getArchived,
  ]);

  useEffect(() => {
    if (open && !getUserData.loading && getUserData?.data?.status) {
      if (search || page) {
        debouncedGetArchived();
      }else{
        getArchived()
      }
    }
    return () => {
      debouncedGetArchived.cancel();
    };
  }, [open, search, debouncedGetArchived, getUserData]);

  const handleShowToggle = () => {
    setCardView((prev) => !prev);
  };

  useAIEventHandler(AI_getArchived, {
    onSuccess: () => {
      setArchived(allArchivedReduxData?.data?.board);
      setLoading(false);
      setListLoading(false)
    },
  });

  useAIEventHandler(AI_undoArchivedTask, {
    onSuccess: () => {
      setLoading(false)
      // AI_getArchived.call({
      //   params: {
      //     q: search,
      //     limit: rowsPerPage,
      //     page: page,
      //     is_archive: 1,
      //     project_id: project_id,
      //     user_id: getUserData?.data?.user?.id,
      //   },
      // });
    },
  });

  


  const handleSendToBoard = (task) => {
    setLoading(true)
    let parsed_me_mode = JSON.parse(me_mode);
    let pro;
    if (parsed_me_mode !== null) {
      if (parsed_me_mode && parsed_me_mode.length > 0) {
        pro = parsed_me_mode.find((project) => {
          return project.id === Number(project_id);
        });
      }
    }
    if (pro?.user_only !== null && pro?.user_only === true) {
          AI_undoArchivedTask.call({
            urlParams: { id: task?.id },
            params: {
              index: task.index,
              user_id: getUserData?.data?.user?.id,
              project_id: task?.project_id,
              board_id: task.project_board.id,
              user_only: true,
            },
          });
        } else {
          AI_undoArchivedTask.call({
            urlParams: { id: task?.id },
            params: {
              index: task.index,
              user_id: getUserData?.data?.user?.id,
              project_id: task?.project_id,
              board_id: task.project_board.id,
            },
          });
    }
  }

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };



  return (
  <>
    <Drawer
    className={classes.muiDrawer}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          overflow:"visible"
        },
      }}
      variant="persistent"
      anchor="right"
      open={open}
    >
      <DrawerHeader>
        <Title sx={{ marginLeft: "30px", color: "rgb(var(--color-text))" }} variant="h5">
          Archive
        </Title>
        <IconButton onClick={handleDrawerClose}>
          <CloseIcon />
        </IconButton>
      </DrawerHeader>
      <Divider />
      <div className={classes.archivedMain}>
        <div className={classes.headerDiv}>
          <TextField
            id="outlined-basic"
            variant="outlined"
            placeholder="Search archive..."
            value={search}
            className={classes.textField}
            onChange={(e) => setSearch(e.target.value)}
          />
          {/* <Button
            className={classes.details_btn}
            variant="contained"
            onClick={(e) => handleShowToggle(e)}
          >
            {cardview ? "Switch to lists" : "Switch to cards"}
          </Button> */}
        </div>
         {!listLoading ? archived?.map((items, index) => (
              <div key={items?.id} className={classes.card}>
                <SimpleCard
                  bid={items.board_id}
                  id={items?.id}
                  index={items?.index}
                  title={items?.title}
                  removeCard={removeCard}
                  card={items}
                  boardTitle={items.project_board.title}
                  openArchiveCard={openArchiveCard}
                />
                <div className={classes.cardAction}>
                  <p onClick={() => handleSendToBoard(items)}>Send to board</p>
                </div>
              </div>
            )) : (
              <div className={classes.loaderDiv} >
               <CircularProgress size={20} thickness={3}/>
             </div>
            )
        }
        <div ref={observerTarget} />
       {archived.length == 0 && !listLoading && !loading && <div className={classes.noArchived}>No results</div>}
        {loading && 
        <div className={classes.loaderDiv} >
          <CircularProgress size={20} thickness={3}/>
        </div>
        }
      </div>
      {/* <TablePagination
            classes={{ root: classes.root }}
            sx={{ marginTop: "auto", marginBottom: "5px", overflow:"hidden" }}
            rowsPerPageOptions={[10, 20, 50, 100]}
            component="div"
            count={archived?.count === undefined ? 0 : archived?.count}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          /> */}
    </Drawer>
  </>
  );
}
