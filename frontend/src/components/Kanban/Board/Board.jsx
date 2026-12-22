import { useEffect, useRef, useState } from "react";
import { Draggable, Droppable } from "react-beautiful-dnd";
import { makeStyles } from "../../../../node_modules/@mui/styles/index";
import Card from "../Card/Card";
import Editable from "../Editable/Editable";
import KanbanTextField from "../TextFields/KanbanTextField";
// import ConfirmDeleteDialog from "components/common-component/Confirm/DeleteDialog";
import ConfirmDeleteBoard from "pages/Project/ConfirmDeleteBoard";
import {
  Typography,
  IconButton,
} from "@mui/material/index";
import CommonToolTip from "components/common-component/Tooltip";
// 
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { AI_deleteBoard } from "APIs/board";
import { useInstance } from "easy-redux-http-call";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
const useStyles = makeStyles((theme) => ({
  board: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minWidth: "312px",
    width: "300px",
    wordWrap: "break-word",
    // backgroundColor: "#ffffff",
    // backgroundColor: "#E6E6E6",
    // backgroundColor: "#e9e9e9",
    backgroundColor: "#F5F5F5",
    boxShadow: 
    "0px 2px 5px -1px rgba(50, 50, 93, 0.25), " +  /* First shadow */
    "0px 1px 3px -1px rgba(0, 0, 0, 0.3)",        /* Second shadow */
    backgroundClip: "border-box",
    // border: `1px solid ${theme.palette.primary.main}`,
    // borderRadius: "0.25rem",
    maxHeight: "554px",
    minHeight:"65vh",
    height: "fit-content",
    color: theme.palette.text.primary,
    '@media (max-height: 780px)': {
      marginTop:"20px",
      height: "400px",
    
},
    borderRadius: "23px",
  },
  boardTop: {
    display: "flex",
    padding: "6px 8px 0px 12px",
    overflowWrap: "anywhere",
    alignItems: "center",
    justifyContent: "space-between",
    paddingInline: "0.5rem",
    marginBottom: "0",
    cursor: "pointer",
    marginBottom: "10px",
    marginTop: "0.7rem",
  },
  textfield: {
    "&>div": {
      "&>textarea": {
        fontSize: "1.131rem !important",
      }
    }
  },
  boardCards: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    gap: "15px",
    margin: "0px 10px",
    overflowY: "auto",
    paddingBottom: "5px"
  },
  totalCards: {
    fontSize: "12px",
    borderRadius: "15px",
    paddingInline: "0.6rem",
    // border: `0.5px solid ${theme.palette.card.shadow}`,
    // backgroundColor: theme.palette.card.background,
    marginInline: "10px",
  },
  titleInput: {
    // fontWeight: "400",
    // height: "30px",
    // borderRadius: "5px",
  },
  board_title: {
    padding: "6px",
  },
  truncate_title: {
    width: "100%",
    textAlign: "left",
    height: "40px",
    padding: "5px 0px",
    display: "flex",
    justifyContent: "space-between",
    "&:hover": {
      // border:"1px solid orange"
    },
    "&>p": {
      fontSize: "1.131rem",
      fontWeight: "600",
      color: "black",
      marginLeft: "10px",
    },
  },
  truncate_title_Count: {
    color: "rgba(0, 0, 0, 0.54) !important",
    fontWeight: "100 !important",
    fontSize: "18px !important",
    marginRight: "11px !important"
  },
  board__footer: {
    // border:"1px solid black",
    width:"100%",
    display: "flex",
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deleteIcon:{
    display:"flex",
    justifyContent:"start",
    backgroundColor: 'transparent',
    boxShadow: 'none',
    '&:hover': {
      backgroundColor: 'transparent',
      boxShadow: 'none',
    },
    width:"50%"
  },
  deleteButtonDiv:{
    marginLeft:"10px"
    // width:"90px"
  },
  editable:{
    width:"50%",
    color:"grey",
  }
}));

