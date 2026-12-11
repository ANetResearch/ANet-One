import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const manifestSchema = z
  .object({
    resources: z.array(z.object({ file: z.string().regex(/^[a-z0-9][a-z0-9.-]*\.js$/) })).min(1),
  })
  .refine(
    ({ resources }) => new Set(resources.map((item) => item.file)).size === resources.length,
    "Duplicate bundled resource",
  );

/** 每个 partition 共用一份只读清单；Gen UI 只能加载清单里的打包文件。 */
export function createGenUiVendorResources(
  aliasDir: string,
  readAsset: (path: string) => Promise<Uint8Array> = readFile,
) {
  let pending: Promise<z.infer<typeof manifestSchema>["resources"]> | undefined;
  const read = () =>
    (pending ??= readAsset(join(aliasDir, "vendor/manifest.json")).then(
      (bytes) => manifestSchema.parse(JSON.parse(new TextDecoder().decode(bytes))).resources,
    ));
  return {
    hasFile: async (file: string) => (await read()).some((item) => item.file === file),
  };
}
