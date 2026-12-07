// A local URL is intentional: there is no configured public bot or remote database.
export function eventLink(id: number) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = `page=details&event=${id}`;
  return url.href;
}
