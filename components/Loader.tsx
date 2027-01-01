'use client';
import dynamic from 'next/dynamic';

// The simulated computer lives entirely in the browser, so it is never rendered on the server.
export default dynamic(() => import('./Desktop'), { ssr: false });
