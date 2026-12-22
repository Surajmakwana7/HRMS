import React, { useEffect, useRef } from "react";
import { Chart } from "chart.js/auto";
import moment from "moment";

function fmtMins(minutes) {
  if (minutes === null || minutes === undefined || minutes < 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

// A day is "full" (green) at 8h 45m of in-office time or more, otherwise red.
// total_in_minutes already excludes the 1:30-2:30 PM lunch window.
const FULL_DAY_MINS = 525;

function BarChart({ data }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0) return;

    const labels = data.map((d) => moment(d.date).format("D MMM"));

    const inOfficeHours = data.map((d) =>
      d.total_in_minutes != null ? d.total_in_minutes / 60 : 0
    );
    const gapHours = data.map((d) =>
      d.gap_excl_lunch_minutes != null ? d.gap_excl_lunch_minutes / 60 : 0
    );

    // In-office bar colour: green if ≥ 8h 45m, red if less (and there was a punch)
    const inOfficeBg = data.map((d) => {
      if (d.total_in_minutes === null) return "rgba(200, 200, 200, 0.15)";
      return d.total_in_minutes >= FULL_DAY_MINS
        ? "rgba(46, 125, 50, 0.75)"
        : "rgba(198, 40, 40, 0.65)";
    });
    const inOfficeBorder = data.map((d) => {
      if (d.total_in_minutes === null) return "rgba(200, 200, 200, 0.3)";
      return d.total_in_minutes >= FULL_DAY_MINS
        ? "rgba(46, 125, 50, 1)"
        : "rgba(198, 40, 40, 1)";
    });

    const ctx = chartRef.current.getContext("2d");

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    chartInstance.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "In-Office",
            data: inOfficeHours,
            backgroundColor: inOfficeBg,
            borderColor: inOfficeBorder,
            borderWidth: 1,
            stack: "attendance",
          },
          {
            label: "Out of office",
            data: gapHours,
            backgroundColor: "rgba(230, 81, 0, 0.45)",
            borderColor: "rgba(230, 81, 0, 0.9)",
            borderWidth: 1,
            stack: "attendance",
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          x: {
            stacked: true,
            title: { display: true, text: "Date" },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: "Hours" },
            ticks: {
              callback: function (value) {
                const h = Math.floor(value);
                const m = Math.round((value - h) * 60);
                return m === 0 ? `${h}h` : `${h}h ${m}m`;
              },
            },
          },
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            labels: { boxWidth: 14, padding: 16, font: { size: 12 } },
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0].dataIndex;
                return moment(data[idx].date).format("ddd, D MMM YYYY");
              },
              beforeBody: (items) => {
                const idx = items[0].dataIndex;
                const d = data[idx];
                const lines = [];
                if (d.first_entry) lines.push(`First In : ${d.first_entry}`);
                if (d.last_event)  lines.push(`Last Out : ${d.last_event}`);
                if (d.miss_punch_count > 0)
                  lines.push(`⚠ ${d.miss_punch_count} missed punch${d.miss_punch_count !== 1 ? "es" : ""}`);
                return lines;
              },
              label: (context) => {
                const idx = context.dataIndex;
                const d = data[idx];
                if (context.datasetIndex === 0) {
                  return `  In-Office : ${fmtMins(d.total_in_minutes)}${d.lunch_minutes > 0 ? `  (excl. ${fmtMins(d.lunch_minutes)} lunch)` : ""}`;
                }
                return `  Out of office : ${fmtMins(d.gap_excl_lunch_minutes)}`;
              },
            },
          },
        },
      },
    });
  }, [data]);

  return <canvas ref={chartRef} />;
}

export default BarChart;
