import { render, screen } from '@testing-library/react';
import { expect, it } from 'vite-plus/test';
import Button from '.';

it('merges a custom className with the variant classes', () => {
  render(
    <Button variant="primary" className="w-full">
      Save
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toHaveClass('w-full', 'bg-grey-900', 'p-4');
  expect(button).toHaveAttribute('type', 'button');
});
