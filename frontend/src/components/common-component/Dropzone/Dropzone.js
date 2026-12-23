import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { makeStyles } from "@mui/styles";
import { ReactComponent as Files } from "../../../assets/images/icons/files.svg";
import { Button } from "../../../../node_modules/@mui/material/index";

const useStyle = makeStyles(() => ({
  dropzoneContent: {
    margin: "0px",
  },
  DropButton: {
    margin: "0px",
    marginTop: "5px",
    padding: "11px 36px",
    borderRadius: "10px",
    backgroundColor: "rgb(var(--color-primary))",
    color: "rgb(var(--color-on-primary))",
    "& > span > svg": {
      fill: "rgb(var(--color-on-primary))",
    },
    "&:hover": {
      backgroundColor: "rgb(var(--color-primary))",
    }
  },
  imagePreview: {
    marginTop: "10px",
    maxWidth: "100%",
    maxHeight: "300px",
  },
}));

function Dropzone({ onDrop, accept, open, pastedImage }) {
  const classes = useStyle();
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    onDrop,
  });

  const handlePaste = useCallback(
    (event) => {
      const items = event.clipboardData.items;
      const files = [];

      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === "file") {
          const file = items[i].getAsFile();

          if (file) {
            // Create a unique file name by appending a timestamp to the original file name
            const uniqueFileName = `${Date.now()}-${file.name}`;
            const uniqueFile = new File([file], uniqueFileName, {
              type: file.type,
            });
            files.push(uniqueFile);
          }
        }
      }

      if (files.length > 0) {
        onDrop(files);
      }
    },
    [onDrop]
  );

  React.useEffect(() => {
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("paste", handlePaste);
    };
  }, [handlePaste]);

  return (
    <div {...getRootProps({ className: "dropzone" })}>
      <input className="input-zone" {...getInputProps()} />
      <div className={classes.pastedImage}></div>
      <div className="text-center">
        {isDragActive ? (
          <p className={classes.dropzoneContent}>
            Release to drop the files here
          </p>
        ) : (
          <p className={classes.dropzoneContent}>
            Drag’n’drop some files here, click to select files, or paste the
            file
          </p>
        )}
        <Button
          startIcon={<Files />}
          type="button"
          onClick={open}
          className={classes.DropButton}
        >
          Browse File
        </Button>
        {pastedImage && (
          <img
            src={pastedImage}
            alt="Pasted preview"
            className={classes.imagePreview}
          />
        )}
      </div>
    </div>
  );
}

export default Dropzone;
