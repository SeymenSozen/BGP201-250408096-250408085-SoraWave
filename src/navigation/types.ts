export type Route =
  | { name: 'event'; eventId: string; justCreated?: boolean }
  | { name: 'post'; postId: string }
  | { name: 'band'; bandId: string }
  | { name: 'manageBand'; bandId: string }
  | { name: 'createBand' }
  | { name: 'joinBand' }
  | { name: 'createEvent'; bandId?: string }
  | { name: 'createPost'; bandId?: string; eventId?: string }
  | { name: 'addSample'; bandId: string }
  | { name: 'editMusician' };

export interface Nav {
  push: (route: Route) => void;
  /** Üstteki ekranı yenisiyle değiştirir (form → sonuç geçişi). */
  replace: (route: Route) => void;
  pop: () => void;
}
