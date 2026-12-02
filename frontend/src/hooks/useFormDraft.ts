import { useCallback, useEffect, useState } from "react";

const PREFIX = "jajarent.draft:";

export function useFormDraft<T extends Record<string, unknown>>(
  draftKey: string,
  initialValue: T,
) {
  const storageKey = `${PREFIX}${draftKey}`;

  const [values, setValues] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<T>;
        return { ...initialValue, ...parsed };
      }
    } catch {
      /* ignore corrupted draft */
    }
    return initialValue;
  });

  const [restored, setRestored] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) !== null;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const hasContent = Object.values(values).some(
        (v) => v !== "" && v !== 0 && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0),
      );
      if (hasContent) {
        localStorage.setItem(storageKey, JSON.stringify(values));
      }
    } catch {
      /* ignore quota */
    }
  }, [storageKey, values]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setRestored(false);
    setValues(initialValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  return { values, setValues, restored, clearDraft };
}
