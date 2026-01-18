module.exports = {
  apps: [
    {
      name: "pfans-client",
      script: "npm",
      args: "run client:dev",
      env: {
        NODE_ENV: "development",
      },
    },
    {
      name: "pfans-server",
      script: "npm",
      args: "run server:dev",
      env: {
        NODE_ENV: "development",
      },
    },
  ],
};
