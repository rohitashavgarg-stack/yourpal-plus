import { router } from 'expo-router';

// Go back one screen. When there is nothing to go back to (the page was reloaded, or opened from a link), go to a screen
// that always exists, so a Close or Back button never ends in an error.
export function goBack(fallback: string = '/dashboard') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}
