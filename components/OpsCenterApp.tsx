'use client';

import React from 'react';
import { MotionConfig } from 'motion/react';
import { OpsCenterProvider } from './OpsCenterProvider';
import { OpsShell } from './OpsShell';
import { AgentDrawer } from './AgentDrawer';
import { RunDetailDrawer } from './RunDetailDrawer';
import { CommandPalette } from './CommandPalette';

export function OpsCenterApp() {
  return (
    <MotionConfig reducedMotion="user">
      <OpsCenterProvider>
        <OpsShell />
        <AgentDrawer />
        <RunDetailDrawer />
        <CommandPalette />
      </OpsCenterProvider>
    </MotionConfig>
  );
}
