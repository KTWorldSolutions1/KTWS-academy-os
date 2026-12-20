import MobileApp from './app/mobile-app';
import React from 'react';
import {createRoot} from 'react-dom/client';
import WorkspaceErrorBoundary from './app/workspace-error-boundary';
import Independent from './app/independent';
import PublicDemo from './app/public-demo';
import './app/globals.css';
import './app/workspace-layout.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><WorkspaceErrorBoundary>{/^\/leadership-preview\/?$/.test(location.pathname)?<PublicDemo/>:<><MobileApp/><Independent/></>}</WorkspaceErrorBoundary></React.StrictMode>);
