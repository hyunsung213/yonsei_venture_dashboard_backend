const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const { TEAM_TYPES, SEASONS } = require("../constants/enums");

const Team = sequelize.define(
  "Team",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    team_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    support_fund: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    talent_scholarship: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    team_type: {
      type: DataTypes.ENUM(...Object.values(TEAM_TYPES)),
      allowNull: false,
    },
    season: {
      type: DataTypes.ENUM(...Object.values(SEASONS)),
      allowNull: false,
      defaultValue: SEASONS.FIRST_HALF,
    },
  },
  {
    tableName: "teams",
    underscored: true,
  }
);

module.exports = Team;
