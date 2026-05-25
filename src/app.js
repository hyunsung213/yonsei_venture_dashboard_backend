const express = require("express");
const routes = require("./routes");
const { errorHandler } = require("./middlewares/errorHandler");

const app = express();

const ALLOWED_LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1):(3\d{3})$/;

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_LOCAL_ORIGIN_REGEX.test(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Credentials", "true");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

app.use(express.json());
app.use("/api", routes);
app.use(errorHandler);

module.exports = app;
