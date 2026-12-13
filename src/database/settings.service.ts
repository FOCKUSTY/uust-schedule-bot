import type { BasePairsFormatSettings, SettingsView } from "@/types";

import { pairsBitsSettings, pairsSettingsPermissions } from "@/telegram/utils";
import { Prisma } from "./prisma";
import { UserService } from "./user.service";
import { BitField } from "fbit-field";

type TelegramId = number | string;

export class SettingsService {
  public static readonly bits = pairsBitsSettings;
  public static readonly permissions = pairsSettingsPermissions;

  public static parseBitInt<View extends SettingsView>(
    settings: bigint,
    view: View,
  ): BasePairsFormatSettings<View> {
    const field = new BitField(settings);
    const available = pairsBitsSettings.available[view];

    return Object.fromEntries(
      Object.entries(available).map(([name, bit]) => [
        name,
        field.has(bit as bigint),
      ]),
    ) as BasePairsFormatSettings<View>;
  }

  public static parseBaseSettings<View extends SettingsView>(
    settings: BasePairsFormatSettings<View>,
    view: View,
  ) {
    let result = 0n;
    const available = pairsBitsSettings.available[view];

    for (const [name, bit] of Object.entries(available)) {
      type Name = keyof BasePairsFormatSettings<View>;
      if (settings[name as Name]) {
        result |= bit as bigint;
      }
    }

    return result;
  }

  public constructor(
    public readonly prisma: Prisma = new Prisma(),
    private readonly user: UserService = new UserService(),
  ) {}

  public async update(
    telegramId: TelegramId,
    view: SettingsView,
    settings: bigint,
  ) {
    const user = await this.user.findOrCreate(telegramId);

    const data =
      view === "day" ? { daySettings: settings } : { weekSettings: settings };

    return this.prisma.user.update({
      where: { id: user.id },
      data,
    });
  }
}
