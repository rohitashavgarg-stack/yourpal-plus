import { createContext } from 'react';

// True inside the iPhone frame of the web preview, so overlays can fill the phone screen instead of the whole browser window.
export const PhoneFrameContext = createContext(false);
