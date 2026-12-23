/** Chart.js animation: bars grow one after another. Off for people who ask for less motion. */
export const growBars = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  let shown = false;
  return {
    duration: 700,
    easing: "easeOutQuart",
    onComplete: () => { shown = true; },
    // Only on first show; hovering must react at once.
    delay: ({ type, mode, dataIndex, datasetIndex }) =>
      type === "data" && mode === "default" && !shown ? dataIndex * 35 + datasetIndex * 80 : 0,
  };
};
