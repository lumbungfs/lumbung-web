import { error, redirect } from "@sveltejs/kit";
import { ApiError, listShares, listStorages } from "#lib/data.ts";

export async function load() {
  try {
    const [{ storages, version }, shares] = await Promise.all([
      listStorages(),
      listShares(),
    ]);
    // return { shares: await listShares() };
    return { storages, version, shares };
  } catch (e) {
    if (!(e instanceof ApiError)) {
      throw e;
    }
    if (e.status === 401) {
      redirect(307, "/login");
    }
    error(e.status || 503, e.message);
  }
}