export default function Board(props) {
  const classes = useStyles();

  const {
    title,
    setTitle,
    updateBoardTitle,
    id,
    removeBoard,
    updateCard,
    removeCard,
    addTask,
    card,
    index,
    project_id,
    user_id,
    BoardTitles,
    boardCount,
    allowAccess,
    storeOriginalBoardTitles
  } = props;

  const [show, setShow] = useState(false);
  const [internalTitle, setInternalTitle] = useState(title);
  const [dropdown, setDropdown] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const inputRef = useRef(null);
  const deleteBoardRedux = useInstance(AI_deleteBoard);
  const [openStatus, setOpenStatus] = useState("");
  const [selectedBoardId, setSelectedBoardId] = useState(null);
  const [visibleItems, setVisibleItems] = useState({});


  useEffect(() => {
    document.addEventListener("keypress", (e) => {
      if (e.code === "Enter") {
        setShow(false);
        // updateBoard(id);
      }
    });
    return () => {
      document.removeEventListener("keypress", (e) => {
        if (e.code === "Enter") {
          setShow(false);
          // updateBoard(id);
        }
      });
    };
  });

  // useEffect(() => {
  //   if (!show && title != internalTitle) {
  //     updateBoard(id);
  //   }
  // }, [show]);

  // console.log("index",index);
  useEffect(() => {
    if (isEditingTitle && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditingTitle]);

  const handleTitleBlur = () => {
    const isValidTitle = internalTitle.trim().length > 0 && /[a-zA-Z]/.test(internalTitle);
    if(isValidTitle === false){
      updateBoardTitle(internalTitle, id, true);
      setIsEditingTitle(false)
      return;
    }
    if (isEditingTitle && internalTitle) {
      updateBoardTitle(internalTitle, id, false);
      setIsEditingTitle(false);
    }
  };
  const truncateText = (text, maxLength) => {
    if (text.length > maxLength) {
      return text.substring(0, maxLength) + "...";
    }
    return text;
  };

  // console.log("title",title);

  const handleDeleteBoard = (status, taskPresent) => {
    if (status === true) {
      if(taskPresent === "no_tasks"){
          AI_deleteBoard.call({
            urlParams: {
              id: id
            },
            params: {
              project_id: project_id,
              user_id: user_id,
            }
          })
          setOpenStatus(false);
      } else {
      if (selectedBoardId) {
        if (selectedBoardId === "archive") {
          AI_deleteBoard.call({
            urlParams: {
              id: id
            },
            params: {
              project_id: project_id,
              user_id: user_id,
              is_archive: true
            }
          })
        } else if (selectedBoardId) {
          AI_deleteBoard.call({
            urlParams: {
              id: id
            },
            params: {
              project_id: project_id,
              user_id: user_id,
              new_board_id: selectedBoardId
            }
          })
        }
        setOpenStatus(false);
      } else {
        return store.dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Please Choose a Board to move the tasks",
            variant: "error",
          },
        });
      }
    }
    } else {
      setOpenStatus(false);
    }
  }

  const handleOpenConfirmDailog = () => {
    setOpenStatus(true)
  };


  let prevScrollTop = 0;

