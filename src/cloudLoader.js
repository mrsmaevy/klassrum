/* global CLOUD_URL */
let loading;
export const loadCloud = () => {
  loading ??= import(new URL(CLOUD_URL, import.meta.url).href).catch((err) => {
    loading = undefined; // försök igen nästa gång
    throw err;
  });
  return loading;
};
