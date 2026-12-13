import { Context } from "@/types";
import { mainMenuKeyboard } from "../keyboards";
import { sendOrEditMessage } from "../utils";

export const menu = (ctx: Context) => {
  return sendOrEditMessage(ctx, "Главное меню", {
    keyboard: mainMenuKeyboard(),
  });
};
