import CommonToolTip from "components/common-component/Tooltip";
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import makeStyles from '@mui/styles/makeStyles';
import { ReactComponent as Editor } from "../../../assets/images/icons/editor.svg";
import { ReactComponent as Message } from "../../../assets/images/icons/message.svg";
import { ReactComponent as BookMark } from "../../../assets/images/icons/bookmark.svg";
import { useNavigate } from "react-router-dom";

const Card = (props) => {
  const useStyle = makeStyles((theme) => ({
    custom__card: {
      // display: "flex",
      // flexDirection: "column",
      // alignItems: "flex-start",
      // background: "white",
      // boxShadow: "0 0.4rem 1rem rgba(47, 47, 47, 0.16)",
      // borderStyle: "solid",
      // border: "0.5px solid white",
      // borderLeftWidth:"8px",
      // // border: "1px solid black",
      // border:"none",
      // borderLeft: `3px solid ${props.card?.task_priority?.color || "#00000020"
      //   }`,
      // borderRadius: "8px",
      // padding: "0px 10px",
      // "&:hover": {
      //   cursor: "pointer",
      // },
      // overflowWrap: "anywhere"
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      background: "white",
      boxShadow: "0 0.4rem 1rem rgba(47, 47, 47, 0.16)",
      border: "",
      borderStyle: "solid",
      border: "0.5px solid white",
      borderLeft: `3px solid ${
        props.card?.task_priority?.color || "#00000020"
      }`,
      borderLeftWidth: "8px",
      borderRadius: "7px",
      padding: "0px 10px",
      "&:hover": {
        cursor: "pointer",
      },
      overflowWrap: "anywhere",
    },
    card__tags: {
      marginTop: "6px",
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: "5px",
      rowGap: "5px",
      flexWrap: "wrap",
      alignSelf: "flex-start",
    },
    tag: {
      display: "flex",
      width: "fit-content",
      alignItems: "center",
      padding: "0.5em",
      borderRadius: "5px",
      marginTop: "auto",
      fontSize: "13px",
      height: "20px",
      fontWeight: "600",
      color: "#fff",
    },
    card__text: {
      display: "flex",
      alignItems: "start",
      justifyContent: "flex-start",
      textAlign: "left"
    },
    cardFooterStyle: {
      borderBottom: "1px solid #f1f1f5",
      borderTop: "1px solid #f1f1f5",
      paddingTop: "3px",
      paddingBottom: "3px",
      overflow:"none",
      display: "flex",
      flexDirection:"row-reverse",
      flexWrap: "wrap",
      float: "left",
      columnGap: "4px",
      maxWidth: "100%",
      width: "100%",
      marginBottom: "4px",
      justifyContent: "space-between",
      alignItems: "center"
    },
    cardFooterStyleInnitial:{
      borderTop: "1px solid #f1f1f5",
      paddingTop: "3px",
      paddingBottom: "3px",
      overflow:"none",
      display: "flex",
      flexDirection:"row-reverse",
      flexWrap: "wrap",
      float: "left",
      columnGap: "4px",
      maxWidth: "100%",
      width: "100%",
      marginBottom: "4px",
      justifyContent: "space-between",
      alignItems: "center"
    },
    iconStyle: {
      height: "20px",
      width: "20px",
      color: "#44546f",
      margin: "0px 5px 3px 0px",
      cursor: "pointer",
    },
    multiItemFooter: {
      display: "flex",
      gap: "3px",
    },
    pictureContainer:{
      display: "flex",
      flexDirection:"row",
      columnGap:"4px"
    },
    iconContainer:{
      display: "flex",
      flexDirection:"row",
    },
    moreAvatars:{
      display:"flex",
      alignItems:"center",
    }
  }));

  const classes = useStyle();
  const navigate = useNavigate();
  const formatDate = (dateString) => {
    const date = new Date(dateString);

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };
  const isLightColor = (bgColor) => {
    const lightColors = [
      "#f2d600",
      "#ffeb3b",
      "#ffff00",
      "#ffffe0",
      "#fffacd",
      "#fafad2",
      "#ffe4b5",
      "#ffd700",
    ];

    // Check if the color is in the predefined list of light colors
    if (lightColors.includes(bgColor.toLowerCase())) {
      return true;
    }

    return false;
  };
  
  const getColorFromId = (id) => {
    id = String(id);

    // Avtar Color Pallete
    const colors = [
      "#CDE8E5",
      "#7AB2B2",
      "#4D869C",
      "#5BBCFF",
      "#7EA1FF",
      "#CAF4FF",
      "#A0DEFF",
      "#5AB2FF"
    ];
  
    // Get the index based on the employee ID
    const index = id.charCodeAt(0) % colors.length;

    // Background color
    const bgColor = colors[index];

    // Determine if the background color is light or dark
    const isLight = bgColor.replace(/^#/, '').match(/.{2}/g).map(x => parseInt(x, 16)).reduce((a, b) => a + b) > 382.5;

    // Text color
    const textColor = isLight ? "#000000" : "#ffffff";

    return { bgColor, textColor };
  };

  const getProjectDetail = () => {
    const { id, project_id } = props.card;
    return navigate(`/projects/${project_id}/detail${id ? `/${id}` : ""}`);
  };

  return (
        <div>
          <div
            className={classes.custom__card}
            onClick={() => getProjectDetail()}
          >
            {/* <div className={classes.card__tags}>
              {props.card?.task_label_relations?.map((item, index) => {
                if (item && item.task_label) {
                  const textColor = isLightColor(item.task_label.color) ? 'rgb(0 0 0 / 80%)' : '#ffffff';
                  return (
                    <span
                      key={index}
                      className={classes.tag}
                      style={{
                        backgroundColor: `${item.task_label.color}`,
                        color: textColor
                      }}
                    >
                      {item.task_label.title}
                    </span>
                  );
                } else {
                  return null
                }
              })}
            </div> */}

            <div className={classes.card__text}>
              <p>{props.title}</p>
            </div>

            <div 
            
            className={
              props.card?.project_task_comments?.length > 0 ||
              props?.card?.task_files_url?.length > 0 ||
              props.card?.project_task_assignments?.length > 0
                ?  classes.cardFooterStyle
                : classes.cardFooterStyleInnitial
             }>

              <div className={classes.iconContainer} >
                {props.card?.project_task_comments?.length > 0 && (
                  <CommonToolTip title="Comments">
                    <div className={classes.multiItemFooter}>
                      <Typography style={{ color: "#44546f" }}>
                        {" "}
                        {props.card?.project_task_comments?.length}{" "}
                      </Typography>
                      <Message
                        className={classes.iconStyle}
                      />
                    </div>
                  </CommonToolTip>
                )}
                {props?.card?.task_files_url?.length > 0 && (
                    <CommonToolTip title="Attachments">
                      <div className={classes.multiItemFooter}>
                      <Typography style={{ color: "#44546f" }}>
                        {" "}
                        {props?.card?.task_files_url?.length}{" "}
                      </Typography>
                      <BookMark className={classes.iconStyle}/>
                    </div>
                  </CommonToolTip>
                )}
              {props.card?.description && (
                <CommonToolTip title="This card has a description">
                  <Editor className={classes.iconStyle} />
                </CommonToolTip>
              )}

              </div>
              <div className={classes.pictureContainer}>
              {props.card?.project_task_assignments
                  ?.slice(0, 3)
                  .map((item, index) => {
                    const avatarBgColor = getColorFromId(item?.employee_id);
                    return (
                      <CommonToolTip
                        key={index}
                        title={item?.employee?.first_name}
                      >
                        <Avatar
                          className={classes.avtar}
                          src={item?.employee?.image_url}
                          sx={{
                            bgcolor: avatarBgColor.bgColor,
                            color: avatarBgColor.textColor,
                            width: "32px",
                            height: "32px",
                            marginLeft: index !== 0 ? "-8px" : "0px",
                            zIndex: 3 - index,
                            border: "2px solid white",
                          }}
                        >
                          {item?.employee?.first_name[0].toUpperCase()}
                        </Avatar>
                      </CommonToolTip>
                    );
                  })}

                {/*if there are more than 3 avatars */}
                {props.card?.project_task_assignments?.length > 3 && (
                  <div className={classes.moreAvatars}>
                    +{props.card.project_task_assignments.length - 3} more
                  </div>
                )}
              </div>
            </div>
            <div>
            {props.card?.createdAt && (
              <div className={classes.createdAt}>
                Created on: {formatDate(props.card?.createdAt)}
              </div>
            )}
            
            </div>
          </div>
        </div>
      )}

export default Card;
