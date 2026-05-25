const { Sequelize } = require("sequelize");

const dialect = process.env.DB_DIALECT || "sqlite";
const isSqlite = dialect === "sqlite";

const sequelize = isSqlite
  ? new Sequelize({
      dialect: "sqlite",
      storage: process.env.DB_STORAGE || "./database.sqlite",
      logging: false,
    })
  : new Sequelize(process.env.DATABASE_URL, {
      dialect,
      logging: false,
      dialectOptions:
        dialect === "postgres"
          ? {
              ssl:
                process.env.DB_SSL === "true"
                  ? { require: true, rejectUnauthorized: false }
                  : false,
            }
          : {},
    });

module.exports = sequelize;
