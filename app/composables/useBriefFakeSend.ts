// Local dev only: with `?fake-send` in the URL, Send and Resend pretend to succeed as quickly as a fast connection
// would, and Check your inbox stops asking whether the link was clicked, so the whole send can be watched without an
// email going out
export function useBriefFakeSend() {
  const on = import.meta.dev && useRoute().query['fake-send'] !== undefined
  const fake = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 200))
  return { on, fake }
}
