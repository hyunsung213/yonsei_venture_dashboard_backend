const sequelize = require("../config/database");
const Team = require("./team");
const ExpenseDetail = require("./expenseDetail");

Team.hasMany(ExpenseDetail, {
  foreignKey: "team_id",
  as: "expenses",
  onDelete: "CASCADE",
});
ExpenseDetail.belongsTo(Team, {
  foreignKey: "team_id",
  as: "team",
});

const syncDatabase = async () => {
  await sequelize.authenticate();
  await sequelize.sync({ alter: process.env.DB_SYNC_ALTER === "true" });
};

module.exports = {
  sequelize,
  Team,
  ExpenseDetail,
  syncDatabase,
};
