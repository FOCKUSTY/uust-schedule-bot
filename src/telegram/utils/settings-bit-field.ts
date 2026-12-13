import { BitBuilder } from "fbit-field";

export const pairsBitsSettings = BitBuilder.fromConfig({
  day: {
    include: [
      "displayLections",
      "displayPractice",
      "displayLaboratories",
      "displayAnotherSubgroup",
    ],
    exclude: ["shorten"],
  },
  week: {
    include: [
      "displayLections",
      "displayPractice",
      "displayLaboratories",
      "displayAnotherSubgroup",
    ],
    exclude: ["shorten"],
  },
});

export const pairsSettingsPermissions =
  BitBuilder.resolveConfig(pairsBitsSettings);
