const chartColors = {
  Node: "#367a6e",
  React: "#e78351",
  "jQuery": "#7395d4",
  "Next.js": "#ae9bcb",
  PostgreSQL: "#cbf27a",
  MySQL: "#e78351",
  SQLite: "#7395d4",
  Redis: "#d9996d",
  MongoDB: "#ae9bcb",
};

const chartData = {
  web: {
    id: "web-chart",
    legendId: "web-legend",
    max: 60,
    dark: false,
    series: [
      { name: "Node.js", color: chartColors.Node, values: [51.4, 33.9, 47.1, 42.7, 40.8, 48.7, 46.4] },
      { name: "React", color: chartColors.React, values: [35.9, 40.1, 42.6, 40.6, 39.5, 44.7, 41.5] },
      { name: "jQuery", color: chartColors["jQuery"], values: [43.3, 34.4, 28.6, 22.0, 21.4, 23.4, 19.7] },
      { name: "Next.js", color: chartColors["Next.js"], values: [null, 11.5, 9.0, 16.7, 17.9, 20.8, 20.6] },
    ],
  },
  databases: {
    id: "database-chart",
    legendId: "database-legend",
    max: 70,
    dark: true,
    series: [
      { name: "PostgreSQL", color: chartColors.PostgreSQL, values: [36.1, 40.4, 43.6, 45.6, 48.7, 55.6, 57.9] },
      { name: "MySQL", color: chartColors.MySQL, values: [55.6, 50.2, 46.9, 41.1, 40.3, 40.5, 35.1] },
      { name: "SQLite", color: chartColors.SQLite, values: [31.2, 32.2, 32.0, 30.9, 33.1, 37.5, 42.1] },
      { name: "Redis", color: chartColors.Redis, values: [18.3, 20.7, 22.1, 20.4, 20.0, 28.0, 28.3] },
      { name: "MongoDB", color: chartColors.MongoDB, values: [26.4, 27.7, 28.3, 25.5, 24.8, 24.0, 19.0] },
    ],
  },
};

const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
const tooltip = document.createElement("div");
tooltip.className = "chart-tooltip";
tooltip.setAttribute("role", "status");
document.body.append(tooltip);

function svgElement(name, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function drawChart(config) {
  const svg = document.getElementById(config.id);
  const legend = document.getElementById(config.legendId);
  if (!svg || !legend) return;

  const width = 760;
  const height = 300;
  const margin = { top: 18, right: 20, bottom: 39, left: 44 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const x = (index) => margin.left + (index / (years.length - 1)) * plotWidth;
  const y = (value) => margin.top + (1 - value / config.max) * plotHeight;
  const tick = config.max === 70 ? 10 : 10;

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.replaceChildren();

  for (let value = 0; value <= config.max; value += tick) {
    const lineY = y(value);
    svg.append(svgElement("line", {
      x1: margin.left,
      x2: width - margin.right,
      y1: lineY,
      y2: lineY,
      class: "chart-grid",
    }));
    const label = svgElement("text", {
      x: margin.left - 10,
      y: lineY + 3,
      "text-anchor": "end",
      class: "chart-axis-text",
    });
    label.textContent = `${value}%`;
    svg.append(label);
  }

  years.forEach((year, index) => {
    const label = svgElement("text", {
      x: x(index),
      y: height - 12,
      "text-anchor": "middle",
      class: "chart-axis-text",
    });
    label.textContent = year;
    svg.append(label);
  });

  const enabled = new Set(config.series.map((series) => series.name));
  const renderSeries = () => {
    svg.querySelectorAll(".chart-series").forEach((group) => group.remove());
    for (const series of config.series) {
      if (!enabled.has(series.name)) continue;
      const group = svgElement("g", { class: "chart-series" });
      let segment = [];

      const flushSegment = () => {
        if (segment.length > 1) {
          const path = svgElement("path", {
            d: segment.map(([pointX, pointY], index) => `${index ? "L" : "M"} ${pointX} ${pointY}`).join(" "),
            stroke: series.color,
            class: "chart-series-line",
          });
          group.append(path);
        }
        segment = [];
      };

      series.values.forEach((value, index) => {
        if (value === null) {
          flushSegment();
          return;
        }
        const pointX = x(index);
        const pointY = y(value);
        segment.push([pointX, pointY]);
        const circle = svgElement("circle", {
          cx: pointX,
          cy: pointY,
          r: 4.5,
          fill: series.color,
          class: "chart-point",
          tabindex: "0",
          role: "img",
          "aria-label": `${series.name}, ${years[index]}: ${value}%`,
        });
        circle.addEventListener("mouseenter", (event) => showTooltip(event, `${series.name} · ${years[index]} · ${value}%`));
        circle.addEventListener("mousemove", positionTooltip);
        circle.addEventListener("mouseleave", hideTooltip);
        circle.addEventListener("focus", (event) => showTooltip(event, `${series.name} · ${years[index]} · ${value}%`));
        circle.addEventListener("blur", hideTooltip);
        group.append(circle);
      });
      flushSegment();
      svg.append(group);
    }
  };

  legend.replaceChildren();
  for (const series of config.series) {
    const button = document.createElement("button");
    button.className = "legend-button";
    button.type = "button";
    button.setAttribute("aria-pressed", "true");
    button.innerHTML = `<span class="legend-swatch" style="--swatch:${series.color}"></span><span>${series.name}</span>`;
    button.addEventListener("click", () => {
      if (enabled.has(series.name)) {
        enabled.delete(series.name);
        button.setAttribute("aria-pressed", "false");
      } else {
        enabled.add(series.name);
        button.setAttribute("aria-pressed", "true");
      }
      renderSeries();
    });
    legend.append(button);
  }
  renderSeries();
}

function positionTooltip(event) {
  const { clientX, clientY } = event;
  tooltip.style.left = `${clientX + 12}px`;
  tooltip.style.top = `${clientY - 30}px`;
}

function showTooltip(event, text) {
  tooltip.textContent = text;
  tooltip.classList.add("is-visible");
  if (event.clientX || event.clientY) {
    positionTooltip(event);
  } else {
    const rect = event.currentTarget.getBoundingClientRect();
    tooltip.style.left = `${rect.left + rect.width / 2}px`;
    tooltip.style.top = `${rect.top - 30}px`;
  }
}

function hideTooltip() {
  tooltip.classList.remove("is-visible");
}

drawChart(chartData.web);
drawChart(chartData.databases);
