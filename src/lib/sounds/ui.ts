import type { PlayOptions, Sound } from './engine';
import {
  closeSound,
  collapseSound,
  copySound,
  deleteSound,
  dropSound,
  errorSound,
  expandSound,
  heartSound,
  navigateSound,
  openSound,
  popSound,
  pressSound,
  receiveSound,
  refreshSound,
  revealSound,
  selectSound,
  sendSound,
  snapSound,
  successSound,
  swipeSound,
  tapSound,
  tickSound,
  toggleOffSound,
  toggleOnSound,
  trashSound,
  warningSound,
} from './index';

/** Safely triggers any synthesized beUI sound without throwing if audio is blocked. */
export function playSound(sound: Sound | undefined, options?: PlayOptions) {
  try {
    sound?.play(options);
  } catch {
    // Ignore Web Audio restriction errors cleanly
  }
}

/** Semantic sound cues mapped consistently across Ref.Design interactions. */
export const uiSounds = {
  tap: (volume = 0.5) => playSound(tapSound, { volume }),
  press: (volume = 0.55) => playSound(pressSound, { volume }),
  navigate: (volume = 0.5) => playSound(navigateSound, { volume }),
  select: (volume = 0.5) => playSound(selectSound, { volume }),
  tick: (volume = 0.4) => playSound(tickSound, { volume }),
  snap: (volume = 0.52) => playSound(snapSound, { volume }),
  swipe: (volume = 0.35) => playSound(swipeSound, { volume }),
  toggleOn: (volume = 0.55) => playSound(toggleOnSound, { volume }),
  toggleOff: (volume = 0.5) => playSound(toggleOffSound, { volume }),
  expand: (volume = 0.5) => playSound(expandSound, { volume }),
  collapse: (volume = 0.45) => playSound(collapseSound, { volume }),
  open: (volume = 0.55) => playSound(openSound, { volume }),
  reveal: (volume = 0.58) => playSound(revealSound, { volume }),
  close: (volume = 0.5) => playSound(closeSound, { volume }),
  refresh: (volume = 0.55) => playSound(refreshSound, { volume }),
  receive: (volume = 0.48) => playSound(receiveSound, { volume }),
  drop: (volume = 0.55) => playSound(dropSound, { volume }),
  send: (volume = 0.55) => playSound(sendSound, { volume }),
  success: (volume = 0.6) => playSound(successSound, { volume }),
  heart: (volume = 0.58) => playSound(heartSound, { volume }),
  pop: (volume = 0.45) => playSound(popSound, { volume }),
  copy: (volume = 0.55) => playSound(copySound, { volume }),
  warning: (volume = 0.52) => playSound(warningSound, { volume }),
  trash: (volume = 0.55) => playSound(trashSound, { volume }),
  delete: (volume = 0.55) => playSound(deleteSound, { volume }),
  error: (volume = 0.58) => playSound(errorSound, { volume }),
};
