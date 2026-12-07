"use client";

import type { Entry } from "contentful";
import { createContext, useContext } from "react";

type MacroPreviewContextValue = {
  page: Entry | null;
  revisionFingerprint: string;
};

const MacroPreviewContext = createContext<MacroPreviewContextValue>({
  page: null,
  revisionFingerprint: "",
});

export function MacroPreviewProvider({
  page,
  revisionFingerprint,
  children,
}: MacroPreviewContextValue & { children: React.ReactNode }) {
  return (
    <MacroPreviewContext.Provider value={{ page, revisionFingerprint }}>
      {children}
    </MacroPreviewContext.Provider>
  );
}

export function useMacroPreviewContext() {
  return useContext(MacroPreviewContext);
}
