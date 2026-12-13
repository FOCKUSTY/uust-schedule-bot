import type {
  BasePairsFormatSettingsKeys,
  CallbackHandlerModule,
  CallbackMatcher,
  Context,
  SettingsView,
} from "@/types";
import { UserService } from "../../database";
import { SettingsService } from "../../database/settings.service";
import { CALLBACK_DATA } from "../callback-data";
import {
  settingsMenuKeyboard,
  subgroupSettingsKeyboard,
  settingsViewKeyboard,
} from "../keyboards";
import { sendOrEditMessage } from "../utils";
import { CallbackRegister } from "./callback.register";

const CALLBACK = [
  CALLBACK_DATA.MENU_SETTINGS,
  CALLBACK_DATA.SETTINGS_SUBGROUPS,
  CALLBACK_DATA.SETTINGS_BACK_TO_MENU,
  CALLBACK_DATA.SETTINGS_BACK_TO_SETTINGS,
  CALLBACK_DATA.SETTINGS_DAY,
  CALLBACK_DATA.SETTINGS_WEEK,
] as string[];

export class SettingsHandler implements CallbackMatcher, CallbackHandlerModule {
  private readonly _user_service = new UserService();
  private readonly _settings_service = new SettingsService();

  public constructor(private readonly registry: CallbackRegister) {}

  public execute() {
    this.registry.matcher(this);
  }

  public verify(data: string): boolean {
    return (
      CALLBACK.includes(data) ||
      data.startsWith(CALLBACK_DATA.SETTINGS_SUBGROUP_SELECT) ||
      data.startsWith(CALLBACK_DATA.SETTINGS_TOGGLE)
    );
  }

  public async handle(ctx: Context) {
    const data = ctx.callbackQuery?.data;
    if (!data) return;
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    if (
      data === CALLBACK_DATA.MENU_SETTINGS ||
      data === CALLBACK_DATA.SETTINGS_BACK_TO_SETTINGS
    ) {
      await ctx.answerCallbackQuery();
      return sendOrEditMessage(ctx, "⚙️ <b>Настройки</b>\n\nВыберите раздел:", {
        keyboard: settingsMenuKeyboard(),
      });
    }

    if (
      data === CALLBACK_DATA.SETTINGS_DAY ||
      data === CALLBACK_DATA.SETTINGS_WEEK
    ) {
      const view = data === CALLBACK_DATA.SETTINGS_DAY ? "day" : "week";
      const user = await this._user_service.findOrCreate(telegramId);

      const bitSettings = view === "day" ? user.daySettings : user.weekSettings;
      const parsed = SettingsService.parseBitInt(bitSettings, view);

      await ctx.answerCallbackQuery();
      return sendOrEditMessage(
        ctx,
        `⚙️ <b>Настройки (${view === "day" ? "День" : "Неделя"})</b>\n\nНажмите на кнопку, чтобы переключить отображение:`,
        {
          keyboard: settingsViewKeyboard(view, parsed),
        },
      );
    }

    if (data.startsWith(CALLBACK_DATA.SETTINGS_TOGGLE)) {
      const [, , view, key] = data.split(":");

      if ((view === "day" || view === "week") && key) {
        const user = await this._user_service.findOrCreate(telegramId);

        const bitSettings =
          view === "day" ? user.daySettings : user.weekSettings;
        const parsed = SettingsService.parseBitInt(bitSettings, view);
        (parsed as any)[key] = !(parsed as any)[key];

        const newBitSettings = SettingsService.parseBaseSettings(parsed, view);
        await this._settings_service.update(telegramId, view, newBitSettings);

        await ctx.answerCallbackQuery(`Настройка изменена`);
        return sendOrEditMessage(
          ctx,
          `⚙️ <b>Настройки (${view === "day" ? "День" : "Неделя"})</b>\n\nНажмите на кнопку, чтобы переключить отображение:`,
          {
            keyboard: settingsViewKeyboard(view, parsed),
          },
        );
      }
    }

    if (data === CALLBACK_DATA.SETTINGS_SUBGROUPS) {
      const configs = await this._user_service.getActiveConfigs(telegramId);
      if (configs.length === 0) {
        await ctx.answerCallbackQuery("У вас нет активных групп");
        return;
      }
      await ctx.answerCallbackQuery();
      return sendOrEditMessage(
        ctx,
        "⚙️ <b>Настройки подгрупп</b>\n\nВыберите вашу подгруппу для каждой группы (она будет отображаться первой в расписании):",
        { keyboard: subgroupSettingsKeyboard(configs) },
      );
    }

    if (data.startsWith(CALLBACK_DATA.SETTINGS_SUBGROUP_SELECT)) {
      const parts = data.split(":");
      const configId = parseInt(parts[2]);
      const subgroupValue = parts[3];
      const subgroup = subgroupValue === "none" ? null : subgroupValue;

      try {
        await this._user_service.setConfigSubgroup(
          telegramId,
          configId,
          subgroup,
        );
        await ctx.answerCallbackQuery("✅ Настройка сохранена");

        const configs = await this._user_service.getActiveConfigs(telegramId);
        return sendOrEditMessage(
          ctx,
          "⚙️ <b>Настройки подгрупп</b>\n\nВыберите вашу подгруппу для каждой группы:",
          { keyboard: subgroupSettingsKeyboard(configs) },
        );
      } catch {
        await ctx.answerCallbackQuery("❌ Ошибка при сохранении");
      }
    }
  }
}
