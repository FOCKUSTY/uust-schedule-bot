import type { pairsBitsSettings } from "@/telegram/utils";

type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

type Bits = typeof pairsBitsSettings;

export type SettingsView = keyof Bits["available"];

export type BasePairsFormatSettingsKeys<View extends SettingsView> =
  keyof Bits["available"][View];

export type BasePairsFormatSettings<View extends SettingsView> = Prettify<{
  [Key in BasePairsFormatSettingsKeys<View>]: boolean;
}>;

export type PairsFormatSettings = {
  day: BasePairsFormatSettings<"day">;
  week: BasePairsFormatSettings<"week">;
};
