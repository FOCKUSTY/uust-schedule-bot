import {
  BasePairsFormatSettings,
  DaySchedule,
  GroupInformation,
  Pair,
  WeekSchedule,
} from "@/types";
import { StringBuilder } from "./string-builder";
import { DateCalculator } from "./date-calculator";
import {
  DEFAULT_PAIR_TIMES,
  MAX_PAIRS,
  SATURDAY,
  SATURDAY_PAIR_TIMES,
  WEEKDAY_NAMES,
  WEEKEND,
} from "@/constants";
import {
  shortenLessonType,
  shortenLocation,
  shortenTeacher,
} from "@/utils/text-formatter";
import { pluralize } from "@/utils";

const shouldDisplayPair = (
  pair: Pair,
  settings: BasePairsFormatSettings<any>,
  preferredSubgroup?: string | null,
) => {
  const type = pair.type || pair.title;
  const subgroup = pair.subgroup ? pair.subgroup[0] : null;

  if (!settings.displayLections && type.includes("(Лекция)")) return false;
  if (
    !settings.displayPractice &&
    (type.includes("Практика") || type.includes("Семинар"))
  )
    return false;
  if (!settings.displayLaboratories && type.includes("Лабораторная работа"))
    return false;

  if (!settings.displayAnotherSubgroup && subgroup && preferredSubgroup) {
    if (subgroup !== preferredSubgroup) return false;
  }

  return true;
};

export const toRussianDate = (date: Date) => {
  return date.toLocaleDateString("ru-RU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export const getNoDataText = ({
  weekNumber,
  dayNumber,
  group,
}: WeekendParameters) => {
  const builder = new StringBuilder();
  const date = new DateCalculator().getDateFromWeekNumberAndDayNumber(
    weekNumber,
    dayNumber,
  );

  builder
    .append(`${group.group} `)
    .appendLine(`🎩 на ${toRussianDate(date)}`)
    .appendLine(`(неделя ${weekNumber})`)
    .quote("⚠️ Не удалось получить расписание. Попробуйте позже.");

  return builder.toString();
};

export type WeekendParameters = {
  weekNumber: number;
  dayNumber: number;
  group: GroupInformation;
};

export const getWeekendText = ({
  weekNumber,
  dayNumber,
  group,
}: WeekendParameters) => {
  const builder = new StringBuilder();

  const date = new DateCalculator().getDateFromWeekNumberAndDayNumber(
    weekNumber,
    dayNumber,
  );
  builder
    .append(`${group.group} `)
    .appendLine(`🎩 на ${toRussianDate(date)}`)
    .appendLine(`Выходной день (неделя ${weekNumber})`)
    .quote("💕 Пар нет");

  return builder.toString();
};

export type DayParameters = WeekendParameters & {
  day: DaySchedule;
  preferredSubgroup?: string | null;
  settings: BasePairsFormatSettings<"day">;
};

const formatPair = (pair: Pair, shorten: boolean): string => {
  const title = shorten ? shortenLessonType(pair.title) : pair.title;
  const tName = pair.teacher.name
    ? shorten
      ? shortenTeacher(pair.teacher.name)
      : pair.teacher.name
    : "";
  const location =
    pair.location === "Уточняется"
      ? "Уточняется"
      : shorten
        ? shortenLocation(pair.location)
        : pair.location;

  const subgroup = pair.subgroup ? `${pair.subgroup} ` : "";

  return new StringBuilder()
    .bold(`${subgroup}${title}`)
    .newLine()
    .append(`• ${tName || "Преподаватель не указан"}`)
    .newLine()
    .append(`• ${location || "Место не указано"}`)
    .toString();
};

const sortPairsBySubgroup = (
  pairs: Pair[],
  preferredSubgroup?: string | null,
): Pair[] => {
  const prefNum = parseInt(preferredSubgroup || "0", 10);

  return [...pairs].sort((a, b) => {
    const aNum = parseInt(a.subgroup || "0", 10);
    const bNum = parseInt(b.subgroup || "0", 10);

    if (aNum === prefNum && bNum !== prefNum) return -1;
    if (bNum === prefNum && aNum !== prefNum) return 1;
    return aNum - bNum;
  });
};

export const getDayText = ({
  day,
  dayNumber,
  weekNumber,
  group,
  preferredSubgroup,
  settings,
}: DayParameters) => {
  const date = new DateCalculator().getDateFromWeekNumberAndDayNumber(
    weekNumber,
    dayNumber,
  );

  const filteredDay: DaySchedule = {};
  for (const [num, pairs] of Object.entries(day)) {
    const validPairs = pairs.filter((p) =>
      shouldDisplayPair(p, settings, preferredSubgroup),
    );
    if (validPairs.length > 0) {
      filteredDay[Number(num)] = validPairs;
    }
  }

  const pairsKeys = Object.keys(day).map(Number).sort();
  const pairsCount = pairsKeys.length;
  if (pairsCount === 0) {
    return getWeekendText({ weekNumber, dayNumber, group });
  }

  const pairsCountString = `${pairsCount} ${pluralize(pairsCount, ["пара", "пары", "пар"])}`;
  const builder = new StringBuilder()
    .append(`${group.group} `)
    .append(`🎩 на ${toRussianDate(date)} (${pairsCountString}):`)
    .appendLine();

  const minPairNumber = Math.min(...pairsKeys);
  const maxPairNumber = Math.max(...pairsKeys);

  for (let number = minPairNumber; number <= maxPairNumber; number++) {
    const pairs: Pair[] | undefined = filteredDay[number];

    const time =
      dayNumber === SATURDAY
        ? SATURDAY_PAIR_TIMES[number]
        : DEFAULT_PAIR_TIMES[number];

    builder.append(`⏰ ${time} (${number} пара)`).appendLine();

    if (!pairs || pairs.length === 0) {
      builder.append(`<i>— Окно —</i>`).appendLine();
      continue;
    }

    const sortedPairs = sortPairsBySubgroup(pairs, preferredSubgroup);
    sortedPairs.forEach((pair) => {
      builder.quoteRaw(formatPair(pair, settings.shorten)).appendLine();
    });
  }

  return builder.toString();
};

export type WeekParameters = Omit<WeekendParameters, "dayNumber"> & {
  week: WeekSchedule;
  preferredSubgroup?: string | null;
  settings: BasePairsFormatSettings<"week">;
};

export const getWeekText = ({
  week,
  group,
  weekNumber,
  preferredSubgroup,
  settings,
}: WeekParameters) => {
  const builder = new StringBuilder();

  const calculator = new DateCalculator();
  const firstDate = calculator.getDateFromWeekNumberAndDayNumber(weekNumber, 1);
  const lastDate = calculator.getDateFromWeekNumberAndDayNumber(weekNumber, 6);

  builder
    .bold(
      `📆 Неделя ${weekNumber} (${toRussianDate(firstDate)} – ${toRussianDate(lastDate)})`,
    )
    .appendLine()
    .appendLine();

  const daysLength = Object.keys(WEEKDAY_NAMES).length;
  for (let dayNumber = 1; dayNumber <= daysLength; dayNumber++) {
    const day = week[dayNumber];
    if (!day || dayNumber === WEEKEND) {
      continue;
    }

    builder.appendRaw(
      getDayText({
        day,
        dayNumber,
        group,
        weekNumber,
        preferredSubgroup,
        settings,
      }),
    );

    if (dayNumber <= daysLength - 2) {
      builder.appendRawLine().appendRawLine();
    }
  }

  return builder.toString();
};
