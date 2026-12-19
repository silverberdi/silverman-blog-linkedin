/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--am-color-canvas) / <alpha-value>)",
        surface: "rgb(var(--am-color-surface) / <alpha-value>)",
        "surface-raised": "rgb(var(--am-color-surface-raised) / <alpha-value>)",
        "surface-elevated": "rgb(var(--am-color-surface-elevated) / <alpha-value>)",
        border: "rgb(var(--am-color-border) / <alpha-value>)",
        "border-strong": "rgb(var(--am-color-border-strong) / <alpha-value>)",
        ink: "rgb(var(--am-color-ink) / <alpha-value>)",
        muted: "rgb(var(--am-color-muted) / <alpha-value>)",
        quiet: "rgb(var(--am-color-quiet) / <alpha-value>)",
        accent: {
          DEFAULT: "rgb(var(--am-color-accent) / <alpha-value>)",
          ink: "rgb(var(--am-color-accent-ink) / <alpha-value>)",
          soft: "rgb(var(--am-color-accent-soft) / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(var(--am-color-success) / <alpha-value>)",
          soft: "rgb(var(--am-color-success-soft) / <alpha-value>)",
          ink: "rgb(var(--am-color-success-ink) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "rgb(var(--am-color-warning) / <alpha-value>)",
          soft: "rgb(var(--am-color-warning-soft) / <alpha-value>)",
          ink: "rgb(var(--am-color-warning-ink) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--am-color-danger) / <alpha-value>)",
          soft: "rgb(var(--am-color-danger-soft) / <alpha-value>)",
          ink: "rgb(var(--am-color-danger-ink) / <alpha-value>)",
        },
        channel: {
          blog: "rgb(var(--am-channel-blog) / <alpha-value>)",
          linkedin: "rgb(var(--am-channel-linkedin) / <alpha-value>)",
          x: "rgb(var(--am-channel-x) / <alpha-value>)",
        },
      },
      borderRadius: {
        control: "var(--am-radius-control)",
        panel: "var(--am-radius-panel)",
      },
      boxShadow: {
        panel: "var(--am-shadow-panel)",
        focus: "0 0 0 3px rgb(var(--am-color-accent) / 0.28)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "\"Segoe UI\"",
          "sans-serif",
        ],
      },
      minHeight: {
        touch: "var(--am-touch-target)",
      },
    },
  },
  plugins: [],
};
