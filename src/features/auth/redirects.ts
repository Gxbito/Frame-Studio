const SAFE_REDIRECT_ORIGIN = "https://frame-studio.invalid";

export function getSafeRedirectPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/")) {
    return "/";
  }

  try {
    const destination = new URL(value, SAFE_REDIRECT_ORIGIN);

    if (
      destination.origin !== SAFE_REDIRECT_ORIGIN ||
      destination.pathname === "/login" ||
      destination.pathname.startsWith("/login/")
    ) {
      return "/";
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}