const handleScroll = (e) => {
  const target = e.target;
  const currentScrollTop = target.scrollTop;
  const isBottom = target.scrollHeight - currentScrollTop <= target.clientHeight + 5;

  const isScrollingUp = currentScrollTop < prevScrollTop;
  prevScrollTop = currentScrollTop; 

  // for scroll down on board ! 
  if (isBottom) {
    setVisibleItems((prev) => ({
      ...prev,
      [id]: (prev[id] || 6) + 6, 
    }));
  }
  // for scroll up on board !
  // else if (isScrollingUp) {
  //   setVisibleItems((prev) => ({
  //     ...prev,
  //     [id]: Math.max((prev[id] || 6) - 6, 6), 
  //   }));
  // }
};

  
  // remider set for innitial visible items 1 min later!
  // useEffect(() => {
  //   const timer = setTimeout(() => {
  //     setVisibleItems(10);
  //   }, 3000);     
  //   return () => clearTimeout(timer); 
  // }, [visibleItems]); 
  
  useEffect(() => {
    if (openStatus) {
      storeOriginalBoardTitles()
    }
  }, [openStatus])
  
  return (
    <Draggable draggableId={`board-${id.toString()}`} index={index} key={id.toString()}>
      {(provided) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={classes.board}
        >
          <div className={classes.boardTop}>
            {isEditingTitle ? (
              <KanbanTextField
                ref={inputRef}
                defaultValue={title}
                value={internalTitle}
                onChange={(e) => {
                  setInternalTitle(e.target.value);
                  setTitle(e.target.value, id);
                }}
                onBlur={handleTitleBlur}
                onFocus={() => setIsEditingTitle(true)}
                taskCount={card.length}
                disabled={!allowAccess}
              />
            ) : (
              <div
                className={classes.truncate_title}
                onClick={() => setIsEditingTitle(true)
                }>
                <Typography>{truncateText(title, 20)}</Typography>
                <Typography
                  className={classes.truncate_title_Count}
                >{`(${card.length})`}</Typography>
              </div>
            )}
          </div>
          <Droppable
            droppableId={props?.id?.toString()}
            type="column"
            direction="vertical"
            >
            {(provided) => (
             <div
             onScroll={handleScroll} 
             className={classes.boardCards}
             ref={provided.innerRef}
             {...provided.droppableProps}
           >
             {/* Render only the visible items */}
             {card?.slice(0, visibleItems[id] || 6).map((items, index) => (
               <div key={items?.id}>
                 <Card
                   bid={id}
                   id={items?.id}
                   index={index}
                   title={items?.title}
                   updateCard={updateCard}
                   removeCard={removeCard}
                   card={items}
                   boardTitle={title}
                 />
               </div>
             ))}
           
             {provided.placeholder}
           </div>
            )}
          </Droppable>
          <div className={classes.board__footer}>
            <Editable
            className={classes.editable}
              name={"Add Task"}
              btnName={"Add Task"}
              placeholder={"Enter Title"}
              onSubmit={(value) => addTask(value, id)}
              show={show}
              setShow={setShow}
            />
            {allowAccess && boardCount > 1 && !show ? (
              <CommonToolTip title="Delete Board">
                <IconButton
                className={classes.deleteIcon}
                  onClick={() => handleOpenConfirmDailog()}
                // color="error"
                >
                  <RemoveCircleOutlineIcon
                    height={18}
                    width={18}
                    htmlColor="grey"
                    />
                    <div className={classes.deleteButtonDiv}>

                    Delete Board
                    </div>
                </IconButton>
              </CommonToolTip>
            ) : null}
          </div>
          {/* {provided.placeholder} */}
          <ConfirmDeleteBoard
            openStatus={openStatus}
            confirmAction={(status,taskPresent) => {
              handleDeleteBoard(status,taskPresent)
            }}
            confirmText={`Are you sure you want to delete this board?`}
            BoardTitles={Object.keys(BoardTitles).length > 0 ? BoardTitles : null}
            board_id={id}
            selectedBoardId={selectedBoardId}
            setSelectedBoardId={setSelectedBoardId}
            taskCount={card.length}
          />
        </div>
      )}
    </Draggable>

    // <div className="board">
    //   <div className="board__top">
    //     {show ? (
    //       <div>
    //         <input
    //           className="title__input"
    //           type={"text"}
    //           defaultValue={props.name}
    //           onChange={(e) => {
    //             props.setTitle(e.target.value, props.id);
    //           }}
    //         />
    //       </div>
    //     ) : (
    //       <div>
    //         <p
    //           onClick={() => {
    //             setShow(true);
    //           }}
    //           className="board__title"
    //         >
    //           {props?.name || "Name of Board"}
    //           <span className="total__cards">{props.card?.length}</span>
    //         </p>
    //       </div>
    //     )}
    //     <div
    //       onClick={() => {
    //         setDropdown(true);
    //       }}
    //     >
    //       {/* <MoreHorizontal /> */}
    //       {dropdown && (
    //         <Dropdown
    //           class="board__dropdown"
    //           onClose={() => {
    //             setDropdown(false);
    //           }}
    //         >
    //           <p onClick={() => props.removeBoard(props.id)}>Delete Board</p>
    //         </Dropdown>
    //       )}
    //     </div>
    //   </div>
    //   <Droppable droppableId={props?.index?.toString()}>
    //     {(provided) => (
    //       <div
    //         // className="board__cards"
    //         className={classes.board__cards}
    //         ref={provided.innerRef}
    //         {...provided.droppableProps}
    //       >
    //         {props.card?.map((items, index) => (
    //           <div>
    //             <Card
    //               bid={props.index}
    //               id={items.index}
    //               index={index}
    //               key={items.index}
    //               title={items.title}
    //               tags={items.tags}
    //               updateCard={props.updateCard}
    //               removeCard={props.removeCard}
    //               card={items}
    //             />
    //           </div>
    //         ))}
    //         {provided.placeholder}
    //       </div>
    //     )}
    //   </Droppable>
    //   <div className="board__footer">
    //     <Editable
    //       name={"Add Task"}
    //       btnName={"Add Task"}
    //       placeholder={"Enter Title"}
    //       onSubmit={(value) => props.addTask(value, props.id)}
    //     />
    //   </div>
    // </div>
  );
}
