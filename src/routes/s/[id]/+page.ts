import { error } from "@sveltejs/kit";
import { ApiError, getPublicShare } from "#lib/data.ts";

export async function load({ params, url }) {
  try {
    const share = await getPublicShare(
      params.id,
      url.searchParams.get("path") ?? "/",
    );
    return share;
  } catch (e) {
    if (!(e instanceof ApiError)) {
      throw e;
    }
    error(e.status || 503, e.status === 404 ? "Not Found" : e.message);
  }
}
