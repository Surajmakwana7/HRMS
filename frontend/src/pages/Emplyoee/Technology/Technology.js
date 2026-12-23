import * as React from "react";
import { AI_updateEmployee, AI_getEmployee } from "APIs/employee";
import { useInstance } from "easy-redux-http-call";
import { createFilterOptions } from "@mui/material/Autocomplete";
import { useParams } from "react-router-dom";
import { useStorePageName } from "utils/CustomHook";
import { makeStyles } from "@mui/styles";
import { Autocomplete, Box, Slider, Typography, Tooltip } from "@mui/material";
import CommonTexField from "components/common-component/textField";
import { AI_getUserData } from "APIs/user";
import { debounce, isEqual } from "lodash";

const filter = createFilterOptions();

const useStyle = makeStyles((theme) => ({
  container: {
    backgroundColor: "rgb(var(--color-surface))",
    padding: 16,
  },
  Rangecontainer: {
    marginTop: "13px",
    width: "300px",
    maxHeight: "250px",
    padding: "12px",
    overflowY: "auto",
    overflowX: "hidden",
    boxSizing: "border-box",
    scrollbarWidth: "none",
  },
  technologyContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "5px 0",
    marginTop: "3px",
  },
  slider: {
    marginRight: "10px",
    display: "flex",
    width: "50%",
  },
}));

const softwareDevelopmentTechnologies = [
  "JavaScript", "Python", "Java", "C#", "C++", "HTML/CSS", "Node.js", "React", "Angular", "Vue.js", "Django", 
  "Flask", "Spring Boot", "ASP.NET", "Ruby on Rails", "Express.js", "MongoDB", "MySQL", "PostgreSQL", "SQLite", 
  "GraphQL", "REST API", "Git", "GitHub", "GitLab", "Jenkins", "Docker", "Kubernetes", "AWS", "Azure", 
  "Google Cloud Platform", "Firebase", "TensorFlow", "PyTorch", "Machine Learning", "Artificial Intelligence", 
  "Blockchain", "React Native", "Flutter", "Swift", "Kotlin", "ASP.NET Core", "TypeScript", "Rust", "Go", 
  "Serverless", "Microservices", "DevOps", "Agile", "Scrum", "Kanban", "Jira", "Visual Studio Code", "Eclipse", 
  "IntelliJ IDEA", "Sublime Text", "Atom",
];

