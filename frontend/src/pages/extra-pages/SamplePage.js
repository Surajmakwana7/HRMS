import { AI_checkToken } from "APIs/login";
import { useEffect } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { useAIEventHandler } from "easy-redux-http-call";

// ==============================|| SAMPLE PAGE ||============================== //

const SamplePage = () => {
  let { token, username } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    AI_checkToken.call({
      params: {
        token: token,
        username: username,
      },
    });
  }, []);

  useAIEventHandler(AI_checkToken, {
    onSuccess: (data) => {
      localStorage.setItem("token", data.data.token);
      navigate("/");
    },
    onError: () => {
      navigate("/login");
    },
  });
  return <h1>Welcome</h1>;
};

export default SamplePage;
