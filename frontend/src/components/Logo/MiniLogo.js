import { ReactComponent as Logo } from "assets/surhrms-logo.svg";

const MiniLogo = ({ props }) => {
  return (
    <div>
      <Logo
        style={{ marginTop: "20px", marginLeft: "2px" }}
        height="60px"
      />
    </div>
  );
};

export default MiniLogo;