export default function Technology() {
  const classes = useStyle();
  const { employeeid } = useParams();
  const singleEmployeeReduxState = useInstance(AI_getEmployee);
  const getUserData = useInstance(AI_getUserData);

  const [technologies, setTechnologies] = React.useState([]);
  const [primaryTechnology, setPrimaryTechnology] = React.useState([]);
  const [technologyProficiency, setTechnologyProficiency] = React.useState({});
  const [primaryTechnologyProficiency, setPrimaryTechnologyProficiency] = React.useState({});

  const [initialTechnologies, setInitialTechnologies] = React.useState([]);
  const [initialPrimaryTechnology, setInitialPrimaryTechnology] = React.useState([]);
  const [initialTechnologyProficiency, setInitialTechnologyProficiency] = React.useState({});
  const [initialPrimaryTechnologyProficiency, setInitialPrimaryTechnologyProficiency] = React.useState({});

  useStorePageName({ data: "Technology" });

  React.useEffect(() => {
    const employeeId = employeeid || getUserData?.data?.user?.employee_id;

    if (
      employeeId &&
      (getUserData?.data?.user?.is_access_to_employee || getUserData?.data?.user?.only_employee_view)
    ) {
      AI_getEmployee.call({ urlParams: { id: employeeId } });
    }
  }, [getUserData?.data?.user, employeeid]);

  React.useEffect(() => {
    if (singleEmployeeReduxState?.data?.technologies) {
      const techList = singleEmployeeReduxState.data.technologies?.split(",");
      const proficiency = techList.reduce((acc, item) => {
        const [tech, level] = item.split("-");
        acc[tech] = parseInt(level, 10) || 0;
        return acc;
      }, {});
      setTechnologies(techList.map((item) => item.split("-")[0]));
      setTechnologyProficiency(proficiency);

      // Set initial data
      setInitialTechnologies(techList.map((item) => item.split("-")[0]));
      setInitialTechnologyProficiency(proficiency);
    }
  }, [singleEmployeeReduxState.data]);

  React.useEffect(() => {
    if (singleEmployeeReduxState?.data?.primary_technology) {
      const primaryTechList = singleEmployeeReduxState.data.primary_technology?.split(",");
      const primaryProficiency = primaryTechList.reduce((acc, item) => {
        const [tech, level] = item.split("-");
        acc[tech] = parseInt(level, 10) || 0;
        return acc;
      }, {});
      setPrimaryTechnology(primaryTechList.map((item) => item.split("-")[0]));
      setPrimaryTechnologyProficiency(primaryProficiency);

      // Set initial data
      setInitialPrimaryTechnology(primaryTechList.map((item) => item.split("-")[0]));
      setInitialPrimaryTechnologyProficiency(primaryProficiency);
    }
  }, [singleEmployeeReduxState.data]);

  const saveTechnologies = React.useCallback(
    debounce((techArray) => {
      const updatedTechnologies = techArray.map(
        (tech) => `${tech}-${technologyProficiency[tech] || 0}`
      );
      AI_updateEmployee.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
        },
        params: {
          technologies: updatedTechnologies.join(","),
        },
      });
    }, 1500),
    [technologyProficiency, employeeid, getUserData?.data?.user?.employee_id]
  );

  const savePrimaryTechnologies = React.useCallback(
    debounce((techArray) => {
      const updatedPrimaryTechnologies = techArray.map(
        (tech) => `${tech}-${primaryTechnologyProficiency[tech] || 0}`
      );
      AI_updateEmployee.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
        },
        params: {
          primary_technology: updatedPrimaryTechnologies.join(","),
        },
      });
    }, 1500),
    [
      primaryTechnologyProficiency,
      employeeid,
      getUserData?.data?.user?.employee_id,
    ]
  );

  React.useEffect(() => {
    if (
      !isEqual(technologies, initialTechnologies) || 
      !isEqual(technologyProficiency, initialTechnologyProficiency)
    ) {
      saveTechnologies(technologies);
    }
  }, [technologies, technologyProficiency, saveTechnologies]);

  React.useEffect(() => {
    if (
      !isEqual(primaryTechnology, initialPrimaryTechnology) ||
      !isEqual(primaryTechnologyProficiency, initialPrimaryTechnologyProficiency)
    ) {
      savePrimaryTechnologies(primaryTechnology);
    }
  }, [primaryTechnology, primaryTechnologyProficiency, savePrimaryTechnologies]);

  const handleProficiencyChange = (tech, value) => {
    setTechnologyProficiency({ ...technologyProficiency, [tech]: value });
  };

  const handlePrimaryProficiencyChange = (tech, value) => {
    setPrimaryTechnologyProficiency({ ...primaryTechnologyProficiency, [tech]: value });
  };

  return (
    <div className={classes.container}>
      <Typography variant="h4">Enter Technologies</Typography>

      <Autocomplete
        fullWidth
        size="small"
        name="primary technology"
        id="primary_technology"
        value={primaryTechnology}
        options={softwareDevelopmentTechnologies}
        multiple
        disabled={!(getUserData?.data?.user?.employee?.is_admin || getUserData?.data?.user?.is_super_role)}
        onChange={(event, newValue, reason) => {
          if (reason === "clear") {
            setPrimaryTechnology([]);
            setPrimaryTechnologyProficiency({});
          } else {
            setPrimaryTechnology(newValue);
          }
        }}
        filterOptions={(options, params) => {
          const filtered = filter(options, params);
          if (params.inputValue !== "") {
            filtered.push(params.inputValue);
          }
          return filtered;
        }}
        renderInput={(params) => (
          <CommonTexField {...params} placeholder="Select technologies" label="Primary Technology" />
        )}
      />

      <Box className={classes.Rangecontainer}>
        {primaryTechnology.map((tech) => (
          <Box key={tech} className={classes.technologyContainer}>
            <Typography>{tech}</Typography>
            <Tooltip title={`Proficiency: ${primaryTechnologyProficiency[tech] || 0}`} arrow>
              <Slider
                className={classes.slider}
                value={primaryTechnologyProficiency[tech] || 0}
                disabled={!(getUserData?.data?.user?.employee?.is_admin || getUserData?.data?.user?.is_super_role)}
                step={1}
                min={0}
                max={5}
                marks
                onChangeCommitted={(event, newValue) => handlePrimaryProficiencyChange(tech, newValue)}
              />
            </Tooltip>
          </Box>
        ))}
      </Box>

      <Autocomplete
        fullWidth
        size="small"
        name="technologies"
        id="technologies"
        value={technologies}
        options={softwareDevelopmentTechnologies}
        multiple
        disabled={false}
        onChange={(event, newValue, reason) => {
          if (reason === "clear") {
            setTechnologies([]);
            setTechnologyProficiency({});
          } else {
            setTechnologies(newValue);
          }
        }}
        filterOptions={(options, params) => {
          const filtered = filter(options, params);
          if (params.inputValue !== "") {
            filtered.push(params.inputValue);
          }
          return filtered;
        }}
        renderInput={(params) => (
          <CommonTexField {...params} placeholder="Select technologies" label="Technologies" />
        )}
      />

      <Box className={classes.Rangecontainer}>
        {technologies.map((tech) => (
          <Box key={tech} className={classes.technologyContainer}>
            <Typography>{tech}</Typography>
            <Tooltip title={`Proficiency: ${technologyProficiency[tech] || 0}`} arrow>
              <Slider
                className={classes.slider}
                value={technologyProficiency[tech] || 0}
                step={1}
                min={0}
                max={5}
                marks
                onChangeCommitted={(event, newValue) => handleProficiencyChange(tech, newValue)}
              />
            </Tooltip>
          </Box>
        ))}
      </Box>
    </div>
  );
}
