import type { HandleClientError } from '@sveltejs/kit/hooks';

/** Bugs land here. API failures arrive as kind "app" and keep their own message. */
export const handleError: HandleClientError = (caught) => {
  if (caught.kind === 'app') return;
  console.error(caught.error);
  return { message: caught.kind === 'framework' ? 'This page does not exist' : 'This is a bug in the app. Your files are fine' };
};
