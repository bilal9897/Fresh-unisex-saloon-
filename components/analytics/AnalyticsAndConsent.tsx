'use client';

import React from 'react';
import { AnalyticsBootstrap } from './AnalyticsBootstrap';
import { CookieConsentBanner } from './CookieConsentBanner';

export const AnalyticsAndConsent: React.FC = () => {
  return (
    <>
      <AnalyticsBootstrap />
      <CookieConsentBanner />
    </>
  );
};
