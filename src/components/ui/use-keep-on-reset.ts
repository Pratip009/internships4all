import { useEffect, type RefObject } from "react";

/**
 * React resets a form after its action runs, which would wipe what someone typed when there's an error to fix.
 * This has to be a native listener: React's own onReset doesn't fire for that reset.
 */
export function useKeepOnReset(ref: RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    const form = ref.current;
    const keep = (e: Event) => e.preventDefault();
    form?.addEventListener("reset", keep);
    return () => form?.removeEventListener("reset", keep);
  }, [ref]);
}
