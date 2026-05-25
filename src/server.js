require("dotenv").config();
const app = require("./app");
const { syncDatabase } = require("./models");

const PORT = process.env.PORT || 5000;

const bootstrap = async () => {
  await syncDatabase();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

bootstrap().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
