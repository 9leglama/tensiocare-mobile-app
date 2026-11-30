// Reuses app.json as is. The only addition is for the web build: set WEB_BASE_URL when the exported
// site is hosted in a sub-folder (for example WEB_BASE_URL=/patient). Native builds are unaffected.
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE_URL;
  if (!baseUrl) return config;

  return {
    ...config,
    experiments: { ...config.experiments, baseUrl },
  };
};
