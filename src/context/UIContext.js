import React, { createContext, useState, useContext } from 'react';

const UIContext = createContext();

export const UIProvider = ({ children }) => {
  const [isHeaderDropdownOpen, setIsHeaderDropdownOpen] = useState(false);

  return (
    <UIContext.Provider value={{ isHeaderDropdownOpen, setIsHeaderDropdownOpen }}>
      {children}
    </UIContext.Provider>
  );
};

export const useUI = () => useContext(UIContext);