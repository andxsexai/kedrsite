export function isAccel() {
  return document.documentElement.classList.contains('accel');
}

export function createAccelerator() {
  document.documentElement.classList.toggle('accel',Boolean(navigator.connection?.saveData));
}
