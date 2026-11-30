// Единая точка для событий. Подключите сюда GameAnalytics, Firebase или AppMetrica —
// остальной код менять не придётся.

type Props = Record<string, string | number | boolean>;

export function track(event: string, props: Props = {}): void {
  if (import.meta.env.DEV) console.debug('[analytics]', event, props);
  // TODO: GameAnalytics.addDesignEvent(event, props) / FirebaseAnalytics.logEvent({ name: event, params: props })
}
