import React from 'react';
import { Link } from 'react-router-dom';
import { BrutalBadge, BrutalButton, BrutalCard } from '@/components/ui/BrutalPrimitives';

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto max-w-xl px-4 py-16">
    <BrutalCard className="p-8 text-center space-y-4">
      <BrutalBadge tone="red">Error 404</BrutalBadge>
      <h1 className="font-display text-4xl font-bold uppercase">Page Not Found</h1>
      <p className="text-sm text-ink-muted">
        The route you requested does not exist on the SmartWrite stack.
      </p>
      <Link to="/" className="inline-block">
        <BrutalButton variant="yellow">Return Home</BrutalButton>
      </Link>
    </BrutalCard>
  </div>
);

export const UnauthorizedPage: React.FC = () => (
  <div className="mx-auto max-w-xl px-4 py-16">
    <BrutalCard className="p-8 text-center space-y-4">
      <BrutalBadge tone="red">Error 403</BrutalBadge>
      <h1 className="font-display text-4xl font-bold uppercase">Unauthorized Access</h1>
      <p className="text-sm text-ink-muted">
        Sign in to access SmartWrite documents, Stack Laboratory, and Crash Recovery.
      </p>
      <Link to="/login" className="inline-block">
        <BrutalButton variant="blue">Go to Sign In</BrutalButton>
      </Link>
    </BrutalCard>
  </div>
);
