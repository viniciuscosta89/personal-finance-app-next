'use client';

import Button from '@/components/Button';
import { useEffect } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-lg bg-white p-6 text-grey-900"
    >
      <h2 className="text-size-2">Something went wrong.</h2>
      <p className="text-size-4 text-grey-500">
        This page failed to load. You can try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
