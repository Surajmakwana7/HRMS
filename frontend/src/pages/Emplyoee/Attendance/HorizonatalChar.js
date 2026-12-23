import React, { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import { growBars } from "utils/chartAnimation";
import { alpha, useTheme } from "@mui/material/styles";
import { TONES } from "themes/colors";

const EmployeeChart = ({ data }) => {
  const theme = useTheme();
  const chartRef = useRef(null);

  useEffect(() => {
    if (data.length === 0) {
      return;
    }

    // Extract employee names and convert minutes to hours
    const employeeNames = data.map((employee) => employee.full_name);
    const hoursWorked = data.map((employee) => employee.totalminutes); // Convert minutes to hours
    const backgroundColor = hoursWorked.map((minutes) =>
      minutes < 540 ? alpha(TONES.red.text, 0.2) : alpha(TONES.green.text, 0.2)
    );

    // Chart data
    const chartData = {
      labels: employeeNames,
      datasets: [
        {
          label: "Hours Worked",
          data: hoursWorked,
          backgroundColor: backgroundColor,
        },
      ],
    };

    // Chart configuration
    const chartConfig = {
      type: "bar",
      data: chartData,
      options: {
        animation: growBars(),
        indexAxis: "y",
        scales: {
          x: {
            title: {
              display: true,
              text: "Hours Worked",
            },
            ticks: {
              stepSize: 1 / 4,
              callback: function (value, index, values) {
                const hours = Math.floor(value / 60);
                const minutes = Math.round(value % 60);
                return `${hours}h ${minutes}m`;
              },
            },
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: "Employee Name",
            },
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: function (context) {
                const value = context.parsed.x;
                const hours = Math.floor(value / 60);
                const minutes = Math.round(value % 60);

                return `Total Time: ${hours} hours ${minutes} minutes`;
              },
            },
          },
          legend: {
            display: false,
          },
        },
      },
    };

    const ctx = chartRef.current.getContext("2d");

    // Clear any existing chart instance to prevent duplicates
    if (chartRef.current.chart) {
      chartRef.current.chart.destroy();
    }

    // A canvas cannot read CSS variables, so hand it the theme colours.
    Chart.defaults.color = theme.palette.text.secondary;
    Chart.defaults.borderColor = alpha(theme.palette.text.secondary, 0.3);

    // Create the new chart
    chartRef.current.chart = new Chart(ctx, chartConfig);
  }, [data, theme]); // Include data as a dependency to re-render the chart when data changes

  return (
    <div>
      <canvas ref={chartRef} width={400} height={900}></canvas>
    </div>
  );
};

export default EmployeeChart;
