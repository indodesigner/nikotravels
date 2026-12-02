"use client";
import React, { createContext, useContext } from "react";
import { ThemeProvider } from "next-themes";

const RecaptchaContext = createContext("");

export const useRecaptchaSiteKey = () => useContext(RecaptchaContext);

const Providers = ({ children, recaptchaSiteKey = "" }) => {
  return (
    <RecaptchaContext.Provider value={recaptchaSiteKey}>
      <ThemeProvider attribute="class">{children}</ThemeProvider>
    </RecaptchaContext.Provider>
  );
};

export default Providers;
