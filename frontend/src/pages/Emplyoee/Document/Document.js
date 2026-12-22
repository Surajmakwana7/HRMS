import * as React from "react";
import { useParams } from "react-router-dom";
import { makeStyles } from "@mui/styles";
import { Grid, Typography, Button } from "@mui/material";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { AI_getDocumentList, AI_updateDocument } from "APIs/document";
import { Document as DocumentRender, Page, pdfjs } from "react-pdf";
import SaveAltIcon from "@mui/icons-material/SaveAlt";
import DeleteIcon from "@mui/icons-material/Delete";
import { Link } from "react-router-dom";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { ReactComponent as PageviewIcon } from "assets/images/icons/PageViewIcon.svg";
import { AI_getEmployee } from "APIs/employee";
import { ReactComponent as AadharCard } from "assets/images/icons/aadharCardIcon.svg";
import { ReactComponent as PanCard } from "assets/images/icons/PanCardIcon.svg";
import { ReactComponent as DrivingLicenseCard } from "assets/images/icons/drivingLicenseCardIcon.svg";
import { ReactComponent as EsicCard } from "assets/images/icons/esicCardIcon.svg";
import { ReactComponent as CertificateIcon } from "assets/images/icons/CertificateIcon.svg";
import { ReactComponent as PassportPhoto } from "assets/images/icons/passportPhoto.svg";
import { ReactComponent as Cheque } from "assets/images/icons/cheque.svg";
import { useStorePageName } from "utils/CustomHook";
import CommonButton from "components/common-component/Button";
import CommonToolTip from "components/common-component/Tooltip";
import CommonTexField from "components/common-component/textField";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";

