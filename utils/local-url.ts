import Constants from "expo-constants";

// The local API returns localhost/127.0.0.1 URLs, which a phone can't reach: replace them with the dev machine's
// LAN IP from the Expo Metro bundler host. Outside of development there's no host URI and the URL stays as it is.
export function resolveLocalUrl(url: string): string {
  const lanIp = Constants.expoConfig?.hostUri?.split(":").shift();
  if (!lanIp) return url;
  return url.replace(/localhost|127\.0\.0\.1/g, lanIp);
}
