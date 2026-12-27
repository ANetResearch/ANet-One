/** 标书评审的本地存储：每个样本、项目一个 JSON 文件，写入先落临时文件再改名。 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ID = /^[a-z0-9-]{8,64}$/u;

export function createJsonStore(root: string) {
  const fileOf = (kind: string, id: string) => {
    // id 来自界面，进入路径之前必须是本模块生成的形状。
    if (!ID.test(id)) throw new Error("Invalid id");
    return join(root, kind, `${id}.json`);
  };
  async function write(path: string, value: unknown): Promise<void> {
    await mkdir(join(path, ".."), { recursive: true, mode: 0o700 });
    const temporary = `${path}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(value), { mode: 0o600 });
    await rename(temporary, path);
  }
  async function read<T>(path: string): Promise<T | null> {
    try {
      return JSON.parse(await readFile(path, "utf8")) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  return {
    newId: () => randomUUID(),
    readFile: <T>(name: string) => read<T>(join(root, `${name}.json`)),
    writeFile: (name: string, value: unknown) => write(join(root, `${name}.json`), value),
    get: <T>(kind: string, id: string) => read<T>(fileOf(kind, id)),
    put: (kind: string, id: string, value: unknown) => write(fileOf(kind, id), value),
    remove: (kind: string, id: string) => rm(fileOf(kind, id), { force: true }),
    async list<T>(kind: string): Promise<T[]> {
      let names: string[];
      try {
        names = await readdir(join(root, kind));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw error;
      }
      const values = await Promise.all(
        names.filter((n) => n.endsWith(".json")).map((n) => read<T>(join(root, kind, n))),
      );
      return values.filter((value): value is Awaited<T> & NonNullable<T> => value !== null);
    },
  };
}

export type JsonStore = ReturnType<typeof createJsonStore>;
