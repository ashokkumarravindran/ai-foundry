export default {
  "version": "2.12.1",
  "license": "MIT",
  "exports": {
    ".": {
      "types": "./index.d.ts",
      "default": "./index.js"
    },
    "./web-components/*": {
      "types": "./dist/web-components/*/index.d.ts",
      "default": "./dist/web-components/*/index.js"
    },
    "./react": {
      "types": "./dist/react/index.d.ts",
      "default": "./dist/react/index.js"
    },
    "./*": "./*"
  },
  "tokens": [
    {
      "name": "$theme-color-primary-family",
      "value": "blue",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-lightest",
      "value": "blue-5v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-lighter",
      "value": "blue-10v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-light",
      "value": "blue-20v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary",
      "value": "blue-50v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-vivid",
      "value": "blue-warm-60v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-dark",
      "value": "blue-60v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-darker",
      "value": "blue-70v",
      "source": "src/sass/_uswds-theme.scss"
    },
    {
      "name": "$theme-color-primary-darkest",
      "value": "blue-80v",
      "source": "src/sass/_uswds-theme.scss"
    }
  ],
  "components": [
    {
      "name": "GroveDivider",
      "import": "@newjersey/njwds/web-components/grove-divider",
      "selector": "grove-divider",
      "variants": [],
      "props": [],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    },
    {
      "name": "Button",
      "import": "@newjersey/njwds/dist/css/styles.css",
      "selector": ".usa-button",
      "variants": [
        "usa-button--outline",
        "usa-button--secondary"
      ],
      "props": [
        "native button type",
        "disabled"
      ],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    },
    {
      "name": "Card",
      "import": "@newjersey/njwds/dist/css/styles.css",
      "selector": ".usa-card",
      "variants": [
        "usa-card--flag"
      ],
      "props": [],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    },
    {
      "name": "Select",
      "import": "@newjersey/njwds/dist/css/styles.css",
      "selector": ".usa-select",
      "variants": [],
      "props": [
        "native value",
        "required",
        "name"
      ],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    },
    {
      "name": "Alert",
      "import": "@newjersey/njwds/dist/css/styles.css",
      "selector": ".usa-alert",
      "variants": [
        "usa-alert--info",
        "usa-alert--warning",
        "usa-alert--success"
      ],
      "props": [],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    },
    {
      "name": "Form label",
      "import": "@newjersey/njwds/dist/css/styles.css",
      "selector": ".usa-label",
      "variants": [],
      "props": [
        "native for"
      ],
      "version": "2.12.1",
      "figma": null,
      "source": "https://github.com/newjersey/njwds"
    }
  ],
  "sources": {
    "https://storybook.grove.nj.gov": {
      "status": "Unavailable at build (HTTP 403)",
      "detail": "Direct Storybook index blocked in the build environment. Repository and installed package are the fallback."
    },
    "https://grove.nj.gov": {
      "status": "Unavailable at build (HTTP 403)",
      "detail": "Guidelines site blocked in the build environment; component evidence comes from the package."
    },
    "https://github.com/newjersey/njwds": {
      "status": "Verified public repository",
      "detail": "Official Grove source documents npm installation, styles and web-component exports."
    },
    "@newjersey/njwds": {
      "status": "Verified installed package",
      "detail": "npm 2.12.1 · MIT · verified distribution CSS and native divider export."
    }
  }
};
