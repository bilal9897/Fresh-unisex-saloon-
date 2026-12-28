'use client';

import React from 'react';
import { RuntimeAnalyticsConfig } from '@/lib/analytics';
import { AnalyticsBootstrap } from './AnalyticsBootstrap';
import { CookieConsentBanner } from './CookieConsentBanner';

export const AnalyticsAndConsent: React.FC<{ config?: RuntimeAnalyticsConfig }> = ({ config }) => {
  return (
    <>
      <AnalyticsBootstrap config={config} />
      <CookieConsentBanner />
    </>
  );
};
