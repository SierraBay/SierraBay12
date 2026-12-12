const NTOS_ICON_MAP: Record<string, string> = {
  alert: 'exclamation-triangle',
  'arrow-4-diag': 'arrows-alt',
  'arrowthickstop-1-s': 'download',
  'battery-3': 'battery-three-quarters',
  bullet: 'bullseye',
  cart: 'shopping-cart',
  clipboard: 'clipboard',
  clock: 'clock',
  comment: 'comments',
  eject: 'satellite-dish',
  flag: 'flag',
  'folder-collapsed': 'folder',
  gear: 'cog',
  heart: 'heartbeat',
  home: 'home',
  image: 'newspaper',
  key: 'key',
  locked: 'lock',
  'mail-closed': 'envelope',
  'mail-open': 'envelope-open',
  money: 'coins',
  newwin: 'window-restore',
  note: 'book',
  notice: 'radiation',
  person: 'user',
  power: 'power-off',
  'radio-on': 'shield-alt',
  script: 'gamepad',
  search: 'video',
  shuffle: 'random',
  star: 'star',
  'transferthick-e-w': 'exchange-alt',
  'triangle-2-e-w': 'exchange-alt',
  unlocked: 'unlock',
  wrench: 'wrench',
  zoomin: 'search',
};

/**
 * Maps legacy NanoUI / jQuery UI `program_menu_icon` names to FontAwesome 6
 * icon identifiers available in TGUI.
 */
export function mapNtosProgramIcon(nanoIcon?: string | null): string {
  if (!nanoIcon) {
    return 'window-restore';
  }
  return NTOS_ICON_MAP[nanoIcon] || 'window-restore';
}
