const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const { FUNDING_PURPOSES, FUND_TYPES } = require("../constants/enums");

const ExpenseDetail = sequelize.define(
  "ExpenseDetail",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    team_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    item_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    purpose: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    funding_purpose: {
      type: DataTypes.ENUM(...Object.values(FUNDING_PURPOSES)),
      allowNull: false,
    },
    fund_type: {
      type: DataTypes.ENUM(...Object.values(FUND_TYPES)),
      allowNull: false,
      defaultValue: FUND_TYPES.SUPPORT_FUND,
    },
    specification: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    unit_price: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
      },
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    executed_at: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
  },
  {
    tableName: "expense_details",
    underscored: true,
  }
);

module.exports = ExpenseDetail;
