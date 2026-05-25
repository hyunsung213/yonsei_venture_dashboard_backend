require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Team, sequelize, syncDatabase } = require("../src/models");
const { SEASONS } = require("../src/constants/enums");
const { TEAM_CLASSIFICATION_TO_TYPE } = require("../src/constants/teamClassificationMap");
const { getDefaultBudget } = require("../src/services/budgetService");

const inputPath = process.argv[2] || path.join(__dirname, "..", "data", "team-members.json");
const season = process.argv[3] || SEASONS.FIRST_HALF;

const run = async () => {
  await syncDatabase();

  const json = fs.readFileSync(inputPath, "utf-8");
  const rows = JSON.parse(json);

  if (!Array.isArray(rows)) {
    throw new Error("Input JSON must be an array");
  }

  const tx = await sequelize.transaction();
  try {
    const teamCache = new Map();
    let importedTeams = 0;

    for (const row of rows) {
      const classification = row["팀분류"];
      const teamName = row["팀명"];

      if (!classification || !teamName) {
        throw new Error("Each row must include 팀분류, 팀명");
      }

      const teamType = TEAM_CLASSIFICATION_TO_TYPE[classification];
      if (!teamType) {
        throw new Error(`Unsupported 팀분류: ${classification}`);
      }

      const key = `${classification}::${teamName}`;
      if (teamCache.has(key)) continue;

      const defaults = getDefaultBudget(teamType, season);
      const [foundOrCreated, created] = await Team.findOrCreate({
        where: { team_name: teamName, team_type: teamType },
        defaults: {
          team_name: teamName,
          team_type: teamType,
          season,
          support_fund: defaults.supportFund,
          talent_scholarship: defaults.talentScholarship,
        },
        transaction: tx,
      });

      if (!created) {
        foundOrCreated.season = season;
        foundOrCreated.support_fund = defaults.supportFund;
        foundOrCreated.talent_scholarship = defaults.talentScholarship;
        await foundOrCreated.save({ transaction: tx });
      } else {
        importedTeams += 1;
      }

      teamCache.set(key, foundOrCreated.id);
    }

    await tx.commit();
    console.log(
      JSON.stringify(
        {
          ok: true,
          season_applied: season,
          touched_team_count: teamCache.size,
          imported_team_count: importedTeams,
        },
        null,
        2
      )
    );
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    await sequelize.close();
  }
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
