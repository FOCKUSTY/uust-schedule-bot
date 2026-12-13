import { writeFile } from "fs/promises";
import { IsuGroupsProvider } from "../src/classes";
import path from "path";

(async () => {
  try {
    console.log("Начинаем загрузку всех групп из ИСУ...");

    const groupsProvider = new IsuGroupsProvider();
    const groups = await groupsProvider.getAllGroups();
    const data = groups.map((g) => ({
      id: g.id,
      name: g.name,
    }));

    const filePath = path.resolve(__dirname, "../data/groups.json");
    await writeFile(filePath, JSON.stringify(data, null, 0), "utf-8");

    console.log(`✅ Успешно сохранено ${data.length} групп в ${filePath}`);
    process.exit(0);
  } catch (error) {
    console.error("❌ Ошибка при генерации:", error);
    process.exit(1);
  }
})();
