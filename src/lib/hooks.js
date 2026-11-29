import { useEffect, useState } from "react";

// Abòne a yon sous done (watchX) epi retounen valè a. undefined = ap chaje.
export function useWatch(subscribe, deps) {
  const [value, setValue] = useState(undefined);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!subscribe) return undefined;
    setValue(undefined);
    setError(null);
    return subscribe(setValue, setError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return [value, error];
}
