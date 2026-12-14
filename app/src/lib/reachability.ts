type Listener = (up: boolean) => void;

const listeners = new Set<Listener>();

export function reportReachable(up: boolean) {
  listeners.forEach((listener) => listener(up));
}

export function onReachable(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