const useStyle = makeStyles((theme) => ({
  label: {
    display: "grid",
    justifyContent: "center",
    padding: "40px",
    border: `2px dotted ${theme.palette.primary.main} `,
    cursor: "pointer",
    "border-radius": "4px",
    margin: "10px",
    width: "100%",
    background: theme.palette.secondary[100],
    "&>svg": {
      margin: "auto",
    },
    "&>span": {
      marginTop: 10,
      color: theme.palette.secondary.main,
    },
  },
  button: {
    display: "grid",
    gap: 15,
    justifyContent: "center",
    border: `2px dotted ${theme.palette.primary.main} `,
    margin: "10px",
    width: "100%",
    "&>div": {
      border: "2px solid black",
      display: "flex",
      justifyContent: "center",
    },
    "& > img": {
      margin: "auto",
    },
    background: theme.palette.secondary[100],
    "&>div": {
      "&>div": {
        display: "flex",
        justifyContent: "center",
        "&>div": {
          display: "none",
        },
      },
    },
  },
  otherDocument: {
    justifyContent: "center",
    border: `2px dotted ${theme.palette.primary.main} `,
    margin: "10px",
    width: "100%",
    minHeight: "250px",
    background: theme.palette.secondary[100],
  },
  otherDocumentButton: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    margin: "auto",
    gap: "15px",
  },
  buttonAction: {
    display: "flex",
    gap: 10,
    marginBottom: "10px",
    justifyContent: "center",
  },
  mainContainer: {
    display: "grid",
    background: "#fff",
    borderRadius: "10px",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: "10px",
    [theme.breakpoints.down("md")]: {
      gridTemplateColumns: "repeat(2,1fr)",
    },
    [theme.breakpoints.between("xs", "sm")]: {
      gridTemplateColumns: "repeat(1,1fr)",
    },
  },
  innerGrid: {
    display: "flex",
    [theme.breakpoints.down("md")]: {
      display: "grid",
    },
  },
  divMainContainer: {
    display: "grid",
    justifyContent: "center",
    padding: "40px",
    border: `2px dotted ${theme.palette.primary.main}`,
    borderRadius: "4px",
    margin: "10px",
    width: "100%",
    background: theme.palette.secondary[100],
    alignItems: "center", // add this style
  },
  iconContainer: {
    textAlign: "center",
  },
  formButton: {
    gap: "10px",
    display: "flex",
    justifyContent: "center",
    padding: "20px 0px",
  },
  hrbutton: {
    padding: 0,
    margin: 0,
    minWidth: "10px",
    minHeight: "24px",
    display: "inline-flex",
    position: "relative",
    cursor: "pointer",
    "&>svg": {
      "&>path": {
        fill: "black",
      },
    },
    "&:hover": {
      background: "transparent",
      "&>svg": {
        "&>path": {
          fill: "rgba(0, 0, 0, 0.5) ",
        },
      },
      "&>a": {
        "&>svg": {
          "&>path": {
            fill: "rgba(0, 0, 0, 0.5) ",
          },
        },
      },
    },
    " &:disabled": {
      "&>svg": {
        "&>path": {
          fill: "rgba(0, 0, 0, 0.26)",
        },
      },
    },
  },
  hrlink: {
    height: "24px",
  },
  hrDocument: {
    textAlign: "center",
    marginTop: "6px",
  },
  hrFile: {
    display: "none",
  },
  manadatoryText: {
    color: "red",
    marginLeft: "5px",
  },
}));

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.js`;

export default function Document({
  actionType,
  handleNext = () => {},
  handleBack = () => {},
}) {
  let { employeeid } = useParams();
  const classes = useStyle();

  const [documentData, setDocumentData] = React.useState({
    aadharCard: "",
    panCard: "",
    drivingLicenseCard: "",
    esicCard: "",
    passportPhoto: "",
    chequePhoto: "",
    latest_graduation_certificate: "",
  });
  const getUserData = useInstance(AI_getUserData);
  const documentList = useInstance(AI_getDocumentList);
  const singleEmployeeReduxState = useInstance(AI_getEmployee);
  const type = getUserData?.data?.user?.is_access_to_employee;
  const [otherDocumentName, setOtherDocumentName] = React.useState("");
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
    type: null,
  });
  const [error, setError] = React.useState("");

  // for save page name on redux
  useStorePageName({ data: "Documents" });

  React.useLayoutEffect(() => {
    if (getUserData?.data?.user?.employee_id) {
      AI_getDocumentList.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
        },
      });
      if (getUserData?.data?.user?.only_employee_view) {
        if (!singleEmployeeReduxState?.data) {
          AI_getEmployee.call({
            urlParams: { id: getUserData?.data?.user?.employee_id },
          });
        }
      }
    }
  }, [getUserData]);

  const [documentLoading, setDocumentLoading] = React.useState({
    aadhar_card: false,
    pan_card: false,
    driving_licence_card: false,
    esic_number: false,
    other: false,
  });
  function handleDocumentUpload(event, document_type, document_name) {
    let file = event.target.files[0];
    if (file.size / 1048576 > 5) {
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "File should be less than 5MB",
          variant: "error",
        },
      });
    }
    let temp = file.name.substring(file.name.lastIndexOf(".") + 1);
    const uploadFile = ["pdf", "png", "jpg", "jpeg"];

    if (!uploadFile.includes(temp)) {
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "Please upload pdf,png or jpg file only",
          variant: "error",
        },
      });
    }
    const formData = new FormData();
    formData.append("document", file);
    if (document_name) {
      formData.append("document_name", document_name);
    }
    const headers = {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    };
    let id = !employeeid ? getUserData?.data?.user?.id : employeeid;
    setDocumentLoading((prevState) => ({
      ...prevState,
      [document_type]: true,
    }));

    fetch(
      `${process.env.REACT_APP_API}/document-upload/${document_type}/${id}`,
      {
        method: "POST",
        headers,
        body: formData,
      }
    )
      .then((response) => {
        if (response.status === 200) {
          setDocumentLoading((prevState) => ({
            ...prevState,
            [document_type]: false,
          }));

          setOtherDocumentName("");
          AI_getDocumentList.call({
            urlParams: {
              id: !employeeid ? getUserData?.data?.user?.id : employeeid,
            },
          });
          return store.dispatch({
            type: SEND_NOTIFICATION,
            payload: {
              message: "Document Uploaded successfully",
              variant: "success",
            },
          });
        } else {
          return response.json();
        }
      })
      .then((data) => {
        setDocumentLoading((prevState) => ({
          ...prevState,
          [document_type]: false,
        }));
        if (
          data?.payload?.variant !== undefined &&
          data.payload.variant === "success"
        ) {
          return store.dispatch({
            type: SEND_NOTIFICATION,
            payload: {
              message: data.payload.message || "Document Upload Successfully",
              variant: "success",
            },
          });
        } else {
          return store.dispatch({
            type: SEND_NOTIFICATION,
            payload: {
              message: data.message || "Please try again",
              variant: "error",
            },
          });
        }
      })
      .catch((error) => {
        setDocumentLoading((prevState) => ({
          ...prevState,
          [document_type]: false,
        }));
        store.dispatch({
          type: SEND_NOTIFICATION,
          payload: { message: "Something went wrong", variant: "error" },
        });
      });
  }
  React.useEffect(() => {
    if (documentList?.data?.document) {
      setDocumentData({
        aadharCard: documentList.data.document.aadhar_card_url,
        panCard: documentList.data.document.pan_card_url,
        drivingLicenseCard: documentList.data.document.driving_licence_card_url,
        esicCard: documentList.data.document.esic_number_url,
        passportPhoto: documentList.data.document.passport_photo_url,
        chequePhoto: documentList.data.document.cheque_photo_url,
        latest_graduation_certificate:
          documentList.data.document.latest_graduation_certificate_url,
      });
    } else {
      setDocumentData({
        aadharCard: "",
        panCard: "",
        drivingLicenseCard: "",
        esicCard: "",
        passportPhoto: "",
        chequePhoto: "",
        latest_graduation_certificate: "",
      });
    }
  }, [documentList]);

  function handleDownloadClick(e, link, type) {
    e.preventDefault();
    fetch(link)
      .then((response) => response.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = type;
        a.click();
        window.URL.revokeObjectURL(url);
      })
      .catch((error) => {
        console.error("Error downloading file:", error);
      });
  }

  // Document delete function
  const employee_id = employeeid ? employeeid : getUserData?.data?.user?.id;
  const deleteDocument = (status) => {
    if (status) {
      AI_updateDocument.call({
        urlParams: {
          id: employee_id,
        },
        params: {
          document_type: deleteRecordData.type,
          id: deleteRecordData.deleteId,
        },
      });
    } else {
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
        type: null,
      });
    }
  };

  const checkFileExtention = (url) => {
    if (url) {
      const file = url.substring(url.lastIndexOf(".") + 1);
      if (["pdf"].includes(file)) {
        return true;
      } else {
        return false;
      }
    }
  };

  const getDocumentExtention = (url) => {
    return url.substring(url.lastIndexOf(".") + 1);
  };

  // other document upload
  const handleUploadOtherDocument = () => {
    if (otherDocumentName.trim() === "") {
      setError("Document Name is required.");
      return;
    }
    setError("");
    document.getElementById("other_document").click();
  };
  useAIEventHandler(AI_updateDocument, {
    onSuccess: () => {
      AI_getDocumentList.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.id,
        },
      });

      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
        type: null,
      });
    },
  });

  // useAIEventHandler(AI_submit_bug_or_suggetion, {
  //   onSuccess: () => {
  //     handleCloseAction();
  //   },
  // });

  const RenderMandatoryDocsError = () => {
    const mandatoryTexts = [];

    if (!documentData.aadharCard) {
      mandatoryTexts.push("Aadhar card");
    }

    if (!documentData.chequePhoto) {
      mandatoryTexts.push("Cheque photo");
    }

    if (!documentData.passportPhoto) {
      mandatoryTexts.push("Passport size photo");
    }

    if (!documentData.latest_graduation_certificate) {
      mandatoryTexts.push("Latest graduation certificate");
    }
    if (!documentData.panCard) {
      mandatoryTexts.push("Pan card");
    }

    let message = "";

    if (mandatoryTexts.length > 3) {
      message += `${mandatoryTexts.join(", ")} are mandatory`; // Ok
    } else if (mandatoryTexts.length === 2) {
      message += `${mandatoryTexts[0]} and ${mandatoryTexts[1]} are mandatory`;
    } else if (mandatoryTexts.length === 1) {
      message += `${mandatoryTexts[0]} is mandatory`;
    }

    return (
      <span
        className={classes.manadatoryText}
        style={{
          margin: "0px auto",
          display: "table",
        }}
      >
        {message}
      </span>
    );
  };

  return (
    <>
      <Grid className={classes.mainContainer}>
        {/* <Grid className={classes.innerGrid}> */}
        {documentData.aadharCard ? (
          <>
            <Grid
              className={classes.button}
              // sx={{ padding: documentData.aadharCard ? "20px" : "40px" }}
            >
              <Typography className={classes.hrDocument}>
                {" "}
                Aadhar card{" "}
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </Typography>
              {!checkFileExtention(documentList.data.document.aadhar_card) ? (
                <img src={documentData.aadharCard} height={100} width={100} />
              ) : (
                <DocumentRender file={documentData.aadharCard}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.aadharCard,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_aadhar_card.${getDocumentExtention(
                            documentList.data.document.aadhar_card
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.aadharCard}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "aadhar_card",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="aadhar_card"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "aadhar_card")}
            />
            <Grid className={classes.iconContainer}>
              <AadharCard />
            </Grid>
            <Grid>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.aadhar_card}
                onClick={() => document.getElementById("aadhar_card").click()}
              >
                Upload Aadhar Card{" "}
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </CommonButton>
            </Grid>
          </Grid>
        )}

        {documentData.passportPhoto ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                Passport size photo
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </Typography>
              {!checkFileExtention(
                documentList.data.document.passport_photo
              ) ? (
                <img
                  src={documentData.passportPhoto}
                  height={100}
                  width={100}
                />
              ) : (
                <DocumentRender file={documentData.passportPhoto}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.passportPhoto,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_photo.${getDocumentExtention(
                            documentList.data.document.passport_photo
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.passportPhoto}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      disabled={
                        window.location.pathname === "/document" ? true : false
                      }
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "passport_photo",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="passport_photo"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "passport_photo")}
            />
            <Grid className={classes.iconContainer}>
              <PassportPhoto width={187} height={118} />
            </Grid>
            <Grid sx={{ display: "flex", justifyContent: "center" }}>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.passport_photo}
                onClick={() =>
                  document.getElementById("passport_photo").click()
                }
              >
                Upload Passport size photo
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </CommonButton>
            </Grid>
          </Grid>
        )}

        {documentData.chequePhoto ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                Cheque photo
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </Typography>
              {!checkFileExtention(documentList.data.document.cheque_photo) ? (
                <img src={documentData.chequePhoto} height={100} width={100} />
              ) : (
                <DocumentRender file={documentData.chequePhoto}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.chequePhoto,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_cheque_photo.${getDocumentExtention(
                            documentList.data.document.cheque_photo
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.chequePhoto}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      disabled={
                        window.location.pathname === "/document" ? true : false
                      }
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "cheque_photo",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="cheque_photo"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "cheque_photo")}
            />
            <Grid className={classes.iconContainer}>
              <Cheque width={187} height={118} />
            </Grid>
            <Grid sx={{ display: "flex", justifyContent: "center" }}>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.cheque_photo}
                onClick={() => document.getElementById("cheque_photo").click()}
              >
                Upload Cheque Photo
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </CommonButton>
            </Grid>
          </Grid>
        )}

        {documentData.latest_graduation_certificate ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                Latest Graduation Certificate
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </Typography>
              {!checkFileExtention(
                documentList.data.document.latest_graduation_certificate
              ) ? (
                <img
                  src={documentData.latest_graduation_certificate}
                  height={100}
                  width={100}
                />
              ) : (
                <DocumentRender
                  file={documentData.latest_graduation_certificate}
                >
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.latest_graduation_certificate,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_Latest-graduation-certificate.${getDocumentExtention(
                            documentList.data.document
                              .latest_graduation_certificate
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.latest_graduation_certificate}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "latest_graduation_certificate",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="latest_graduation_certificate"
              type="file"
              className={classes.hrFile}
              onChange={(e) =>
                handleDocumentUpload(e, "latest_graduation_certificate")
              }
            />
            <Grid className={classes.iconContainer}>
              <CertificateIcon />
            </Grid>
            <Grid>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.latest_graduation_certificate}
                onClick={() =>
                  document
                    .getElementById("latest_graduation_certificate")
                    .click()
                }
              >
                Upload Latest Graduation Certificate
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </CommonButton>
            </Grid>
          </Grid>
        )}

        {documentData.panCard ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                PAN card
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </Typography>
              {!checkFileExtention(documentList.data.document.pan_card) ? (
                <img src={documentData.panCard} height={100} width={100} />
              ) : (
                <DocumentRender file={documentData.panCard}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.panCard,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_pan_card.${getDocumentExtention(
                            documentList.data.document.pan_card
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.panCard}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      disabled={
                        window.location.pathname === "/document" ? true : false
                      }
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "pan_card",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="pan_card"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "pan_card")}
            />
            <Grid className={classes.iconContainer}>
              <PanCard />
            </Grid>
            <Grid sx={{ display: "flex", justifyContent: "center" }}>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.pan_card}
                onClick={() => document.getElementById("pan_card").click()}
              >
                Upload PAN Card
                {/* <span
                  style={{ color: "red", fontSize: "18px", marginLeft: "5px" }}
                >
                  *
                </span> */}
              </CommonButton>
            </Grid>
          </Grid>
        )}
        {documentData.drivingLicenseCard ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                Driving license card
              </Typography>
              {!checkFileExtention(
                documentList.data.document.driving_licence_card
              ) ? (
                <img
                  src={documentData.drivingLicenseCard}
                  height={100}
                  width={100}
                />
              ) : (
                <DocumentRender file={documentData.drivingLicenseCard}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.drivingLicenseCard,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_Driving-license-card.${getDocumentExtention(
                            documentList.data.document.driving_licence_card
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.drivingLicenseCard}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "driving_licence_card",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="driving_license_card"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "driving_licence_card")}
            />
            <Grid className={classes.iconContainer}>
              <DrivingLicenseCard />
            </Grid>
            <Grid>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.driving_licence_card}
                onClick={() =>
                  document.getElementById("driving_license_card").click()
                }
              >
                Upload Driving License
              </CommonButton>
            </Grid>
          </Grid>
        )}
        {documentData.esicCard ? (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                Esic card
              </Typography>
              {!checkFileExtention(documentList.data.document.esic_number) ? (
                <img src={documentData.esicCard} height={100} width={100} />
              ) : (
                <DocumentRender file={documentData.esicCard}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          documentData.esicCard,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_Esic-card.${getDocumentExtention(
                            documentList.data.document.esic_number
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${documentData.esicCard}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button
                    disabled={
                      window.location.pathname === "/document" ? true : false
                    }
                    className={classes.hrbutton}
                  >
                    <DeleteIcon
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: null,
                          deletePopupStatus: true,
                          type: "esic_number",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ) : (
          <Grid className={classes.divMainContainer}>
            <input
              id="esic_number"
              type="file"
              className={classes.hrFile}
              onChange={(e) => handleDocumentUpload(e, "esic_number")}
            />
            <Grid className={classes.iconContainer}>
              <EsicCard />
            </Grid>
            <Grid>
              <CommonButton
                disabled={
                  window.location.pathname === "/document" ? true : false
                }
                variant="outlined"
                loading={documentLoading.esic_number}
                onClick={() => document.getElementById("esic_number").click()}
              >
                Upload ESIC Card
              </CommonButton>
            </Grid>
          </Grid>
        )}

        {(documentList?.data?.otherDocument || []).map((data) => (
          <>
            <Grid className={classes.button}>
              <Typography sx={{ textAlign: "center", marginTop: "6px" }}>
                {" "}
                {data.document_name}
              </Typography>
              {!checkFileExtention(data.document_url) ? (
                <img src={data.url} height={100} width={100} />
              ) : (
                <DocumentRender file={data.url}>
                  <Page pageNumber={1} height={100} width={100} />
                </DocumentRender>
              )}
              <Grid className={classes.buttonAction}>
                <CommonToolTip title="Download">
                  <Button className={classes.hrbutton}>
                    <SaveAltIcon
                      onClick={(e) =>
                        handleDownloadClick(
                          e,
                          data.document_url,
                          `${
                            getUserData?.data?.user?.only_employee_view
                              ? singleEmployeeReduxState?.data?.first_name +
                                singleEmployeeReduxState?.data.last_name
                              : getUserData?.data?.user?.employee?.first_name +
                                getUserData?.data?.user?.employee?.last_name
                          }_${data.document_name}.${getDocumentExtention(
                            data.document_url
                          )}`
                        )
                      }
                    />
                  </Button>
                </CommonToolTip>
                <CommonToolTip title="View">
                  <Button className={classes.hrbutton}>
                    <Link
                      to={`${data.url}`}
                      target="_blank"
                      className={classes.hrlink}
                    >
                      <PageviewIcon height={24} width={24} />
                    </Link>
                  </Button>
                </CommonToolTip>
                <CommonToolTip
                  title={
                    window.location.pathname === "/document" ? "" : "Delete"
                  }
                >
                  <Button className={classes.hrbutton}>
                    <DeleteIcon
                      onClick={() =>
                        setDeleteRecordData({
                          deleteId: data.id,
                          deletePopupStatus: true,
                          type: "other",
                        })
                      }
                    />
                  </Button>
                </CommonToolTip>
              </Grid>
            </Grid>
          </>
        ))}
        <>
          <Grid container className={classes.otherDocument}>
            <Grid>
              <input
                id="other_document"
                type="file"
                className={classes.hrFile}
                onChange={(e) =>
                  handleDocumentUpload(
                    e,
                    "other",
                    otherDocumentName !== null
                      ? otherDocumentName
                      : "other document"
                  )
                }
              />
            </Grid>
            <Grid item className={classes.otherDocumentButton}>
              <CommonTexField
                name="title"
                label="Document Name"
                placeholder="Enter Document Name"
                value={otherDocumentName}
                onChange={(e) => {
                  setOtherDocumentName(e.target.value);
                  if (e.target.value.trim() === "") {
                    setError("Document Name is required.");
                  } else {
                    setError("");
                  }
                }}
                error={error && otherDocumentName.trim !== "" ? true : false}
                helperText={error}
              />
              <CommonButton
                variant="outlined"
                loading={documentLoading.other}
                onClick={() => handleUploadOtherDocument()}
              >
                Upload Other Document
              </CommonButton>
            </Grid>
          </Grid>
        </>
        <ConfirmDeleteDialog
          openStatus={deleteRecordData.deletePopupStatus}
          confirmAction={deleteDocument}
          confirmText={`Are you sure you want to delete this document ?`}
        />
      </Grid>
      {actionType === "first" && (
        <>
          {/* {RenderMandatoryDocsError()} */}
          <Grid className={classes.formButton}>
            <CommonButton variant="outlined" onClick={handleBack}>
              Back
            </CommonButton>
            <Grid>
              <CommonButton
                // disabled={!documentData.aadharCard || !documentData.chequePhoto || !documentData.passportPhoto
                // || !documentData.panCard || !documentData.latest_graduation_certificate
                // }
                onClick={handleNext}
              >
                Next
              </CommonButton>
            </Grid>
          </Grid>
        </>
      )}
    </>
  );
}
