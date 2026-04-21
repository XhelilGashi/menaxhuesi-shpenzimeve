import React from 'react';

export function AdMobBanner() {
  // NOTE: Google AdMob SDK natively targets Android/iOS via tools like React Native or Capacitor.
  // Since this app runs in a web browser preview right now, we display a visually accurate 
  // placeholder that mimics a standard 320x50 AdMob banner ad. 
  // Once exported to an Android Native/Capacitor environment, you would swap this 
  // component out with the native AdMob implementation using these keys.
  // 
  // App ID: ca-app-pub-5432641593132975~4650268041
  // Banner Ad Unit ID: ca-app-pub-5432641593132975/5631117737

  return (
    <div className="flex justify-center w-full mt-8 mb-4 pointer-events-none">
      <div className="w-[320px] h-[50px] bg-slate-800 rounded shadow-sm border border-slate-700 flex items-center justify-center pointer-events-auto relative overflow-hidden">
        <div className="absolute top-0 right-0 bg-blue-500 text-white text-[9px] px-1 font-bold uppercase rounded-bl tracking-wider">
          Ad
        </div>
        <div className="flex flex-col items-center">
          <span className="text-slate-300 text-sm font-semibold tracking-wide">Test Ad (AdMob)</span>
          <span className="text-slate-500 text-[10px]">ca-app-pub-.../5631117737</span>
        </div>
      </div>
    </div>
  );
}
