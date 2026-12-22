import Logo from "assets/surhrms-logo.svg";

const MiniLogo = ({ props }) => {
  return (
    <div>
      <img
        src={Logo}
        style={{ marginTop: "20px", marginLeft: "2px" }}
        alt="Logo"
        height="60px"
      />
    </div>
  );
};

export default MiniLogo;
